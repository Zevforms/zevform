package model

import (
	"encoding/json"
	"time"
)

type User struct {
	ID           string    `json:"id"`
	Email        string    `json:"email"`
	FullName     string    `json:"full_name,omitempty"`
	AvatarURL    string    `json:"avatar_url,omitempty"`
	PasswordHash string    `json:"-"`
	Provider     string    `json:"provider,omitempty"`
	ProviderID   string    `json:"provider_id,omitempty"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type Workspace struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	Slug      string    `json:"slug"`
	Icon      string    `json:"icon"`
	OwnerID   string    `json:"owner_id"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type WorkspaceMember struct {
	ID          string    `json:"id"`
	WorkspaceID string    `json:"workspace_id"`
	UserID      string    `json:"user_id"`
	Role        string    `json:"role"`
	JoinedAt    time.Time `json:"joined_at"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
	Email       string    `json:"email,omitempty"`
	FullName    string    `json:"full_name,omitempty"`
}

type Form struct {
	ID          string          `json:"id"`
	UserID      string          `json:"user_id"`
	WorkspaceID *string         `json:"workspace_id,omitempty"`
	Title       string          `json:"title"`
	Slug        string          `json:"short_id"`
	Description *string         `json:"description,omitempty"`
	Questions   json.RawMessage `json:"questions"`
	Settings    json.RawMessage `json:"settings"`
	IsPublished bool            `json:"is_published"`
	CreatedAt   time.Time       `json:"created_at"`
	UpdatedAt   time.Time       `json:"updated_at"`
}

type Response struct {
	ID          string          `json:"id"`
	FormID      string          `json:"form_id"`
	Answers     json.RawMessage `json:"answers"`
	SubmittedAt time.Time       `json:"submitted_at"`
	Metadata    json.RawMessage `json:"metadata,omitempty"`
}

type FormView struct {
	ID                string          `json:"id"`
	FormID            string          `json:"form_id"`
	ViewedAt          time.Time       `json:"viewed_at"`
	VisitorID         *string         `json:"visitor_id,omitempty"`
	IPAddress         *string         `json:"ip_address,omitempty"`
	UserAgent         *string         `json:"user_agent,omitempty"`
	Referrer          *string         `json:"referrer,omitempty"`
	Country           *string         `json:"country,omitempty"`
	DeviceType        *string         `json:"device_type,omitempty"`
	StartedForm       bool            `json:"started_form"`
	CompletedForm     bool            `json:"completed_form"`
	DropOffQuestionID *string         `json:"drop_off_question_id,omitempty"`
	TimeSpentSeconds  *int            `json:"time_spent_seconds,omitempty"`
	Metadata          json.RawMessage `json:"metadata,omitempty"`
}

type TeamInvitation struct {
	ID          string     `json:"id"`
	Email       string     `json:"email"`
	InviterID   string     `json:"inviter_id"`
	WorkspaceID string     `json:"workspace_id"`
	Role        string     `json:"role"`
	Token       string     `json:"token"`
	Status      string     `json:"status"`
	ExpiresAt   time.Time  `json:"expires_at"`
	EmailSent   bool       `json:"email_sent"`
	EmailSentAt *time.Time `json:"email_sent_at,omitempty"`
	AcceptedAt  *time.Time `json:"accepted_at,omitempty"`
	AcceptedBy  string     `json:"accepted_by,omitempty"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`
}

type OAuthToken struct {
	ID           string          `json:"id"`
	UserID       string          `json:"user_id"`
	Provider     string          `json:"provider"`
	AccessToken  string          `json:"-"`
	RefreshToken string          `json:"-"`
	TokenType    string          `json:"token_type"`
	ExpiresAt    *time.Time      `json:"expires_at,omitempty"`
	Scope        string          `json:"scope,omitempty"`
	ProviderData json.RawMessage `json:"provider_data,omitempty"`
	CreatedAt    time.Time       `json:"created_at"`
	UpdatedAt    time.Time       `json:"updated_at"`
}

type Subscription struct {
	ID                 string          `json:"id"`
	WorkspaceID        string          `json:"workspace_id"`
	DodoCustomerID     string          `json:"dodo_customer_id,omitempty"`
	DodoSubscriptionID string          `json:"dodo_subscription_id,omitempty"`
	Plan               string          `json:"plan"`
	BillingCycle       string          `json:"billing_cycle,omitempty"`
	Status             string          `json:"status"`
	CurrentPeriodStart *time.Time      `json:"current_period_start,omitempty"`
	CurrentPeriodEnd   *time.Time      `json:"current_period_end,omitempty"`
	CancelledAt        *time.Time      `json:"cancelled_at,omitempty"`
	TrialEndsAt        *time.Time      `json:"trial_ends_at,omitempty"`
	Metadata           json.RawMessage `json:"metadata,omitempty"`
	CreatedAt          time.Time       `json:"created_at"`
	UpdatedAt          time.Time       `json:"updated_at"`
}

type PaymentHistory struct {
	ID             string    `json:"id"`
	SubscriptionID string    `json:"subscription_id,omitempty"`
	WorkspaceID    string    `json:"workspace_id"`
	DodoPaymentID  string    `json:"dodo_payment_id,omitempty"`
	Amount         int       `json:"amount"`
	Currency       string    `json:"currency"`
	Status         string    `json:"status"`
	PaymentMethod  string    `json:"payment_method,omitempty"`
	InvoiceURL     string    `json:"invoice_url,omitempty"`
	CreatedAt      time.Time `json:"created_at"`
}

type APIKey struct {
	ID          string     `json:"id"`
	WorkspaceID string     `json:"workspace_id"`
	Name        string     `json:"name"`
	KeyHash     string     `json:"-"`
	KeyPrefix   string     `json:"key_prefix"`
	CreatedBy   string     `json:"created_by"`
	CreatedAt   time.Time  `json:"created_at"`
	LastUsedAt  *time.Time `json:"last_used_at,omitempty"`
}

type WorkspaceDomain struct {
	ID                string      `json:"id"`
	WorkspaceID       string      `json:"workspace_id"`
	Domain            string      `json:"domain"`
	VerificationToken string      `json:"verification_token,omitempty"`
	Status            string      `json:"status"`
	CreatedBy         string      `json:"created_by"`
	CreatedAt         time.Time   `json:"created_at"`
	VerifiedAt        *time.Time  `json:"verified_at,omitempty"`
	LastVerifiedAt    *time.Time  `json:"last_verified_at,omitempty"`
	Favicon           string      `json:"favicon,omitempty"`
	MetaTitle         string      `json:"meta_title,omitempty"`
	MetaDescription   string      `json:"meta_description,omitempty"`
	MetaImage         string      `json:"meta_image,omitempty"`
	SearchIndexing    bool        `json:"search_indexing"`
	CodeInjection     string      `json:"code_injection,omitempty"`
	ACMCertificateARN string      `json:"acm_certificate_arn,omitempty"`
	ACMStatus         string      `json:"acm_status,omitempty"`
	CNAMETarget       string      `json:"cname_target,omitempty"`
	DNSRecords        []DNSRecord `json:"dns_records,omitempty"`
}

type DNSRecord struct {
	Name  string `json:"name"`
	Type  string `json:"type"`
	Value string `json:"value"`
}

type DomainURL struct {
	ID              string    `json:"id"`
	DomainID        string    `json:"domain_id"`
	FormID          string    `json:"form_id"`
	Slug            string    `json:"slug"`
	IsDefault       bool      `json:"is_default"`
	MetaTitle       string    `json:"meta_title,omitempty"`
	MetaDescription string    `json:"meta_description,omitempty"`
	MetaImage       string    `json:"meta_image,omitempty"`
	UserID          string    `json:"user_id,omitempty"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}

type WebhookLog struct {
	ID           string          `json:"id"`
	FormID       string          `json:"form_id"`
	ResponseID   string          `json:"response_id,omitempty"`
	WebhookID    string          `json:"webhook_id"`
	WebhookURL   string          `json:"webhook_url"`
	EventType    string          `json:"event_type"`
	Status       string          `json:"status"`
	StatusCode   int             `json:"status_code,omitempty"`
	RequestBody  json.RawMessage `json:"request_body,omitempty"`
	ResponseBody string          `json:"response_body,omitempty"`
	ErrorMessage string          `json:"error_message,omitempty"`
	DurationMs   int             `json:"duration_ms,omitempty"`
	RetryCount   int             `json:"retry_count"`
	CreatedAt    time.Time       `json:"created_at"`
}

type CreditPurchase struct {
	ID            string    `json:"id"`
	WorkspaceID   string    `json:"workspace_id"`
	UserID        string    `json:"user_id"`
	Credits       int       `json:"credits"`
	Amount        int       `json:"amount"`
	Currency      string    `json:"currency"`
	DodoPaymentID string    `json:"dodo_payment_id,omitempty"`
	Status        string    `json:"status"`
	CreatedAt     time.Time `json:"created_at"`
}

type NotificationPreference struct {
	UserID              string    `json:"user_id"`
	EmailNewResponse    bool      `json:"email_new_response"`
	EmailWeeklyDigest   bool      `json:"email_weekly_digest"`
	EmailProductUpdates bool      `json:"email_product_updates"`
	EmailMarketing      bool      `json:"email_marketing"`
	CreatedAt           time.Time `json:"created_at"`
	UpdatedAt           time.Time `json:"updated_at"`
}

type WaitlistEntry struct {
	ID        string    `json:"id"`
	Email     string    `json:"email"`
	Name      string    `json:"name,omitempty"`
	CreatedAt time.Time `json:"created_at"`
}
