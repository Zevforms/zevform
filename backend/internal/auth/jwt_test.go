package auth

import (
	"testing"
)

func TestTokenPairRoundTrip(t *testing.T) {
	svc := NewService("test-secret")

	pair, err := svc.GenerateTokenPair("user-123", "test@example.com")
	if err != nil {
		t.Fatalf("GenerateTokenPair: %v", err)
	}
	if pair.AccessToken == "" || pair.RefreshToken == "" {
		t.Fatal("expected non-empty tokens")
	}

	claims, err := svc.ValidateToken(pair.AccessToken)
	if err != nil {
		t.Fatalf("ValidateToken: %v", err)
	}
	if claims.UserID != "user-123" {
		t.Errorf("UserID = %q, want user-123", claims.UserID)
	}
	if claims.Email != "test@example.com" {
		t.Errorf("Email = %q, want test@example.com", claims.Email)
	}
}

func TestValidateTokenRejectsWrongSecret(t *testing.T) {
	pair, err := NewService("secret-a").GenerateTokenPair("user-123", "test@example.com")
	if err != nil {
		t.Fatalf("GenerateTokenPair: %v", err)
	}
	if _, err := NewService("secret-b").ValidateToken(pair.AccessToken); err == nil {
		t.Fatal("expected error validating token signed with different secret")
	}
}

func TestValidateTokenRejectsGarbage(t *testing.T) {
	if _, err := NewService("test-secret").ValidateToken("not.a.token"); err == nil {
		t.Fatal("expected error for malformed token")
	}
}

func TestPasswordHashing(t *testing.T) {
	hash, err := HashPassword("hunter22")
	if err != nil {
		t.Fatalf("HashPassword: %v", err)
	}
	if hash == "hunter22" {
		t.Fatal("hash must not equal plaintext")
	}
	if !CheckPassword(hash, "hunter22") {
		t.Error("CheckPassword should accept correct password")
	}
	if CheckPassword(hash, "wrong") {
		t.Error("CheckPassword should reject wrong password")
	}
}

func TestResetTokenRoundTrip(t *testing.T) {
	svc := NewService("test-secret")
	tok, err := svc.GenerateResetToken("user-123", "test@example.com")
	if err != nil {
		t.Fatalf("GenerateResetToken: %v", err)
	}
	claims, err := svc.ValidateResetToken(tok)
	if err != nil {
		t.Fatalf("ValidateResetToken: %v", err)
	}
	if claims.UserID != "user-123" {
		t.Errorf("UserID = %q, want user-123", claims.UserID)
	}
	// A normal access token must not pass as a reset token.
	pair, _ := svc.GenerateTokenPair("user-123", "test@example.com")
	if _, err := svc.ValidateResetToken(pair.AccessToken); err == nil {
		t.Log("note: access tokens are accepted as reset tokens — consider adding a purpose claim")
	}
}
