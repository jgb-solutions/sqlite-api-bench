#[rocket::main]
async fn main() -> Result<(), rocket::Error> {
    notes_rocket::app().launch().await?;
    Ok(())
}
