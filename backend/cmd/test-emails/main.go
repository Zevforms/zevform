package main

import (
	"fmt"
	"log"
	"time"

	"github.com/Zevform/zevform/backend/internal/config"
	"github.com/Zevform/zevform/backend/internal/email"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load()
	cfg, err := config.Load()
	if err != nil {
		log.Fatal(err)
	}
	svc := email.NewService(cfg.SMTP)
	to := "bittucreators@gmail.com"

	templates := []struct {
		subject string
		html    string
	}{
		{"Confirm Email", email.ConfirmEmail("https://www.zevform.com/login?confirmed=true")},
		{"New Form Response", email.FormSubmission("Customer Feedback Survey", "https://www.zevform.com/forms/abc123/responses", 42)},
	}

	fmt.Printf("Sending %d test emails to %s...\n", len(templates), to)

	for i, t := range templates {
		subject := fmt.Sprintf("[Zevform Test] %s", t.subject)
		err := svc.Send(email.Message{
			To:      []string{to},
			Subject: subject,
			HTML:    t.html,
		})
		if err != nil {
			log.Printf("FAILED (%d/%d) %s: %v", i+1, len(templates), t.subject, err)
		} else {
			fmt.Printf("  sent %s\n", t.subject)
		}
		time.Sleep(500 * time.Millisecond)
	}

	fmt.Println("\nDone! Check bittucreators@gmail.com")
}
