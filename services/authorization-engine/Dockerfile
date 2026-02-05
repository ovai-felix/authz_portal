FROM golang:1.22-alpine AS builder

RUN apk add --no-cache git

WORKDIR /src

COPY go.mod go.sum ./
RUN go mod download

COPY cmd/ cmd/
COPY internal/ internal/

RUN CGO_ENABLED=0 GOOS=linux go build -o /authorization-engine ./cmd/authorization-engine

FROM alpine:3.19

RUN apk add --no-cache ca-certificates

COPY --from=builder /authorization-engine /usr/local/bin/authorization-engine

EXPOSE 50051

USER nobody

ENTRYPOINT ["authorization-engine"]
