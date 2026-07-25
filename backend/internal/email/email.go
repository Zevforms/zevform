package email

import (
	"bytes"
	"crypto/tls"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/smtp"
	"strings"
	"time"

	"github.com/Zevform/zevform/backend/internal/config"
)

type Service struct {
	cfg        config.SMTPConfig
	httpClient *http.Client
}

func NewService(cfg config.SMTPConfig) *Service {
	return &Service{cfg: cfg, httpClient: &http.Client{Timeout: 30 * time.Second}}
}

type Message struct {
	To      []string
	Subject string
	HTML    string
	Text    string
	ReplyTo string
}

func (s *Service) Send(msg Message) error {
	// Provider priority: ZeptoMail > SMTP.
	if s.cfg.ZeptoAPIKey != "" {
		return s.sendZepto(msg)
	}
	return s.sendSMTP(msg)
}

type zeptoContent struct {
	Charset string `json:"Charset"`
	Data    string `json:"Data"`
}

type zeptoRequest struct {
	Content struct {
		Simple struct {
			Body struct {
				HTML *zeptoContent `json:"Html,omitempty"`
				Text *zeptoContent `json:"Text,omitempty"`
			} `json:"Body"`
			Subject zeptoContent `json:"Subject"`
		} `json:"Simple"`
	} `json:"Content"`
	Destination struct {
		ToAddresses []string `json:"ToAddresses"`
	} `json:"Destination"`
	FromEmailAddress string   `json:"FromEmailAddress"`
	ReplyToAddresses []string `json:"ReplyToAddresses,omitempty"`
}

// sendZepto sends via the ZeptoMail transition API.
func (s *Service) sendZepto(msg Message) error {
	var payload zeptoRequest
	if msg.HTML != "" {
		payload.Content.Simple.Body.HTML = &zeptoContent{Charset: "UTF-8", Data: msg.HTML}
	}
	if msg.Text != "" {
		payload.Content.Simple.Body.Text = &zeptoContent{Charset: "UTF-8", Data: msg.Text}
	}
	payload.Content.Simple.Subject = zeptoContent{Charset: "UTF-8", Data: msg.Subject}
	payload.Destination.ToAddresses = msg.To
	payload.FromEmailAddress = fmt.Sprintf("%s <%s>", s.cfg.FromName, s.cfg.FromAddr)
	if msg.ReplyTo != "" {
		payload.ReplyToAddresses = []string{msg.ReplyTo}
	}

	body, err := json.Marshal(payload)
	if err != nil {
		return fmt.Errorf("marshal email request: %w", err)
	}

	req, err := http.NewRequest(http.MethodPost, s.cfg.ZeptoAPIURL, bytes.NewReader(body))
	if err != nil {
		return fmt.Errorf("build email request: %w", err)
	}
	req.Header.Set("Authorization", "Zoho-enczapikey "+s.cfg.ZeptoAPIKey)
	req.Header.Set("Accept", "application/json")
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return fmt.Errorf("send email request: %w", err)
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(io.LimitReader(resp.Body, 4096))
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return fmt.Errorf("zeptomail API error: status %d: %s", resp.StatusCode, strings.TrimSpace(string(respBody)))
	}
	return nil
}

func (s *Service) sendSMTP(msg Message) error {
	if s.cfg.Host == "" {
		return fmt.Errorf("SMTP not configured")
	}

	// Strip CR/LF from header values to prevent SMTP header injection.
	sanitize := strings.NewReplacer("\r", "", "\n", "").Replace

	to := make([]string, 0, len(msg.To))
	for _, t := range msg.To {
		to = append(to, sanitize(t))
	}

	from := fmt.Sprintf("%s <%s>", sanitize(s.cfg.FromName), sanitize(s.cfg.FromAddr))
	addr := fmt.Sprintf("%s:%d", s.cfg.Host, s.cfg.Port)

	headers := make(map[string]string)
	headers["From"] = from
	headers["To"] = strings.Join(to, ", ")
	headers["Subject"] = sanitize(msg.Subject)
	headers["MIME-Version"] = "1.0"
	headers["Content-Type"] = `multipart/alternative; boundary="boundary42"`
	if msg.ReplyTo != "" {
		headers["Reply-To"] = sanitize(msg.ReplyTo)
	}

	var body strings.Builder
	for k, v := range headers {
		body.WriteString(fmt.Sprintf("%s: %s\r\n", k, v))
	}
	body.WriteString("\r\n")

	if msg.Text != "" {
		body.WriteString("--boundary42\r\n")
		body.WriteString("Content-Type: text/plain; charset=utf-8\r\n\r\n")
		body.WriteString(msg.Text)
		body.WriteString("\r\n")
	}

	if msg.HTML != "" {
		body.WriteString("--boundary42\r\n")
		body.WriteString("Content-Type: text/html; charset=utf-8\r\n\r\n")
		body.WriteString(msg.HTML)
		body.WriteString("\r\n")
	}

	body.WriteString("--boundary42--\r\n")

	auth := smtp.PlainAuth("", s.cfg.User, s.cfg.Pass, s.cfg.Host)

	if s.cfg.Port == 587 {
		return s.sendSTARTTLS(addr, auth, s.cfg.FromAddr, to, []byte(body.String()))
	}

	return smtp.SendMail(addr, auth, s.cfg.FromAddr, to, []byte(body.String()))
}

func (s *Service) sendSTARTTLS(addr string, auth smtp.Auth, from string, to []string, msg []byte) error {
	conn, err := smtp.Dial(addr)
	if err != nil {
		return err
	}
	defer conn.Close()

	if err := conn.StartTLS(&tls.Config{ServerName: s.cfg.Host}); err != nil {
		return err
	}
	if err := conn.Auth(auth); err != nil {
		return err
	}
	if err := conn.Mail(from); err != nil {
		return err
	}
	for _, t := range to {
		if err := conn.Rcpt(t); err != nil {
			return err
		}
	}
	w, err := conn.Data()
	if err != nil {
		return err
	}
	if _, err := w.Write(msg); err != nil {
		return err
	}
	if err := w.Close(); err != nil {
		return err
	}
	return conn.Quit()
}
