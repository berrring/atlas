FROM golang:1.23-alpine AS build
WORKDIR /app
COPY go.mod *.go ./
RUN go build -o atlas-server .

FROM alpine:3.20
WORKDIR /app
COPY --from=build /app/atlas-server .
EXPOSE 8081
CMD ["./atlas-server"]
