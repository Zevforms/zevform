package handler

import (
	"context"
	"fmt"
	"net/http"
	"path/filepath"
	"strings"
	"time"

	"github.com/Zevform/zevform/backend/internal/config"
	"github.com/Zevform/zevform/backend/internal/middleware"
	"github.com/aws/aws-sdk-go-v2/aws"
	awsconfig "github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/google/uuid"
)

const maxUploadSize = 10 << 20 // 10 MB

var blockedExtensions = map[string]bool{
	".exe": true, ".bat": true, ".cmd": true, ".sh": true,
	".msi": true, ".dll": true, ".scr": true, ".com": true,
	".ps1": true, ".vbs": true, ".js": true, ".jar": true,
}

var allowedMIMEPrefixes = []string{
	"image/", "application/pdf", "text/",
	"application/vnd.openxmlformats", "application/vnd.ms-",
}

type UploadHandler struct {
	cfg      *config.Config
	s3Client *s3.Client
}

func NewUploadHandler(cfg *config.Config) *UploadHandler {
	awsCfg, err := awsconfig.LoadDefaultConfig(context.Background(),
		awsconfig.WithRegion(cfg.S3.Region),
	)
	if err != nil {
		panic(fmt.Sprintf("failed to load AWS config: %v", err))
	}

	return &UploadHandler{
		cfg:      cfg,
		s3Client: s3.NewFromConfig(awsCfg),
	}
}

func (h *UploadHandler) Upload(w http.ResponseWriter, r *http.Request) {
	_ = middleware.GetUserClaims(r)

	r.Body = http.MaxBytesReader(w, r.Body, maxUploadSize)
	if err := r.ParseMultipartForm(maxUploadSize); err != nil {
		writeError(w, http.StatusBadRequest, "file too large (max 10MB)")
		return
	}

	file, header, err := r.FormFile("file")
	if err != nil {
		writeError(w, http.StatusBadRequest, "no file provided")
		return
	}
	defer file.Close()

	ext := strings.ToLower(filepath.Ext(header.Filename))
	if blockedExtensions[ext] {
		writeError(w, http.StatusBadRequest, "file type not allowed")
		return
	}

	contentType := header.Header.Get("Content-Type")
	allowed := false
	for _, prefix := range allowedMIMEPrefixes {
		if strings.HasPrefix(contentType, prefix) {
			allowed = true
			break
		}
	}
	if !allowed {
		writeError(w, http.StatusBadRequest, "file type not allowed")
		return
	}

	category := r.FormValue("category")
	if category == "" {
		category = r.FormValue("type")
	}
	if category == "" {
		category = "uploads"
	}
	filename := fmt.Sprintf("%s-%s%s", uuid.New().String(), sanitizeFilename(header.Filename), ext)
	s3Key := fmt.Sprintf("%s/%s", category, filename)

	_, err = h.s3Client.PutObject(context.Background(), &s3.PutObjectInput{
		Bucket:      aws.String(h.cfg.S3.Bucket),
		Key:         aws.String(s3Key),
		Body:        file,
		ContentType: aws.String(contentType),
	})
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to upload file")
		return
	}

	publicURL := fmt.Sprintf("https://%s.s3.%s.amazonaws.com/%s", h.cfg.S3.Bucket, h.cfg.S3.Region, s3Key)

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"url":      publicURL,
		"filename": filename,
		"size":     header.Size,
		"type":     contentType,
		"uploaded": time.Now(),
	})
}

func (h *UploadHandler) Delete(w http.ResponseWriter, r *http.Request) {
	_ = middleware.GetUserClaims(r)

	var req struct {
		URL string `json:"url"`
	}
	if err := readJSON(r, &req); err != nil || req.URL == "" {
		writeError(w, http.StatusBadRequest, "url is required")
		return
	}

	prefix := fmt.Sprintf("https://%s.s3.%s.amazonaws.com/", h.cfg.S3.Bucket, h.cfg.S3.Region)
	if !strings.HasPrefix(req.URL, prefix) {
		writeError(w, http.StatusBadRequest, "invalid file URL")
		return
	}
	s3Key := strings.TrimPrefix(req.URL, prefix)

	if strings.Contains(s3Key, "..") {
		writeError(w, http.StatusBadRequest, "invalid file path")
		return
	}

	_, err := h.s3Client.DeleteObject(context.Background(), &s3.DeleteObjectInput{
		Bucket: aws.String(h.cfg.S3.Bucket),
		Key:    aws.String(s3Key),
	})
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to delete file")
		return
	}

	writeJSON(w, http.StatusOK, map[string]bool{"success": true})
}

func (h *UploadHandler) PresignUpload(w http.ResponseWriter, r *http.Request) {
	_ = middleware.GetUserClaims(r)

	var req struct {
		Filename    string `json:"filename"`
		ContentType string `json:"content_type"`
		Category    string `json:"category"`
	}
	if err := readJSON(r, &req); err != nil || req.Filename == "" {
		writeError(w, http.StatusBadRequest, "filename is required")
		return
	}

	ext := strings.ToLower(filepath.Ext(req.Filename))
	if blockedExtensions[ext] {
		writeError(w, http.StatusBadRequest, "file type not allowed")
		return
	}

	if req.Category == "" {
		req.Category = "uploads"
	}
	if req.ContentType == "" {
		req.ContentType = "application/octet-stream"
	}

	filename := fmt.Sprintf("%s-%s%s", uuid.New().String(), sanitizeFilename(req.Filename), ext)
	s3Key := fmt.Sprintf("%s/%s", req.Category, filename)

	presignClient := s3.NewPresignClient(h.s3Client)
	presigned, err := presignClient.PresignPutObject(context.Background(), &s3.PutObjectInput{
		Bucket:      aws.String(h.cfg.S3.Bucket),
		Key:         aws.String(s3Key),
		ContentType: aws.String(req.ContentType),
	}, s3.WithPresignExpires(15*time.Minute))
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to generate upload URL")
		return
	}

	publicURL := fmt.Sprintf("https://%s.s3.%s.amazonaws.com/%s", h.cfg.S3.Bucket, h.cfg.S3.Region, s3Key)

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"upload_url": presigned.URL,
		"public_url": publicURL,
		"method":     presigned.Method,
		"key":        s3Key,
		"expires_in": "15m",
	})
}

func (h *UploadHandler) ServeFile(w http.ResponseWriter, r *http.Request) {
	path := strings.TrimPrefix(r.URL.Path, "/uploads/")
	if path == "" || strings.Contains(path, "..") {
		http.NotFound(w, r)
		return
	}
	publicURL := fmt.Sprintf("https://%s.s3.%s.amazonaws.com/%s", h.cfg.S3.Bucket, h.cfg.S3.Region, path)
	http.Redirect(w, r, publicURL, http.StatusMovedPermanently)
}

func sanitizeFilename(name string) string {
	name = strings.TrimSuffix(name, filepath.Ext(name))
	name = strings.Map(func(r rune) rune {
		if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') || r == '-' || r == '_' {
			return r
		}
		return '-'
	}, name)
	if len(name) > 50 {
		name = name[:50]
	}
	return name
}
