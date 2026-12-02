use laravel::testing::prelude::*;

#[laravel::test]
async fn notes_can_be_listed_created_and_validated(app: Application) -> laravel::Result<()> {
    app.get("/notes")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Notes/Index")
        .has("notes");

    app.post("/notes")
        .form([("title", "First note"), ("body", "Hello")])
        .await
        .assert_redirect();
    app.assert_database_has("notes", json!({ "title": "First note", "body": "Hello" }))
        .await;

    app.post("/notes")
        .form([("title", ""), ("body", "")])
        .await
        .assert_invalid(&["title", "body"]);
    Ok(())
}
