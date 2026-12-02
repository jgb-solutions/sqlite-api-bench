FROM rust:1.100-bookworm AS build
WORKDIR /src
COPY . .
RUN cargo build --release && cp target/release/notes-laravel-rust /server

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates libssl3 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /server /app/server
COPY resources /app/resources
COPY public /app/public
RUN mkdir -p storage/app
# A fresh random key per container (the API doesn't use encryption, but the framework requires one),
# then migrate and seed 10,000 notes on first start.
CMD ["sh", "-c", "export APP_KEY=base64:$(head -c 32 /dev/urandom | base64); [ -f storage/app/bench.sqlite ] || { APP_ENV=local ./server migrate:fresh && APP_ENV=local ./server db:seed; } && exec ./server"]
