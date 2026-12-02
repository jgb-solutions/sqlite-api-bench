use laravel::model::{Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

#[model]
pub struct Note {
    pub id: i64,
    pub title: String,
    pub body: String,
    #[default]
    pub created_at: Timestamp,
}

#[factory(Note)]
pub struct NoteFactory;

impl NoteFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Note> {
        create!(Note {
            title: fake.sentence(),
            body: fake.paragraph()
        })
    }
}
