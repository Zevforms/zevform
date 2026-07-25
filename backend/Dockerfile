FROM golang:1.25-alpine AS builder

WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o /bin/server ./cmd/server

FROM alpine:3.21

RUN apk --no-cache add ca-certificates tzdata curl
COPY --from=builder /bin/server /bin/server
COPY migrations /migrations

HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=2 \
  CMD curl -f http://localhost:8080/health || exit 1

EXPOSE 8080
STOPSIGNAL SIGTERM
ENTRYPOINT ["/bin/server"]
