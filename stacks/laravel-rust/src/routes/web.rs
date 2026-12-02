use laravel::prelude::*;

use crate::http::handlers::{notes, welcome};

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);
    route.get("/notes", notes::index);
    route.post("/notes", notes::store);
    route.get("/notes/{id}", notes::show);

    route.fallback(async || laravel::abort(404));
}
