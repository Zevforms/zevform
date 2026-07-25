package handler

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"

	"github.com/Zevform/zevform/backend/internal/config"
	"github.com/Zevform/zevform/backend/internal/middleware"
	"github.com/Zevform/zevform/backend/internal/store"
)

const freeAIFormLimit = 10

type AIHandler struct {
	store *store.Store
	cfg   *config.Config
}

func NewAIHandler(store *store.Store, cfg *config.Config) *AIHandler {
	return &AIHandler{store: store, cfg: cfg}
}

func (h *AIHandler) azureEndpoint(deployment string) string {
	return fmt.Sprintf("%s/openai/deployments/%s/chat/completions?api-version=%s",
		h.cfg.AzureAI.Endpoint, deployment, h.cfg.AzureAI.APIVersion)
}

// callAI dispatches to Anthropic when configured, otherwise Azure OpenAI.
func (h *AIHandler) callAI(systemPrompt, userPrompt string) (string, error) {
	if h.cfg.Anthropic.APIKey != "" {
		return h.callAnthropic(systemPrompt, userPrompt)
	}
	return h.callAzureAI(systemPrompt, userPrompt)
}

// callAnthropic calls the Anthropic Messages API (works with both
// api.anthropic.com and the AWS-external endpoint).
func (h *AIHandler) callAnthropic(systemPrompt, userPrompt string) (string, error) {
	body, _ := json.Marshal(map[string]interface{}{
		"model":      h.cfg.Anthropic.Model,
		"max_tokens": 4096,
		"system":     systemPrompt + "\n\nRespond ONLY with a valid JSON object. No markdown fences, no prose.",
		"messages": []map[string]string{
			{"role": "user", "content": userPrompt},
		},
	})

	req, _ := http.NewRequest("POST", h.cfg.Anthropic.BaseURL+"/v1/messages", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("anthropic-version", "2023-06-01")
	// AWS-external endpoint requires Bearer auth; api.anthropic.com uses x-api-key.
	// Never send both — the API rejects requests with both headers.
	if strings.HasPrefix(h.cfg.Anthropic.APIKey, "sk-ant-") {
		req.Header.Set("x-api-key", h.cfg.Anthropic.APIKey)
	} else {
		req.Header.Set("Authorization", "Bearer "+h.cfg.Anthropic.APIKey)
	}
	if h.cfg.Anthropic.WorkspaceID != "" {
		req.Header.Set("anthropic-workspace-id", h.cfg.Anthropic.WorkspaceID)
	}

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return "", fmt.Errorf("AI request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		respBody, _ := io.ReadAll(resp.Body)
		return "", fmt.Errorf("AI error %d: %s", resp.StatusCode, string(respBody))
	}

	var result struct {
		Content []struct {
			Type string `json:"type"`
			Text string `json:"text"`
		} `json:"content"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return "", err
	}
	for _, c := range result.Content {
		if c.Type == "text" {
			text := strings.TrimSpace(c.Text)
			text = strings.TrimPrefix(text, "```json")
			text = strings.TrimPrefix(text, "```")
			text = strings.TrimSuffix(text, "```")
			return strings.TrimSpace(text), nil
		}
	}
	return "", fmt.Errorf("no AI response")
}

func (h *AIHandler) callAzureAI(systemPrompt, userPrompt string) (string, error) {
	if h.cfg.AzureAI.Endpoint == "" || h.cfg.AzureAI.APIKey == "" {
		return "", fmt.Errorf("AI not configured")
	}

	body, _ := json.Marshal(map[string]interface{}{
		"messages": []map[string]string{
			{"role": "system", "content": systemPrompt},
			{"role": "user", "content": userPrompt},
		},
		"max_completion_tokens": 4096,
		"response_format":       map[string]string{"type": "json_object"},
	})

	req, _ := http.NewRequest("POST", h.azureEndpoint(h.cfg.AzureAI.DeploymentName), bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("api-key", h.cfg.AzureAI.APIKey)

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return "", fmt.Errorf("AI request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		respBody, _ := io.ReadAll(resp.Body)
		return "", fmt.Errorf("AI error %d: %s", resp.StatusCode, string(respBody))
	}

	var result struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return "", err
	}
	if len(result.Choices) == 0 {
		return "", fmt.Errorf("no AI response")
	}
	return result.Choices[0].Message.Content, nil
}

// GenerateForm handles AI form generation, question suggestions, and improvements
func (h *AIHandler) GenerateForm(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)

	var req struct {
		Action        string `json:"action"` // generate-form, suggest-questions, improve-question
		Prompt        string `json:"prompt"`
		QuestionCount int    `json:"questionCount"`
		WorkspaceID   string `json:"workspaceId"`
		// For improve-question
		Question json.RawMessage `json:"question,omitempty"`
		// For suggest-questions
		ExistingQuestions json.RawMessage `json:"existingQuestions,omitempty"`
		FormTitle         string          `json:"formTitle,omitempty"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request")
		return
	}

	if req.Action == "" || req.Prompt == "" {
		writeError(w, http.StatusBadRequest, "action and prompt are required")
		return
	}

	// Check quota for free users
	if req.WorkspaceID != "" {
		sub, _ := h.store.GetSubscriptionByWorkspace(r.Context(), req.WorkspaceID)
		if sub == nil || sub.Status != "active" {
			// Count AI forms for free user
			count, _ := h.store.CountAIFormsByUser(r.Context(), claims.UserID)
			credits, _ := h.store.GetTotalCreditsByWorkspace(r.Context(), req.WorkspaceID)
			if count >= freeAIFormLimit && credits <= 0 {
				writeError(w, http.StatusForbidden, "AI form generation limit reached. Upgrade to Pro or purchase credits.")
				return
			}
		}
	}

	var systemPrompt, userPrompt string

	switch req.Action {
	case "generate-form":
		qCount := req.QuestionCount
		if qCount <= 0 {
			qCount = 5
		}
		systemPrompt = `You are an expert form designer. Create professional, engaging forms based on user descriptions.
Return a JSON object with: title (string), description (string), questions (array of objects with: type, title, description, required, properties).
Question types: short_text, long_text, email, phone, url, number, multiple_choice, checkbox, dropdown, rating, scale, date, time, yes_no, nps, slider, opinion_scale, legal, statement, code_input, password, country_picker, redirect.
For multiple choice/checkbox/dropdown, include options array [{label, value}]. Keep forms focused and professional.`
		userPrompt = fmt.Sprintf("Create a form for: %s\n\nGenerate approximately %d relevant questions.", req.Prompt, qCount)

	case "suggest-questions":
		systemPrompt = `You are a form design expert. Suggest additional questions that would improve a form.
Return a JSON object with: suggestions (array of objects with: type, title, description, required, properties, reason).`
		existing := string(req.ExistingQuestions)
		if existing == "" {
			existing = "[]"
		}
		userPrompt = fmt.Sprintf("Form title: %s\nExisting questions: %s\n\nSuggest 3-5 additional questions. Request: %s",
			req.FormTitle, existing, req.Prompt)

	case "improve-question":
		systemPrompt = `You are a form design expert. Improve the given question.
Return a JSON object with: improved (object with: type, title, description, required, properties), changes (array of strings describing what changed).`
		userPrompt = fmt.Sprintf("Improve this question: %s\n\nImprovement request: %s", string(req.Question), req.Prompt)

	default:
		writeError(w, http.StatusBadRequest, "invalid action")
		return
	}

	content, err := h.callAI(systemPrompt, userPrompt)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "AI generation failed: "+err.Error())
		return
	}

	// Parse the AI response
	var parsed map[string]json.RawMessage
	if err := json.Unmarshal([]byte(content), &parsed); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to parse AI response")
		return
	}

	// Return action-specific response shape matching frontend expectations
	response := make(map[string]interface{})
	switch req.Action {
	case "generate-form":
		// Frontend expects { form: { title, description, questions } }
		response["form"] = json.RawMessage(content)
	case "suggest-questions":
		// Frontend expects { questions: [...] }
		if suggestions, ok := parsed["suggestions"]; ok {
			response["questions"] = suggestions
		} else {
			response["questions"] = json.RawMessage("[]")
		}
	case "improve-question":
		// Frontend expects { improved: {...}, changes: [...] }
		if improved, ok := parsed["improved"]; ok {
			response["improved"] = improved
		}
		if changes, ok := parsed["changes"]; ok {
			response["changes"] = changes
		}
	}

	writeJSON(w, http.StatusOK, response)
}

// Insights generates AI insights from form responses
func (h *AIHandler) Insights(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)

	var req struct {
		Action      string `json:"action"` // insights, ask
		FormID      string `json:"formId"`
		WorkspaceID string `json:"workspaceId"`
		Question    string `json:"question,omitempty"` // for "ask" action
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request")
		return
	}

	// Require Pro subscription for insights
	if req.WorkspaceID != "" {
		sub, _ := h.store.GetSubscriptionByWorkspace(r.Context(), req.WorkspaceID)
		if sub == nil || sub.Status != "active" {
			writeError(w, http.StatusForbidden, "AI insights require a Pro subscription")
			return
		}
	}

	// Verify form access
	form, err := h.store.GetFormByID(r.Context(), req.FormID)
	if err != nil {
		writeError(w, http.StatusNotFound, "form not found")
		return
	}
	if form.WorkspaceID != nil {
		if _, err := h.store.GetMemberRole(r.Context(), *form.WorkspaceID, claims.UserID); err != nil {
			writeError(w, http.StatusForbidden, "access denied")
			return
		}
	} else if form.UserID != claims.UserID {
		writeError(w, http.StatusForbidden, "access denied")
		return
	}

	// Get responses
	responses, total, err := h.store.GetResponsesByForm(r.Context(), req.FormID, 100, 0)
	if err != nil || total == 0 {
		writeError(w, http.StatusBadRequest, "no responses to analyze")
		return
	}

	responsesJSON, _ := json.Marshal(responses)

	var systemPrompt, userPrompt string

	switch req.Action {
	case "insights":
		systemPrompt = `You are a data analyst. Analyze form responses and provide actionable insights.
Return a JSON object with: summary (string), insights (array of {title, description, type}), trends (array of {label, description}), recommendations (array of strings).`
		userPrompt = fmt.Sprintf("Form: %s\nQuestions: %s\nResponses (%d total): %s\n\nGenerate insights.",
			form.Title, string(form.Questions), total, string(responsesJSON))

	case "ask":
		if req.Question == "" {
			writeError(w, http.StatusBadRequest, "question is required")
			return
		}
		systemPrompt = `You are a data analyst. Answer questions about form responses.
Return a JSON object with: answer (string), data (any supporting data), confidence (string: high/medium/low).`
		userPrompt = fmt.Sprintf("Form: %s\nQuestions: %s\nResponses (%d total): %s\n\nUser question: %s",
			form.Title, string(form.Questions), total, string(responsesJSON), req.Question)

	default:
		writeError(w, http.StatusBadRequest, "invalid action")
		return
	}

	content, err := h.callAI(systemPrompt, userPrompt)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "AI analysis failed: "+err.Error())
		return
	}

	var parsed map[string]json.RawMessage
	if err := json.Unmarshal([]byte(content), &parsed); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to parse AI response")
		return
	}

	// Return action-specific response shape matching frontend expectations
	response := make(map[string]interface{})
	switch req.Action {
	case "insights":
		// Frontend expects { insights: {...} }
		response["insights"] = json.RawMessage(content)
	case "ask":
		// Frontend expects { answer: "..." }
		if answer, ok := parsed["answer"]; ok {
			response["answer"] = answer
		}
		if data, ok := parsed["data"]; ok {
			response["data"] = data
		}
		if confidence, ok := parsed["confidence"]; ok {
			response["confidence"] = confidence
		}
	}

	writeJSON(w, http.StatusOK, response)
}

// Count returns AI usage count for the user
func (h *AIHandler) Count(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.URL.Query().Get("workspaceId")

	count, err := h.store.CountAIFormsByUser(r.Context(), claims.UserID)
	if err != nil {
		count = 0
	}

	limit := freeAIFormLimit
	isPro := false
	bonusCredits := 0

	if workspaceID != "" {
		sub, _ := h.store.GetSubscriptionByWorkspace(r.Context(), workspaceID)
		if sub != nil && sub.Status == "active" {
			isPro = true
			limit = 100
		}
		credits, _ := h.store.GetTotalCreditsByWorkspace(r.Context(), workspaceID)
		bonusCredits = credits
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"count":        count,
		"limit":        limit,
		"remaining":    limit - count + bonusCredits,
		"isPro":        isPro,
		"bonusCredits": bonusCredits,
	})
}
