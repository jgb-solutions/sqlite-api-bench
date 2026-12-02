use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema().create("notes", |table| {
        table.id();
        table.string("title").length(120);
        table.text("body");
        table.timestamp("created_at").use_current();
    }).await
}
