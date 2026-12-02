use laravel::db::seeder;
use laravel::db::{self, values};

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    // User::factory().count(10).create().await?;

    if db::table("notes").count().await? == 0 {
        for start in (1..=10_000).step_by(500) {
            let batch = (start..(start + 500).min(10_001))
                .map(|n| {
                    values! { title: format!("Seed note {n}"), body: format!("Deterministic benchmark note {n}.") }
                })
                .collect::<Vec<_>>();
            db::table("notes").insert(batch).await?;
        }
    }

    Ok(())
}
