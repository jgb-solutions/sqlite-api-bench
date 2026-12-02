use laravel::config::database::{ConnectionConfig, Database};
use laravel::config::{self, Env};

#[config::section]
fn database(env: &Env) -> Database {
    let mut database = Database::from_env(env);

    // Keep every SQLite connection used by the API benchmark on the same durable WAL settings.
    // `initialize` runs for replacement pool connections too, unlike a one-off migration PRAGMA.
    if database.default == "sqlite"
        && let Some(connection) = database.connections.get("sqlite").cloned()
    {
        database.add_connection(
            "sqlite",
            connection
                .initialize("PRAGMA journal_mode = WAL")
                .initialize("PRAGMA synchronous = NORMAL")
                .initialize("PRAGMA busy_timeout = 5000"),
        );
    }

    database
        .add_connection(
            "postgres",
            ConnectionConfig::new("postgres://postgres@127.0.0.1/laravel"),
        )
        .apply_env(env);

    database
}
