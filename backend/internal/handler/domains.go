package handler

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"net"
	"net/http"
	"strings"

	"github.com/Zevform/zevform/backend/internal/config"
	"github.com/Zevform/zevform/backend/internal/middleware"
	"github.com/Zevform/zevform/backend/internal/model"
	"github.com/Zevform/zevform/backend/internal/store"
	"github.com/aws/aws-sdk-go-v2/aws"
	awsconfig "github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/service/acm"
	acmtypes "github.com/aws/aws-sdk-go-v2/service/acm/types"
	"github.com/aws/aws-sdk-go-v2/service/cloudfront"
	cftypes "github.com/aws/aws-sdk-go-v2/service/cloudfront/types"
)

type DomainHandler struct {
	store *store.Store
	cfg   *config.Config
	acm   *acm.Client
	cf    *cloudfront.Client
}

// freePlanDomainLimit is the number of custom domains a workspace without an
// active paid subscription may create. Paid plans get unlimited domains.
const freePlanDomainLimit = 1

// hasActiveSubscription reports whether the workspace has an active paid plan.
func (h *DomainHandler) hasActiveSubscription(ctx context.Context, workspaceID string) bool {
	sub, err := h.store.GetSubscriptionByWorkspace(ctx, workspaceID)
	if err != nil || sub == nil {
		return false
	}
	return sub.Status == "active"
}

func NewDomainHandler(store *store.Store, cfg *config.Config) *DomainHandler {
	awsCfg, err := awsconfig.LoadDefaultConfig(context.Background(),
		awsconfig.WithRegion("us-east-1"), // ACM certs for CloudFront must be in us-east-1
	)
	if err != nil {
		fmt.Printf("[domains] WARNING: failed to load AWS config: %v\n", err)
		return &DomainHandler{store: store, cfg: cfg}
	}

	return &DomainHandler{
		store: store,
		cfg:   cfg,
		acm:   acm.NewFromConfig(awsCfg),
		cf:    cloudfront.NewFromConfig(awsCfg),
	}
}

func (h *DomainHandler) List(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.PathValue("workspaceId")

	if _, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID); err != nil {
		writeError(w, http.StatusForbidden, "access denied")
		return
	}

	domains, err := h.store.GetDomainsByWorkspace(r.Context(), workspaceID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to fetch domains")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"domains": domains})
}

func (h *DomainHandler) Create(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.PathValue("workspaceId")

	role, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID)
	if err != nil || (role != "owner" && role != "admin") {
		writeError(w, http.StatusForbidden, "admin access required")
		return
	}

	var req struct {
		Domain string `json:"domain"`
	}
	if err := readJSON(r, &req); err != nil || req.Domain == "" {
		writeError(w, http.StatusBadRequest, "domain is required")
		return
	}

	// Enforce domain limits by plan: free plans get 1 domain, paid plans (active
	// subscription) get unlimited. This must be enforced server-side — the
	// frontend cap is only advisory and can be bypassed via the API.
	if !h.hasActiveSubscription(r.Context(), workspaceID) {
		existing, err := h.store.GetDomainsByWorkspace(r.Context(), workspaceID)
		if err != nil {
			writeError(w, http.StatusInternalServerError, "failed to check domain limit")
			return
		}
		if len(existing) >= freePlanDomainLimit {
			writeError(w, http.StatusForbidden, "Upgrade to a paid plan for unlimited custom domains")
			return
		}
	}

	tokenBytes := make([]byte, 16)
	if _, err := rand.Read(tokenBytes); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to generate verification token")
		return
	}
	verificationToken := "zevform-verify-" + hex.EncodeToString(tokenBytes)

	cnameTarget := h.cfg.CloudFront.DomainName

	domain := &model.WorkspaceDomain{
		WorkspaceID:       workspaceID,
		Domain:            req.Domain,
		VerificationToken: verificationToken,
		Status:            "pending",
		CreatedBy:         claims.UserID,
		CNAMETarget:       cnameTarget,
	}

	// Auto-verify subdomains (*.zevform.com) — we control the parent domain
	isSubdomain := strings.HasSuffix(req.Domain, ".zevform.com")
	if isSubdomain {
		domain.Status = "verified"
	}

	// Request ACM certificate for custom domains only (not subdomains)
	if h.acm != nil && !isSubdomain {
		certOut, err := h.acm.RequestCertificate(r.Context(), &acm.RequestCertificateInput{
			DomainName:       aws.String(req.Domain),
			ValidationMethod: acmtypes.ValidationMethodDns,
			Tags: []acmtypes.Tag{
				{Key: aws.String("Service"), Value: aws.String("zevform")},
				{Key: aws.String("WorkspaceID"), Value: aws.String(workspaceID)},
			},
		})
		if err != nil {
			fmt.Printf("[domains] ACM RequestCertificate error: %v\n", err)
		} else {
			domain.ACMCertificateARN = *certOut.CertificateArn
			domain.ACMStatus = "pending_validation"

			// Fetch the DNS validation records from ACM
			descOut, err := h.acm.DescribeCertificate(r.Context(), &acm.DescribeCertificateInput{
				CertificateArn: certOut.CertificateArn,
			})
			if err == nil && descOut.Certificate != nil {
				for _, dvo := range descOut.Certificate.DomainValidationOptions {
					if dvo.ResourceRecord != nil {
						domain.DNSRecords = append(domain.DNSRecords, model.DNSRecord{
							Name:  aws.ToString(dvo.ResourceRecord.Name),
							Type:  string(dvo.ResourceRecord.Type),
							Value: aws.ToString(dvo.ResourceRecord.Value),
						})
					}
				}
			}
		}
	}

	if err := h.store.CreateDomain(r.Context(), domain); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create domain")
		return
	}

	// Build response with DNS setup instructions
	dnsRecords := domain.DNSRecords
	// Always include the CNAME record pointing to CloudFront
	dnsRecords = append(dnsRecords, model.DNSRecord{
		Name:  req.Domain,
		Type:  "CNAME",
		Value: cnameTarget,
	})

	writeJSON(w, http.StatusCreated, map[string]interface{}{
		"domain":      domain,
		"dns_records": dnsRecords,
		"instructions": fmt.Sprintf(
			"Add the DNS records shown above at your domain registrar. "+
				"The CNAME record for %s pointing to %s routes traffic via CloudFront. "+
				"The other CNAME record(s) validate your SSL certificate.",
			req.Domain, cnameTarget,
		),
	})
}

func (h *DomainHandler) Get(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.PathValue("workspaceId")
	domainID := r.PathValue("domainId")

	if _, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID); err != nil {
		writeError(w, http.StatusForbidden, "access denied")
		return
	}

	domain, err := h.store.GetDomainByID(r.Context(), domainID)
	if err != nil {
		writeError(w, http.StatusNotFound, "domain not found")
		return
	}

	writeJSON(w, http.StatusOK, domain)
}

func (h *DomainHandler) Update(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.PathValue("workspaceId")
	domainID := r.PathValue("domainId")

	role, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID)
	if err != nil || (role != "owner" && role != "admin") {
		writeError(w, http.StatusForbidden, "admin access required")
		return
	}

	domain, err := h.store.GetDomainByID(r.Context(), domainID)
	if err != nil {
		writeError(w, http.StatusNotFound, "domain not found")
		return
	}

	var req struct {
		Favicon         *string `json:"favicon"`
		MetaTitle       *string `json:"meta_title"`
		MetaDescription *string `json:"meta_description"`
		MetaImage       *string `json:"meta_image"`
		SearchIndexing  *bool   `json:"search_indexing"`
		CodeInjection   *string `json:"code_injection"`
	}
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request")
		return
	}

	if req.Favicon != nil {
		domain.Favicon = *req.Favicon
	}
	if req.MetaTitle != nil {
		domain.MetaTitle = *req.MetaTitle
	}
	if req.MetaDescription != nil {
		domain.MetaDescription = *req.MetaDescription
	}
	if req.MetaImage != nil {
		domain.MetaImage = *req.MetaImage
	}
	if req.SearchIndexing != nil {
		domain.SearchIndexing = *req.SearchIndexing
	}
	if req.CodeInjection != nil {
		domain.CodeInjection = *req.CodeInjection
	}

	if err := h.store.UpdateDomain(r.Context(), domain); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to update domain")
		return
	}

	writeJSON(w, http.StatusOK, domain)
}

func (h *DomainHandler) Delete(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.PathValue("workspaceId")
	domainID := r.PathValue("domainId")

	role, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID)
	if err != nil || (role != "owner" && role != "admin") {
		writeError(w, http.StatusForbidden, "admin access required")
		return
	}

	// Clean up ACM certificate and CloudFront alias
	domain, err := h.store.GetDomainByID(r.Context(), domainID)
	if err == nil {
		// Remove from CloudFront aliases
		if h.cf != nil && h.cfg.CloudFront.DistributionID != "" {
			h.removeCloudFrontAlias(r.Context(), domain.Domain)
		}
		// Delete ACM certificate
		if domain.ACMCertificateARN != "" && h.acm != nil {
			_, delErr := h.acm.DeleteCertificate(r.Context(), &acm.DeleteCertificateInput{
				CertificateArn: aws.String(domain.ACMCertificateARN),
			})
			if delErr != nil {
				fmt.Printf("[domains] ACM DeleteCertificate error: %v\n", delErr)
			}
		}
	}

	if err := h.store.DeleteDomain(r.Context(), domainID); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to delete domain")
		return
	}

	writeJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// Domain URLs

func (h *DomainHandler) ListURLs(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.PathValue("workspaceId")
	domainID := r.PathValue("domainId")

	if _, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID); err != nil {
		writeError(w, http.StatusForbidden, "access denied")
		return
	}

	urls, err := h.store.GetDomainURLsByDomain(r.Context(), domainID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to fetch URLs")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"urls": urls})
}

func (h *DomainHandler) CreateURL(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.PathValue("workspaceId")
	domainID := r.PathValue("domainId")

	role, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID)
	if err != nil || (role != "owner" && role != "admin") {
		writeError(w, http.StatusForbidden, "admin access required")
		return
	}

	var req model.DomainURL
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request")
		return
	}

	req.DomainID = domainID
	req.UserID = claims.UserID

	if err := h.store.CreateDomainURL(r.Context(), &req); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create URL")
		return
	}

	writeJSON(w, http.StatusCreated, req)
}

func (h *DomainHandler) UpdateURL(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.PathValue("workspaceId")
	urlID := r.PathValue("urlId")

	role, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID)
	if err != nil || (role != "owner" && role != "admin") {
		writeError(w, http.StatusForbidden, "admin access required")
		return
	}

	var req model.DomainURL
	if err := readJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request")
		return
	}
	req.ID = urlID

	if err := h.store.UpdateDomainURL(r.Context(), &req); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to update URL")
		return
	}

	writeJSON(w, http.StatusOK, req)
}

func (h *DomainHandler) DeleteURL(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.PathValue("workspaceId")
	urlID := r.PathValue("urlId")

	role, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID)
	if err != nil || (role != "owner" && role != "admin") {
		writeError(w, http.StatusForbidden, "admin access required")
		return
	}

	if err := h.store.DeleteDomainURL(r.Context(), urlID); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to delete URL")
		return
	}

	writeJSON(w, http.StatusOK, map[string]bool{"success": true})
}

// Verify triggers DNS verification for a domain
func (h *DomainHandler) Verify(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.PathValue("workspaceId")
	domainID := r.PathValue("domainId")

	role, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID)
	if err != nil || (role != "owner" && role != "admin") {
		writeError(w, http.StatusForbidden, "admin access required")
		return
	}

	domain, err := h.store.GetDomainByID(r.Context(), domainID)
	if err != nil {
		writeError(w, http.StatusNotFound, "domain not found")
		return
	}

	dnsVerified := false
	acmVerified := false
	messages := []string{}

	// 1. Check ACM certificate status
	if h.acm != nil && domain.ACMCertificateARN != "" {
		descOut, err := h.acm.DescribeCertificate(r.Context(), &acm.DescribeCertificateInput{
			CertificateArn: aws.String(domain.ACMCertificateARN),
		})
		if err == nil && descOut.Certificate != nil {
			domain.ACMStatus = string(descOut.Certificate.Status)
			if descOut.Certificate.Status == acmtypes.CertificateStatusIssued {
				acmVerified = true
			} else {
				messages = append(messages, fmt.Sprintf("SSL certificate status: %s. Add the CNAME validation records at your DNS provider.", domain.ACMStatus))

				// Refresh DNS validation records in case they weren't available before
				domain.DNSRecords = nil
				for _, dvo := range descOut.Certificate.DomainValidationOptions {
					if dvo.ResourceRecord != nil {
						domain.DNSRecords = append(domain.DNSRecords, model.DNSRecord{
							Name:  aws.ToString(dvo.ResourceRecord.Name),
							Type:  string(dvo.ResourceRecord.Type),
							Value: aws.ToString(dvo.ResourceRecord.Value),
						})
					}
				}
			}
		}
	}

	// 2. Check DNS CNAME/TXT records for domain routing verification
	txtRecords, err := net.LookupTXT(domain.Domain)
	if err == nil {
		for _, txt := range txtRecords {
			if strings.Contains(txt, domain.VerificationToken) {
				dnsVerified = true
				break
			}
		}
	}

	if !dnsVerified {
		cname, err := net.LookupCNAME(domain.Domain)
		if err == nil && (strings.Contains(cname, "zevform") || strings.Contains(cname, "cloudfront.net")) {
			dnsVerified = true
		}
	}

	verified := dnsVerified && (acmVerified || domain.ACMCertificateARN == "")

	if verified {
		domain.Status = "verified"
		// Add domain as CloudFront alias now that both DNS and SSL are verified
		if h.cf != nil && h.cfg.CloudFront.DistributionID != "" && domain.ACMCertificateARN != "" {
			if err := h.addCloudFrontAlias(r.Context(), domain.Domain, domain.ACMCertificateARN); err != nil {
				fmt.Printf("[domains] CloudFront addAlias error: %v\n", err)
			}
		}
		h.store.UpdateDomain(r.Context(), domain)
		writeJSON(w, http.StatusOK, map[string]interface{}{
			"verified":     true,
			"domain":       domain,
			"ssl_status":   domain.ACMStatus,
			"dns_verified": dnsVerified,
		})
	} else {
		if !dnsVerified {
			messages = append(messages, fmt.Sprintf("DNS verification failed. Point %s to %s via CNAME, or add a TXT record with value: %s", domain.Domain, domain.CNAMETarget, domain.VerificationToken))
		}
		// Update DNS records and ACM status in DB even on failure
		h.store.UpdateDomain(r.Context(), domain)
		writeJSON(w, http.StatusOK, map[string]interface{}{
			"verified":     false,
			"dns_verified": dnsVerified,
			"ssl_verified": acmVerified,
			"ssl_status":   domain.ACMStatus,
			"dns_records":  domain.DNSRecords,
			"messages":     messages,
		})
	}
}

// Status returns the current verification status of a domain
func (h *DomainHandler) Status(w http.ResponseWriter, r *http.Request) {
	claims := middleware.GetUserClaims(r)
	workspaceID := r.PathValue("workspaceId")
	domainID := r.PathValue("domainId")

	if _, err := h.store.GetMemberRole(r.Context(), workspaceID, claims.UserID); err != nil {
		writeError(w, http.StatusForbidden, "access denied")
		return
	}

	domain, err := h.store.GetDomainByID(r.Context(), domainID)
	if err != nil {
		writeError(w, http.StatusNotFound, "domain not found")
		return
	}

	// Refresh ACM status if certificate exists
	if h.acm != nil && domain.ACMCertificateARN != "" {
		descOut, err := h.acm.DescribeCertificate(r.Context(), &acm.DescribeCertificateInput{
			CertificateArn: aws.String(domain.ACMCertificateARN),
		})
		if err == nil && descOut.Certificate != nil {
			domain.ACMStatus = string(descOut.Certificate.Status)
		}
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"status":              domain.Status,
		"verification_token":  domain.VerificationToken,
		"verified_at":         domain.VerifiedAt,
		"last_verified_at":    domain.LastVerifiedAt,
		"acm_certificate_arn": domain.ACMCertificateARN,
		"acm_status":          domain.ACMStatus,
		"cname_target":        domain.CNAMETarget,
		"dns_records":         domain.DNSRecords,
	})
}

// addCloudFrontAlias adds a custom domain as a CNAME alias on the CloudFront distribution
func (h *DomainHandler) addCloudFrontAlias(ctx context.Context, domainName, certARN string) error {
	distID := h.cfg.CloudFront.DistributionID

	// Get current distribution config
	getOut, err := h.cf.GetDistributionConfig(ctx, &cloudfront.GetDistributionConfigInput{
		Id: aws.String(distID),
	})
	if err != nil {
		return fmt.Errorf("get distribution config: %w", err)
	}

	distConfig := getOut.DistributionConfig
	etag := getOut.ETag

	// Check if alias already exists
	for _, alias := range distConfig.Aliases.Items {
		if alias == domainName {
			return nil // already added
		}
	}

	// Add the new alias
	distConfig.Aliases.Items = append(distConfig.Aliases.Items, domainName)
	distConfig.Aliases.Quantity = aws.Int32(int32(len(distConfig.Aliases.Items)))

	// Use the domain's ACM cert via SNI
	distConfig.ViewerCertificate = &cftypes.ViewerCertificate{
		ACMCertificateArn:      aws.String(certARN),
		SSLSupportMethod:       cftypes.SSLSupportMethodSniOnly,
		MinimumProtocolVersion: cftypes.MinimumProtocolVersionTLSv12016,
	}

	_, err = h.cf.UpdateDistribution(ctx, &cloudfront.UpdateDistributionInput{
		Id:                 aws.String(distID),
		DistributionConfig: distConfig,
		IfMatch:            etag,
	})
	if err != nil {
		return fmt.Errorf("update distribution: %w", err)
	}

	fmt.Printf("[domains] Added CloudFront alias: %s\n", domainName)
	return nil
}

// removeCloudFrontAlias removes a custom domain alias from the CloudFront distribution
func (h *DomainHandler) removeCloudFrontAlias(ctx context.Context, domainName string) {
	distID := h.cfg.CloudFront.DistributionID
	if distID == "" {
		return
	}

	getOut, err := h.cf.GetDistributionConfig(ctx, &cloudfront.GetDistributionConfigInput{
		Id: aws.String(distID),
	})
	if err != nil {
		fmt.Printf("[domains] CloudFront get config error: %v\n", err)
		return
	}

	distConfig := getOut.DistributionConfig
	etag := getOut.ETag

	// Remove the alias
	newAliases := make([]string, 0, len(distConfig.Aliases.Items))
	found := false
	for _, alias := range distConfig.Aliases.Items {
		if alias == domainName {
			found = true
			continue
		}
		newAliases = append(newAliases, alias)
	}

	if !found {
		return // alias wasn't there
	}

	distConfig.Aliases.Items = newAliases
	distConfig.Aliases.Quantity = aws.Int32(int32(len(newAliases)))

	// If no more custom domains, revert to default CloudFront cert
	if len(newAliases) == 0 {
		distConfig.ViewerCertificate = &cftypes.ViewerCertificate{
			CloudFrontDefaultCertificate: aws.Bool(true),
		}
	}

	_, err = h.cf.UpdateDistribution(ctx, &cloudfront.UpdateDistributionInput{
		Id:                 aws.String(distID),
		DistributionConfig: distConfig,
		IfMatch:            etag,
	})
	if err != nil {
		fmt.Printf("[domains] CloudFront remove alias error: %v\n", err)
		return
	}

	fmt.Printf("[domains] Removed CloudFront alias: %s\n", domainName)
}

// ── Internal endpoints (no auth, called by frontend proxy) ──

// DomainLookup resolves a subdomain or custom domain to domain info
func (h *DomainHandler) DomainLookup(w http.ResponseWriter, r *http.Request) {
	lookupType := r.URL.Query().Get("type")

	switch lookupType {
	case "subdomain":
		slug := r.URL.Query().Get("slug")
		if slug == "" {
			writeError(w, http.StatusBadRequest, "slug is required")
			return
		}
		domain, err := h.store.GetDomainBySubdomain(r.Context(), slug)
		if err != nil {
			writeError(w, http.StatusNotFound, "subdomain not found")
			return
		}
		writeJSON(w, http.StatusOK, map[string]interface{}{
			"domain": map[string]interface{}{
				"id":           domain.ID,
				"domain":       domain.Domain,
				"workspace_id": domain.WorkspaceID,
				"type":         "subdomain",
			},
		})

	case "custom":
		domainName := r.URL.Query().Get("domain")
		if domainName == "" {
			writeError(w, http.StatusBadRequest, "domain is required")
			return
		}
		domain, err := h.store.GetDomainByCustomDomain(r.Context(), domainName)
		if err != nil {
			writeError(w, http.StatusNotFound, "domain not found")
			return
		}
		writeJSON(w, http.StatusOK, map[string]interface{}{
			"domain": map[string]interface{}{
				"id":           domain.ID,
				"domain":       domain.Domain,
				"workspace_id": domain.WorkspaceID,
				"type":         "custom",
			},
		})

	default:
		writeError(w, http.StatusBadRequest, "type must be 'subdomain' or 'custom'")
	}
}

// DomainURLs returns all URLs mapped to a domain (for proxy resolution)
func (h *DomainHandler) DomainURLs(w http.ResponseWriter, r *http.Request) {
	domainID := r.URL.Query().Get("domain_id")
	if domainID == "" {
		writeError(w, http.StatusBadRequest, "domain_id is required")
		return
	}

	urls, err := h.store.GetDomainURLsByDomain(r.Context(), domainID)
	if err != nil {
		writeJSON(w, http.StatusOK, map[string]interface{}{"urls": []interface{}{}})
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"urls": urls})
}
