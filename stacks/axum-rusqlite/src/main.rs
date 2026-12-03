use std::env;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    let path = env::var("DATABASE_PATH").unwrap_or_else(|_| "bench.sqlite".into());
    let pool = notes_axum_rusqlite::database(path)?;
    let listener =
        tokio::net::TcpListener::bind(env::var("BIND").unwrap_or_else(|_| "0.0.0.0:9109".into()))
            .await?;
    axum::serve(listener, notes_axum_rusqlite::app(pool)).await?;
    Ok(())
}
