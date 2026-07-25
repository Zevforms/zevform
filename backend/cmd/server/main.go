package main

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/Zevform/zevform/backend/internal/auth"
	"github.com/Zevform/zevform/backend/internal/config"
	"github.com/Zevform/zevform/backend/internal/email"
	"github.com/Zevform/zevform/backend/internal/handler"
	mw "github.com/Zevform/zevform/backend/internal/middleware"
	"github.com/Zevform/zevform/backend/internal/store"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load() // load .env if present

	cfg, err := config.Load()
	if err != nil {
		log.Fatal("config:", err)
	}

	db, err := store.New(cfg.DatabaseURL)
	if err != nil {
		log.Fatal("database:", err)
	}
	defer db.Close()

	// Optional auto-migration (used by docker-compose / self-hosting).
	if os.Getenv("AUTO_MIGRATE") == "true" {
		dir := os.Getenv("MIGRATIONS_DIR")
		if dir == "" {
			dir = "/migrations"
			if _, err := os.Stat(dir); err != nil {
				dir = "migrations"
			}
		}
		if err := db.Migrate(context.Background(), dir); err != nil {
			log.Fatal("migrations:", err)
		}
	}

	authService := auth.NewService(cfg.JWTSecret)
	authMw := mw.NewAuthMiddleware(authService)
	apiKeyMw := mw.NewAPIKeyMiddleware(db)
	emailSvc := email.NewService(cfg.SMTP)

	// Handlers
	authH := handler.NewAuthHandler(db, authService, cfg, emailSvc)
	wsH := handler.NewWorkspaceHandler(db)
	formH := handler.NewFormHandler(db, cfg, emailSvc)
	apiKeyH := handler.NewAPIKeyHandler(db)
	billingH := handler.NewBillingHandler(db, cfg)
	domainH := handler.NewDomainHandler(db, cfg)
	inviteH := handler.NewInvitationHandler(db)
	webhookH := handler.NewWebhookHandler(db, cfg)
	accountH := handler.NewAccountHandler(db)
	oauthH := handler.NewOAuthHandler(db, cfg)
	aiH := handler.NewAIHandler(db, cfg)
	uploadH := handler.NewUploadHandler(cfg)
	miscH := handler.NewMiscHandler(db, cfg, emailSvc)
	v1H := handler.NewV1APIHandler(db, cfg, emailSvc)
	analyticsH := handler.NewAnalyticsHandler(db)

	mux := http.NewServeMux()

	// Health
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"status":"ok"}`))
	})

	// ── Auth (public) ──
	mux.HandleFunc("POST /api/auth/signup", authH.Signup)
	mux.HandleFunc("POST /api/auth/login", authH.Login)
	mux.HandleFunc("POST /api/auth/refresh", authH.RefreshToken)
	mux.HandleFunc("POST /api/auth/forgot-password", authH.ForgotPassword)
	mux.HandleFunc("POST /api/auth/reset-password", authH.ResetPassword)
	mux.HandleFunc("GET /api/auth/google", authH.GoogleLogin)
	mux.HandleFunc("GET /api/auth/google/callback", authH.GoogleCallback)

	// ── Auth (protected) ──
	mux.Handle("GET /api/auth/me", authMw.RequireAuth(http.HandlerFunc(authH.GetMe)))

	// ── Account ──
	mux.Handle("PATCH /api/account", authMw.RequireAuth(http.HandlerFunc(accountH.UpdateProfile)))
	mux.Handle("PATCH /api/account/profile", authMw.RequireAuth(http.HandlerFunc(accountH.UpdateProfile)))
	mux.Handle("PATCH /api/account/password", authMw.RequireAuth(http.HandlerFunc(accountH.UpdatePassword)))
	mux.Handle("DELETE /api/account", authMw.RequireAuth(http.HandlerFunc(accountH.Delete)))

	// ── Workspaces ──
	mux.Handle("GET /api/workspaces", authMw.RequireAuth(http.HandlerFunc(wsH.List)))
	mux.Handle("POST /api/workspaces", authMw.RequireAuth(http.HandlerFunc(wsH.Create)))
	mux.Handle("GET /api/workspaces/{workspaceId}", authMw.RequireAuth(http.HandlerFunc(wsH.Get)))
	mux.Handle("PATCH /api/workspaces/{workspaceId}", authMw.RequireAuth(http.HandlerFunc(wsH.Update)))
	mux.Handle("DELETE /api/workspaces/{workspaceId}", authMw.RequireAuth(http.HandlerFunc(wsH.Delete)))

	// ── Workspace Members ──
	mux.Handle("GET /api/workspaces/{workspaceId}/members", authMw.RequireAuth(http.HandlerFunc(wsH.ListMembers)))
	mux.Handle("DELETE /api/workspaces/{workspaceId}/members/{memberId}", authMw.RequireAuth(http.HandlerFunc(wsH.RemoveMember)))
	mux.Handle("PATCH /api/workspaces/{workspaceId}/members/{memberId}", authMw.RequireAuth(http.HandlerFunc(wsH.UpdateMemberRole)))

	// ── Workspace API Keys ──
	mux.Handle("GET /api/workspaces/{workspaceId}/api-keys", authMw.RequireAuth(http.HandlerFunc(apiKeyH.List)))
	mux.Handle("POST /api/workspaces/{workspaceId}/api-keys", authMw.RequireAuth(http.HandlerFunc(apiKeyH.Create)))
	mux.Handle("DELETE /api/workspaces/{workspaceId}/api-keys/{keyId}", authMw.RequireAuth(http.HandlerFunc(apiKeyH.Delete)))

	// ── Workspace Domains ──
	mux.Handle("GET /api/workspaces/{workspaceId}/domains", authMw.RequireAuth(http.HandlerFunc(domainH.List)))
	mux.Handle("POST /api/workspaces/{workspaceId}/domains", authMw.RequireAuth(http.HandlerFunc(domainH.Create)))
	mux.Handle("GET /api/workspaces/{workspaceId}/domains/{domainId}", authMw.RequireAuth(http.HandlerFunc(domainH.Get)))
	mux.Handle("PATCH /api/workspaces/{workspaceId}/domains/{domainId}", authMw.RequireAuth(http.HandlerFunc(domainH.Update)))
	mux.Handle("DELETE /api/workspaces/{workspaceId}/domains/{domainId}", authMw.RequireAuth(http.HandlerFunc(domainH.Delete)))
	mux.Handle("POST /api/workspaces/{workspaceId}/domains/{domainId}/verify", authMw.RequireAuth(http.HandlerFunc(domainH.Verify)))
	mux.Handle("GET /api/workspaces/{workspaceId}/domains/{domainId}/status", authMw.RequireAuth(http.HandlerFunc(domainH.Status)))

	// ── Domain URLs ──
	mux.Handle("GET /api/workspaces/{workspaceId}/domains/{domainId}/urls", authMw.RequireAuth(http.HandlerFunc(domainH.ListURLs)))
	mux.Handle("POST /api/workspaces/{workspaceId}/domains/{domainId}/urls", authMw.RequireAuth(http.HandlerFunc(domainH.CreateURL)))
	mux.Handle("PATCH /api/workspaces/{workspaceId}/domains/{domainId}/urls/{urlId}", authMw.RequireAuth(http.HandlerFunc(domainH.UpdateURL)))
	mux.Handle("DELETE /api/workspaces/{workspaceId}/domains/{domainId}/urls/{urlId}", authMw.RequireAuth(http.HandlerFunc(domainH.DeleteURL)))

	// ── Internal endpoints (no auth, called by frontend proxy) ──
	mux.HandleFunc("GET /internal/domain-lookup", domainH.DomainLookup)
	mux.HandleFunc("GET /internal/domain-urls", domainH.DomainURLs)

	// ── Workspace Invitations ──
	mux.Handle("GET /api/workspaces/{workspaceId}/invitations", authMw.RequireAuth(http.HandlerFunc(inviteH.ListByWorkspace)))
	mux.Handle("POST /api/workspaces/{workspaceId}/invitations", authMw.RequireAuth(http.HandlerFunc(inviteH.CreateForWorkspace)))
	mux.Handle("DELETE /api/workspaces/{workspaceId}/invitations/{invitationId}", authMw.RequireAuth(http.HandlerFunc(inviteH.Delete)))

	// ── Invitations (token-based) ──
	mux.Handle("POST /api/invitations", authMw.RequireAuth(http.HandlerFunc(inviteH.Create)))
	mux.HandleFunc("GET /api/invitations/{token}", inviteH.GetByToken)
	mux.Handle("POST /api/invitations/{token}/accept", authMw.RequireAuth(http.HandlerFunc(inviteH.Accept)))
	mux.Handle("POST /api/invitations/{token}/decline", authMw.RequireAuth(http.HandlerFunc(inviteH.Decline)))

	// ── Forms ──
	mux.Handle("GET /api/forms", authMw.RequireAuth(http.HandlerFunc(formH.List)))
	mux.Handle("POST /api/forms", authMw.RequireAuth(http.HandlerFunc(formH.Create)))
	mux.Handle("GET /api/forms/{formId}", authMw.OptionalAuth(http.HandlerFunc(formH.Get)))
	mux.Handle("PATCH /api/forms/{formId}", authMw.RequireAuth(http.HandlerFunc(formH.Update)))
	mux.Handle("DELETE /api/forms/{formId}", authMw.RequireAuth(http.HandlerFunc(formH.Delete)))

	// ── Form Submissions (public) ──
	mux.HandleFunc("POST /api/forms/{formId}/submit", formH.Submit)
	mux.HandleFunc("POST /api/forms/{formId}/views", formH.RecordView)
	mux.HandleFunc("GET /api/forms/{formId}/public", formH.GetPublic)
	mux.HandleFunc("POST /api/forms/{formId}/verify-password", formH.VerifyPassword)

	// ── Form Responses & Analytics (protected) ──
	mux.Handle("GET /api/forms/{formId}/responses", authMw.RequireAuth(http.HandlerFunc(formH.ListResponses)))
	mux.Handle("GET /api/forms/{formId}/analytics", authMw.RequireAuth(http.HandlerFunc(formH.Analytics)))
	mux.Handle("GET /api/forms/{formId}/webhook-logs", authMw.RequireAuth(http.HandlerFunc(accountH.WebhookLogs)))

	// ── Billing ──
	mux.Handle("GET /api/billing/subscription", authMw.RequireAuth(http.HandlerFunc(billingH.GetSubscription)))
	mux.Handle("POST /api/billing/checkout", authMw.RequireAuth(http.HandlerFunc(billingH.Checkout)))
	mux.Handle("POST /api/billing/cancel", authMw.RequireAuth(http.HandlerFunc(billingH.Cancel)))
	mux.Handle("POST /api/billing/portal", authMw.RequireAuth(http.HandlerFunc(billingH.Portal)))

	// ── Analytics ──
	mux.Handle("GET /api/analytics", authMw.RequireAuth(http.HandlerFunc(analyticsH.Overview)))
	mux.Handle("GET /api/analytics/funnel", authMw.RequireAuth(http.HandlerFunc(analyticsH.Funnel)))
	mux.HandleFunc("POST /api/analytics/drop-off", analyticsH.DropOff)

	// ── Integrations ──
	mux.Handle("GET /api/integrations/oauth/status", authMw.RequireAuth(http.HandlerFunc(accountH.OAuthStatus)))

	// ── OAuth Flows ──
	mux.Handle("GET /api/auth/google-sheets", authMw.RequireAuth(http.HandlerFunc(oauthH.GoogleSheetsInit)))
	mux.HandleFunc("GET /api/auth/google-sheets/callback", oauthH.GoogleSheetsCallback)
	mux.Handle("GET /api/auth/notion", authMw.RequireAuth(http.HandlerFunc(oauthH.NotionInit)))
	mux.HandleFunc("GET /api/auth/notion/callback", oauthH.NotionCallback)
	mux.Handle("GET /api/auth/slack", authMw.RequireAuth(http.HandlerFunc(oauthH.SlackInit)))
	mux.HandleFunc("GET /api/auth/slack/callback", oauthH.SlackCallback)
	mux.Handle("GET /api/auth/discord", authMw.RequireAuth(http.HandlerFunc(oauthH.DiscordInit)))
	mux.HandleFunc("GET /api/auth/discord/callback", oauthH.DiscordCallback)
	mux.Handle("DELETE /api/integrations/oauth/{provider}", authMw.RequireAuth(http.HandlerFunc(oauthH.Disconnect)))
	mux.Handle("POST /api/integrations/test", authMw.RequireAuth(http.HandlerFunc(oauthH.TestIntegration)))

	// ── AI ──
	mux.Handle("POST /api/ai/forms", authMw.RequireAuth(http.HandlerFunc(aiH.GenerateForm)))
	mux.Handle("POST /api/ai/insights", authMw.RequireAuth(http.HandlerFunc(aiH.Insights)))
	mux.Handle("GET /api/ai/count", authMw.RequireAuth(http.HandlerFunc(aiH.Count)))

	// ── Uploads ──
	mux.Handle("POST /api/upload", authMw.OptionalAuth(http.HandlerFunc(uploadH.Upload)))
	mux.Handle("POST /api/upload/presign", authMw.RequireAuth(http.HandlerFunc(uploadH.PresignUpload)))
	mux.Handle("DELETE /api/upload", authMw.RequireAuth(http.HandlerFunc(uploadH.Delete)))
	mux.HandleFunc("GET /uploads/", uploadH.ServeFile)

	// ── Contact (public) ──
	mux.HandleFunc("POST /api/contact", miscH.Contact)

	// ── Waitlist (public) ──
	mux.HandleFunc("GET /api/waitlist", miscH.WaitlistCount)
	mux.HandleFunc("POST /api/waitlist", miscH.WaitlistJoin)

	// ── Credits ──
	mux.Handle("POST /api/credits/purchase", authMw.RequireAuth(http.HandlerFunc(miscH.CreditsPurchase)))
	mux.Handle("GET /api/credits/history", authMw.RequireAuth(http.HandlerFunc(miscH.CreditsHistory)))

	// ── Notifications ──
	mux.Handle("GET /api/notifications/preferences", authMw.RequireAuth(http.HandlerFunc(miscH.GetNotificationPreferences)))
	mux.Handle("POST /api/notifications/preferences", authMw.RequireAuth(http.HandlerFunc(miscH.UpdateNotificationPreferences)))

	// ── Webhooks (public, signature-verified) ──
	mux.HandleFunc("POST /api/webhooks/dodo-payments", webhookH.DodoPayments)
	mux.Handle("POST /api/webhooks/test", authMw.RequireAuth(http.HandlerFunc(miscH.WebhookTest)))

	// ══════════════════════════════════════════
	// ── V1 Public API (API key auth) ──
	// ══════════════════════════════════════════
	mux.Handle("GET /api/v1/forms", apiKeyMw.RequireAPIKey(http.HandlerFunc(v1H.ListForms)))
	mux.Handle("POST /api/v1/forms", apiKeyMw.RequireAPIKey(http.HandlerFunc(v1H.CreateForm)))
	mux.Handle("GET /api/v1/forms/{formId}", apiKeyMw.RequireAPIKey(http.HandlerFunc(v1H.GetForm)))
	mux.Handle("PATCH /api/v1/forms/{formId}", apiKeyMw.RequireAPIKey(http.HandlerFunc(v1H.UpdateForm)))
	mux.Handle("DELETE /api/v1/forms/{formId}", apiKeyMw.RequireAPIKey(http.HandlerFunc(v1H.DeleteForm)))
	mux.Handle("GET /api/v1/forms/{formId}/responses", apiKeyMw.RequireAPIKey(http.HandlerFunc(v1H.ListResponses)))
	mux.Handle("POST /api/v1/forms/{formId}/submissions", apiKeyMw.RequireAPIKey(http.HandlerFunc(v1H.CreateSubmission)))
	mux.Handle("GET /api/v1/forms/{formId}/analytics", apiKeyMw.RequireAPIKey(http.HandlerFunc(v1H.FormAnalytics)))
	mux.Handle("GET /api/v1/forms/{formId}/webhooks", apiKeyMw.RequireAPIKey(http.HandlerFunc(v1H.WebhookLogs)))
	mux.Handle("GET /api/v1/workspace", apiKeyMw.RequireAPIKey(http.HandlerFunc(v1H.GetWorkspace)))
	mux.Handle("PATCH /api/v1/workspace", apiKeyMw.RequireAPIKey(http.HandlerFunc(v1H.UpdateWorkspace)))
	mux.Handle("GET /api/v1/workspace/members", apiKeyMw.RequireAPIKey(http.HandlerFunc(v1H.ListMembers)))
	mux.Handle("GET /api/v1/domains", apiKeyMw.RequireAPIKey(http.HandlerFunc(v1H.ListDomains)))
	mux.Handle("POST /api/v1/domains", apiKeyMw.RequireAPIKey(http.HandlerFunc(v1H.CreateDomain)))
	mux.Handle("GET /api/v1/domains/{domainId}", apiKeyMw.RequireAPIKey(http.HandlerFunc(v1H.GetDomain)))
	mux.Handle("DELETE /api/v1/domains/{domainId}", apiKeyMw.RequireAPIKey(http.HandlerFunc(v1H.DeleteDomain)))
	mux.Handle("GET /api/v1/domains/{domainId}/urls", apiKeyMw.RequireAPIKey(http.HandlerFunc(v1H.ListDomainURLs)))

	// Apply CORS — allow the app URL plus the apex domain, any *.zevform.com
	// subdomain (user subdomains), and localhost for dev.
	corsOrigins := []string{
		cfg.AppURL,
		"https://zevform.com",
		"https://www.zevform.com",
		"*.zevform.com",
		"http://localhost:3000",
	}

	rootHandler := mw.CORS(corsOrigins)(mux)
	// Optional Prometheus metrics (METRICS_ENABLED=true).
	if os.Getenv("METRICS_ENABLED") == "true" {
		mux.Handle("GET /metrics", mw.MetricsHandler(db.DB))
		rootHandler = mw.Metrics(rootHandler)
	}

	srv := &http.Server{
		Addr:         fmt.Sprintf(":%d", cfg.Port),
		Handler:      rootHandler,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 30 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	// Graceful shutdown — finish in-flight requests before stopping
	go func() {
		quit := make(chan os.Signal, 1)
		signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
		<-quit
		log.Println("received shutdown signal, draining connections...")

		// Give 25 seconds for in-flight requests to finish
		ctx, cancel := context.WithTimeout(context.Background(), 25*time.Second)
		defer cancel()

		if err := srv.Shutdown(ctx); err != nil {
			log.Printf("forced shutdown: %v", err)
		}
		log.Println("server stopped")
	}()

	log.Printf("Zevform API starting on :%d", cfg.Port)
	if err := srv.ListenAndServe(); err != http.ErrServerClosed {
		log.Fatal(err)
	}
}
