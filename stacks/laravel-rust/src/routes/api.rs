use crate::http::handlers::notes;
use laravel::prelude::*;
use serde_json::json;

pub fn routes(route: &mut Router) {
    route.get("/version", async || Json(json!({ "laravel": laravel::VERSION })));
    route.get("/notes", notes::api_index);
    route.get("/notes/{id}", notes::api_show);
    route.post("/notes", notes::api_store);
}
