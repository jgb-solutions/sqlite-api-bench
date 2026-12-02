use std::env;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let path =
        env::var("DATABASE_URL").unwrap_or_else(|_| "sqlite://data/bench.sqlite?mode=rwc".into());
    let pool = notes_axum::database(&path).await?;
    let listener = tokio::net::TcpListener::bind(env::var("BIND").unwrap_or_else(|_| "127.0.0.1:8003".into())).await?;
    axum::serve(listener, notes_axum::app(pool)).await?;
    Ok(())
}
