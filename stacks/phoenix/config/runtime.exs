import Config

if config_env() == :prod do
  port = String.to_integer(System.get_env("PORT") || "9108")
  config :phoenix_bench, PhoenixBench.Repo,
    database: System.get_env("DATABASE_PATH") || "bench.sqlite"

  config :phoenix_bench, PhoenixBenchWeb.Endpoint,
    http: [ip: {0, 0, 0, 0}, port: port],
    server: true,
    secret_key_base: System.get_env("SECRET_KEY_BASE") || String.duplicate("phoenix-benchmark-dummy-secret-key-base-", 2),
    check_origin: false
end
