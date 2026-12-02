use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::routing::get;
use axum::{Json, Router};
use serde::{Deserialize, Serialize};
use sqlx::sqlite::{SqliteConnectOptions, SqliteJournalMode, SqlitePoolOptions, SqliteSynchronous};
use sqlx::{FromRow, SqlitePool};
use std::str::FromStr;

pub const POOL_SIZE: u32 = 16;

#[derive(Clone)]
pub struct AppState(pub SqlitePool);

#[derive(Debug, Deserialize)]
pub struct NewNote {
    title: String,
    body: String,
}

#[derive(Debug, Serialize, FromRow)]
pub struct Note {
    id: i64,
    title: String,
    body: String,
    created_at: i64,
}

pub async fn database(url: &str) -> Result<SqlitePool, sqlx::Error> {
    let options = SqliteConnectOptions::from_str(url)?
        .create_if_missing(true)
        .journal_mode(SqliteJournalMode::Wal)
        .synchronous(SqliteSynchronous::Normal)
        .busy_timeout(std::time::Duration::from_secs(5));
    let pool = SqlitePoolOptions::new()
        .max_connections(POOL_SIZE)
        .connect_with(options)
        .await?;
    sqlx::query("CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL DEFAULT (unixepoch()))")
        .execute(&pool).await?;
    let count: i64 = sqlx::query_scalar("SELECT count(*) FROM notes")
        .fetch_one(&pool)
        .await?;
    if count == 0 {
        for start in (1..=10_000).step_by(500) {
            let mut query = String::from("INSERT INTO notes (title, body, created_at) VALUES ");
            for offset in 0..500 {
                if offset > 0 {
                    query.push(',');
                }
                query.push_str("(?, ?, unixepoch())");
            }
            let mut insert = sqlx::query(&query);
            for n in start..start + 500 {
                insert = insert
                    .bind(format!("Seed note {n}"))
                    .bind(format!("Deterministic benchmark note {n}."));
            }
            insert.execute(&pool).await?;
        }
    }
    Ok(pool)
}

pub fn app(pool: SqlitePool) -> Router {
    Router::new()
        .route("/api/notes", get(list).post(create))
        .route("/api/notes/{id}", get(show))
        .with_state(AppState(pool))
}

async fn list(State(AppState(pool)): State<AppState>) -> Result<Json<Vec<Note>>, StatusCode> {
    sqlx::query_as("SELECT id, title, body, created_at FROM notes ORDER BY id DESC LIMIT 20")
        .fetch_all(&pool)
        .await
        .map(Json)
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)
}

async fn show(
    State(AppState(pool)): State<AppState>,
    Path(id): Path<i64>,
) -> Result<Json<Note>, StatusCode> {
    sqlx::query_as("SELECT id, title, body, created_at FROM notes WHERE id = ?")
        .bind(id)
        .fetch_optional(&pool)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
        .map(Json)
        .ok_or(StatusCode::NOT_FOUND)
}

async fn create(
    State(AppState(pool)): State<AppState>,
    Json(input): Json<NewNote>,
) -> Result<Json<Note>, StatusCode> {
    if input.title.trim().is_empty()
        || input.body.trim().is_empty()
        || input.title.len() > 120
        || input.body.len() > 2000
    {
        return Err(StatusCode::UNPROCESSABLE_ENTITY);
    }
    let result =
        sqlx::query("INSERT INTO notes (title, body, created_at) VALUES (?, ?, unixepoch())")
            .bind(input.title)
            .bind(input.body)
            .execute(&pool)
            .await
            .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let note = sqlx::query_as("SELECT id, title, body, created_at FROM notes WHERE id = ?")
        .bind(result.last_insert_rowid())
        .fetch_one(&pool)
        .await
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    Ok(Json(note))
}
