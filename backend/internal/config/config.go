package config

import (
	"fmt"
	"os"
	"strconv"
)

type Config struct {
	Port         int
	DatabaseURL  string
	JWTSecret    string
	AppURL       string
	APIURL       string
	SMTP         SMTPConfig
	Dodo         DodoConfig
	Google       OAuthConfig
	Notion       OAuthConfig
	Slack        OAuthConfig
	Discord      OAuthConfig
	Cloudflare   CloudflareConfig
	AzureAI      AzureAIConfig
	Anthropic    AnthropicConfig
	Credits      CreditsConfig
	ContactEmail string
	S3           S3Config
	CloudFront   CloudFrontConfig
}

type CloudFrontConfig struct {
	DistributionID string
	DomainName     string
}

type S3Config struct {
	Bucket string
	Region string
}

type SMTPConfig struct {
	Host     string
	Port     int
	User     string
	Pass     string
	FromName string
	FromAddr string
	// ZeptoAPIKey enables the ZeptoMail API. When set, it is preferred over SMTP.
	ZeptoAPIKey string
	ZeptoAPIURL string
}

type DodoConfig struct {
	APIKey            string
	WebhookSecret     string
	Environment       string
	ProductProMonthly string
	ProductProYearly  string
}

type OAuthConfig struct {
	ClientID     string
	ClientSecret string
}

type CloudflareConfig struct {
	APIKey string
	Email  string
	ZoneID string
}

type AzureAIConfig struct {
	Endpoint       string
	APIKey         string
	DeploymentName string
	APIVersion     string
}

// AnthropicConfig configures the Anthropic Messages API.
// Supports the AWS-external endpoint (ANTHROPIC_BASE_URL +
// ANTHROPIC_WORKSPACE_ID) as well as the standard api.anthropic.com.
// When APIKey is set, Anthropic is preferred over Azure AI.
type AnthropicConfig struct {
	APIKey      string
	BaseURL     string
	WorkspaceID string
	Model       string
}

type CreditsConfig struct {
	Pack50   string
	Pack200  string
	Pack500  string
	Pack1000 string
}

func Load() (*Config, error) {
	port, _ := strconv.Atoi(getEnv("PORT", "8080"))
	smtpPort, _ := strconv.Atoi(getEnv("SMTP_PORT", "587"))

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		return nil, fmt.Errorf("DATABASE_URL is required")
	}

	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" {
		return nil, fmt.Errorf("JWT_SECRET is required")
	}

	return &Config{
		Port:        port,
		DatabaseURL: dbURL,
		JWTSecret:   jwtSecret,
		AppURL:      getEnv("APP_URL", "https://www.zevform.com"),
		APIURL:      getEnv("API_URL", "https://api.zevform.com"),
		SMTP: SMTPConfig{
			Host:     os.Getenv("SMTP_HOST"),
			Port:     smtpPort,
			User:     os.Getenv("SMTP_USER"),
			Pass:     os.Getenv("SMTP_PASS"),
			FromName: getEnv("SMTP_FROM_NAME", "Zevform"),
			FromAddr: getEnv("SMTP_FROM_EMAIL", "noreply@zevform.com"),

			ZeptoAPIKey: os.Getenv("ZEPTOMAIL_API_KEY"),
			ZeptoAPIURL: getEnv("ZEPTOMAIL_API_URL", "https://api.zeptomail.in/v1.1/as/email"),
		},
		Dodo: DodoConfig{
			APIKey:            os.Getenv("DODO_PAYMENTS_API_KEY"),
			WebhookSecret:     os.Getenv("DODO_PAYMENTS_WEBHOOK_KEY"),
			Environment:       getEnv("DODO_PAYMENTS_ENVIRONMENT", "live_mode"),
			ProductProMonthly: os.Getenv("DODO_PRODUCT_PRO_MONTHLY"),
			ProductProYearly:  os.Getenv("DODO_PRODUCT_PRO_YEARLY"),
		},
		Google: OAuthConfig{
			ClientID:     os.Getenv("GOOGLE_CLIENT_ID"),
			ClientSecret: os.Getenv("GOOGLE_CLIENT_SECRET"),
		},
		Notion: OAuthConfig{
			ClientID:     os.Getenv("NOTION_CLIENT_ID"),
			ClientSecret: os.Getenv("NOTION_CLIENT_SECRET"),
		},
		Slack: OAuthConfig{
			ClientID:     os.Getenv("SLACK_CLIENT_ID"),
			ClientSecret: os.Getenv("SLACK_CLIENT_SECRET"),
		},
		Discord: OAuthConfig{
			ClientID:     os.Getenv("DISCORD_CLIENT_ID"),
			ClientSecret: os.Getenv("DISCORD_CLIENT_SECRET"),
		},
		Cloudflare: CloudflareConfig{
			APIKey: os.Getenv("CLOUDFLARE_API_KEY"),
			Email:  os.Getenv("CLOUDFLARE_EMAIL"),
			ZoneID: os.Getenv("CLOUDFLARE_ZONE_ID"),
		},
		CloudFront: CloudFrontConfig{
			DistributionID: os.Getenv("CLOUDFRONT_DISTRIBUTION_ID"),
			DomainName:     os.Getenv("CLOUDFRONT_DOMAIN_NAME"),
		},
		AzureAI: AzureAIConfig{
			Endpoint:       os.Getenv("AZURE_AI_ENDPOINT"),
			APIKey:         os.Getenv("AZURE_AI_API_KEY"),
			DeploymentName: getEnv("AZURE_AI_DEPLOYMENT", "Zevform-GPT"),
			APIVersion:     getEnv("AZURE_AI_API_VERSION", "2025-04-01-preview"),
		},
		Anthropic: AnthropicConfig{
			APIKey:      os.Getenv("ANTHROPIC_API_KEY"),
			BaseURL:     getEnv("ANTHROPIC_BASE_URL", "https://api.anthropic.com"),
			WorkspaceID: os.Getenv("ANTHROPIC_WORKSPACE_ID"),
			Model:       getEnv("ANTHROPIC_MODEL", "claude-opus-4-8"),
		},
		Credits: CreditsConfig{
			Pack50:   os.Getenv("DODO_PRODUCT_CREDITS_50"),
			Pack200:  os.Getenv("DODO_PRODUCT_CREDITS_200"),
			Pack500:  os.Getenv("DODO_PRODUCT_CREDITS_500"),
			Pack1000: os.Getenv("DODO_PRODUCT_CREDITS_1000"),
		},
		ContactEmail: getEnv("CONTACT_EMAIL", "hello@zevform.com"),
		S3: S3Config{
			Bucket: getEnv("S3_BUCKET", "zevform-uploads"),
			Region: getEnv("AWS_REGION", "us-east-1"),
		},
	}, nil
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
