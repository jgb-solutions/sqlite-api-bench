use axum::body::Body;
use axum::http::{Request, StatusCode};
use tower::ServiceExt;

#[tokio::test]
async fn notes_endpoints_and_validation_work() {
    let app = notes_axum::app(notes_axum::database("sqlite::memory:").await.unwrap());
    assert_eq!(
        app.clone()
            .oneshot(Request::get("/api/notes").body(Body::empty()).unwrap())
            .await
            .unwrap()
            .status(),
        StatusCode::OK
    );
    let created = app
        .clone()
        .oneshot(
            Request::post("/api/notes")
                .header("content-type", "application/json")
                .body(Body::from(r#"{"title":"Test","body":"Created"}"#))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(created.status(), StatusCode::OK);
    assert_eq!(
        app.clone()
            .oneshot(Request::get("/api/notes/1").body(Body::empty()).unwrap())
            .await
            .unwrap()
            .status(),
        StatusCode::OK
    );
    assert_eq!(
        app.oneshot(
            Request::post("/api/notes")
                .header("content-type", "application/json")
                .body(Body::from(r#"{"title":"","body":""}"#))
                .unwrap()
        )
        .await
        .unwrap()
        .status(),
        StatusCode::UNPROCESSABLE_ENTITY
    );
}
