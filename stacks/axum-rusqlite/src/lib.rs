use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::routing::get;
use axum::{Json, Router};
use r2d2::Pool;
use r2d2_sqlite::SqliteConnectionManager;
use rusqlite::{Connection, OptionalExtension, params};
use serde::{Deserialize, Serialize};
use std::path::Path as FsPath;

pub const POOL_SIZE: u32 = 16;
pub type DbPool = Pool<SqliteConnectionManager>;

#[derive(Clone)]
pub struct AppState(DbPool);

#[derive(Debug, Deserialize)]
pub struct NewNote {
    title: String,
    body: String,
}

#[derive(Debug, Serialize)]
pub struct Note {
    id: i64,
    title: String,
    body: String,
    created_at: i64,
}

pub fn database(
    path: impl AsRef<FsPath>,
) -> Result<DbPool, Box<dyn std::error::Error + Send + Sync>> {
    let manager = SqliteConnectionManager::file(path).with_init(|conn| {
        conn.execute_batch(
            "PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 5000;",
        )
    });
    let pool = Pool::builder().max_size(POOL_SIZE).build(manager)?;
    let conn = pool.get()?;
    conn.execute_batch("CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL DEFAULT (unixepoch()));")?;
    let count: i64 = conn.query_row("SELECT count(*) FROM notes", [], |row| row.get(0))?;
    if count == 0 {
        let tx = conn.unchecked_transaction()?;
        {
            let mut stmt = tx.prepare(
                "INSERT INTO notes (title, body, created_at) VALUES (?1, ?2, unixepoch())",
            )?;
            for n in 1..=10_000 {
                stmt.execute(params![
                    format!("Seed note {n}"),
                    format!("Deterministic benchmark note {n}.")
                ])?;
            }
        }
        tx.commit()?;
    }
    Ok(pool)
}

pub fn app(pool: DbPool) -> Router {
    Router::new()
        .route("/api/notes", get(list).post(create))
        .route("/api/notes/{id}", get(show))
        .with_state(AppState(pool))
}

fn list_query(conn: &Connection) -> rusqlite::Result<Vec<Note>> {
    let mut stmt = conn.prepare_cached(
        "SELECT id, title, body, created_at FROM notes ORDER BY id DESC LIMIT 20",
    )?;
    stmt.query_map([], |row| {
        Ok(Note {
            id: row.get(0)?,
            title: row.get(1)?,
            body: row.get(2)?,
            created_at: row.get(3)?,
        })
    })?
    .collect()
}

fn show_query(conn: &Connection, id: i64) -> rusqlite::Result<Option<Note>> {
    let mut stmt =
        conn.prepare_cached("SELECT id, title, body, created_at FROM notes WHERE id = ?1")?;
    stmt.query_row([id], |row| {
        Ok(Note {
            id: row.get(0)?,
            title: row.get(1)?,
            body: row.get(2)?,
            created_at: row.get(3)?,
        })
    })
    .optional()
}

async fn list(State(AppState(pool)): State<AppState>) -> Result<Json<Vec<Note>>, StatusCode> {
    tokio::task::spawn_blocking(move || {
        pool.get()
            .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)
            .and_then(|conn| list_query(&conn).map_err(|_| StatusCode::INTERNAL_SERVER_ERROR))
    })
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
    .map(Json)
}

async fn show(
    State(AppState(pool)): State<AppState>,
    Path(id): Path<i64>,
) -> Result<Json<Note>, StatusCode> {
    tokio::task::spawn_blocking(move || {
        let conn = pool.get().map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
        show_query(&conn, id).map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)
    })
    .await
    .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)??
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
    tokio::task::spawn_blocking(move || {
        let conn = pool.get().map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
        conn.prepare_cached("INSERT INTO notes (title, body, created_at) VALUES (?1, ?2, unixepoch()) RETURNING id, title, body, created_at")
            .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?
            .query_row(params![input.title, input.body], |row| Ok(Note { id: row.get(0)?, title: row.get(1)?, body: row.get(2)?, created_at: row.get(3)? }))
            .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)
    }).await.map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?.map(Json)
}
