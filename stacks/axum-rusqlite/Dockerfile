FROM rust:1.100-bookworm AS build
WORKDIR /src
COPY . .
RUN cargo build --release && cp target/release/notes-axum-rusqlite /server

FROM debian:bookworm-slim
WORKDIR /app
COPY --from=build /server /app/server
CMD ["/app/server"]
