use rocket::http::{ContentType, Status};
use rocket::local::asynchronous::Client;
use serde_json::json;

#[rocket::async_test]
async fn notes_endpoints_and_validation_work() {
    let client = Client::tracked(notes_rocket::app())
        .await
        .expect("rocket client");
    assert_eq!(
        client.get("/api/notes").dispatch().await.status(),
        Status::Ok
    );
    let created = client
        .post("/api/notes")
        .header(ContentType::JSON)
        .body(json!({ "title": "Test", "body": "Created" }).to_string())
        .dispatch()
        .await;
    assert_eq!(created.status(), Status::Ok);
    let id = created.into_json::<serde_json::Value>().await.unwrap()["id"]
        .as_i64()
        .unwrap();
    assert_eq!(
        client
            .get(format!("/api/notes/{id}"))
            .dispatch()
            .await
            .status(),
        Status::Ok
    );
    assert_eq!(
        client
            .post("/api/notes")
            .header(ContentType::JSON)
            .body(r#"{"title":"","body":""}"#)
            .dispatch()
            .await
            .status(),
        Status::UnprocessableEntity
    );
}
