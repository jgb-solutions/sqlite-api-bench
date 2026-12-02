use laravel::testing::prelude::*;

#[laravel::test]
async fn the_api_reports_laravels_version(app: Application) {
    app.get("/api/version")
        .await
        .assert_ok()
        .assert_json(json!({ "laravel": laravel::VERSION }));
}

#[laravel::test]
async fn notes_api_lists_shows_creates_and_validates(app: Application) -> laravel::Result<()> {
    let created = app
        .post("/api/notes")
        .json(json!({ "title": "API note", "body": "Created by the API." }))
        .await;
    created.assert_ok();

    let id = created.json()["id"].as_i64().unwrap();
    app.get("/api/notes").await.assert_ok();
    app.get(format!("/api/notes/{id}"))
        .await
        .assert_ok()
        .assert_json_path("title", "API note");
    app.post("/api/notes")
        .json(json!({ "title": "", "body": "" }))
        .await
        .assert_status(422)
        .assert_invalid(&["title", "body"]);

    Ok(())
}
