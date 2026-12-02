use rocket::fairing::AdHoc;
use rocket::http::Status;
use rocket::serde::{Deserialize, Serialize, json::Json};
use rocket::{Build, Rocket, get, post, routes};
use rocket::State;
use sqlx::sqlite::{SqliteConnectOptions, SqliteJournalMode, SqlitePool, SqlitePoolOptions, SqliteSynchronous};
use std::str::FromStr;
use sqlx::FromRow;

#[derive(Debug, Deserialize)]
#[serde(crate = "rocket::serde")]
pub struct NewNote {
    title: String,
    body: String,
}

#[derive(Debug, Serialize, FromRow)]
#[serde(crate = "rocket::serde")]
pub struct Note {
    id: i64,
    title: String,
    body: String,
    created_at: i64,
}

fn validate(note: &NewNote) -> Result<(), Status> {
    if note.title.trim().is_empty()
        || note.body.trim().is_empty()
        || note.title.len() > 120
        || note.body.len() > 2000
    {
        return Err(Status::UnprocessableEntity);
    }
    Ok(())
}

#[get("/api/notes")]
async fn list(db: &State<SqlitePool>) -> Result<Json<Vec<Note>>, Status> {
    sqlx::query_as("SELECT id, title, body, created_at FROM notes ORDER BY id DESC LIMIT 20")
        .fetch_all(db.inner())
        .await
        .map(Json)
        .map_err(|_| Status::InternalServerError)
}

#[get("/api/notes/<id>")]
async fn show(db: &State<SqlitePool>, id: i64) -> Result<Json<Note>, Status> {
    sqlx::query_as("SELECT id, title, body, created_at FROM notes WHERE id = ?")
        .bind(id)
        .fetch_optional(db.inner())
        .await
        .map_err(|_| Status::InternalServerError)?
        .map(Json)
        .ok_or(Status::NotFound)
}

#[post("/api/notes", format = "json", data = "<input>")]
async fn create(db: &State<SqlitePool>, input: Json<NewNote>) -> Result<Json<Note>, Status> {
    validate(&input)?;
    let result =
        sqlx::query("INSERT INTO notes (title, body, created_at) VALUES (?, ?, unixepoch())")
            .bind(&input.title)
            .bind(&input.body)
            .execute(db.inner())
            .await
            .map_err(|_| Status::InternalServerError)?;
    let note = sqlx::query_as("SELECT id, title, body, created_at FROM notes WHERE id = ?")
        .bind(result.last_insert_rowid())
        .fetch_one(db.inner())
        .await
        .map_err(|_| Status::InternalServerError)?;
    Ok(Json(note))
}

async fn prepare_database(rocket: Rocket<Build>) -> Rocket<Build> {
    // Every pooled connection gets the same settings (WAL, NORMAL sync, 5 s busy timeout), as in the Axum app.
    let url: String = rocket.figment().extract_inner("databases.notes.url").expect("databases.notes.url");
    let options = SqliteConnectOptions::from_str(&url).expect("database url")
        .create_if_missing(true)
        .journal_mode(SqliteJournalMode::Wal)
        .synchronous(SqliteSynchronous::Normal)
        .busy_timeout(std::time::Duration::from_secs(5));
    let pool = SqlitePoolOptions::new().max_connections(16).connect_with(options).await.expect("notes database pool");
    let db = &pool;
    sqlx::query("CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL DEFAULT (unixepoch()))")
        .execute(db).await.expect("notes table");
    let count: i64 = sqlx::query_scalar("SELECT count(*) FROM notes")
        .fetch_one(db)
        .await
        .expect("notes count");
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
            insert.execute(db).await.expect("seed notes");
        }
    }
    rocket.manage(pool)
}

pub fn app() -> Rocket<Build> {
    rocket::build()
        .attach(AdHoc::on_ignite("prepare notes database", prepare_database))
        .mount("/", routes![list, show, create])
}
