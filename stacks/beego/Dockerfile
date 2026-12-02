FROM golang:1.27-bookworm AS build
WORKDIR /src
COPY . .
RUN CGO_ENABLED=1 go build -o /server .

FROM debian:bookworm-slim
WORKDIR /app
COPY --from=build /server /app/server
CMD ["/app/server"]
