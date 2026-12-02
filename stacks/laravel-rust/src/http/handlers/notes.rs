use laravel::db::{self, col};
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;
use serde::Serialize;

use crate::models::Note;

#[derive(db::FromRow, Serialize)]
pub struct NoteRow {
    pub id: i64,
    pub title: String,
    pub body: String,
    pub created_at: laravel::time::Timestamp,
}

#[laravel::input(fills = Note)]
#[validate(anyone)]
pub struct NewNote {
    #[validate(required, max_length(120))]
    pub title: String,
    #[validate(required, max_length(2000))]
    pub body: String,
}

pub async fn index() -> laravel::Result<Page> {
    let notes: Vec<NoteRow> = db::table("notes").order_by(col("id").desc()).limit(20).get().await?;
    Ok(inertia::render("Notes/Index", props! { notes }))
}

pub async fn store(Valid(input): Valid<NewNote>) -> laravel::Result<Redirect> {
    create!(Note { ..input }).await?;
    Ok(Redirect::to("/notes"))
}

pub async fn show(Params(id): Params<i64>) -> laravel::Result<Page> {
    let note: NoteRow = db::table("notes").find(id).await?.or_abort(404)?;
    Ok(inertia::render("Notes/Show", props! { note }))
}

// Bench-only JSON route, kept in the web app for equivalent route coverage.
pub async fn api_index() -> laravel::Result<Json<Vec<NoteRow>>> {
    let notes: Vec<NoteRow> = db::table("notes").order_by(col("id").desc()).limit(20).get().await?;
    Ok(Json(notes))
}

pub async fn api_show(Params(id): Params<i64>) -> laravel::Result<Json<NoteRow>> {
    let note: NoteRow = db::table("notes").find(id).await?.or_abort(404)?;
    Ok(Json(note))
}

pub async fn api_store(Valid(input): Valid<NewNote>) -> laravel::Result<Json<NoteRow>> {
    let note = create!(Note { ..input }).await?;
    Ok(Json(NoteRow {
        id: note.id,
        title: note.title,
        body: note.body,
        created_at: note.created_at,
    }))
}
