package main

import (
	"fmt"
	"os"

	"github.com/Zevform/zevform/backend/internal/auth"
)

func main() {
	svc := auth.NewService(os.Getenv("JWT_SECRET"))
	pair, err := svc.GenerateTokenPair(os.Args[1], os.Args[2])
	if err != nil {
		panic(err)
	}
	fmt.Print(pair.AccessToken)
}
