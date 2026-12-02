import Config

config :phoenix_bench,
  ecto_repos: [PhoenixBench.Repo],
  generators: [context_app: false]

config :phoenix_bench, PhoenixBench.Repo,
  database: "bench.sqlite",
  pool_size: 16,
  journal_mode: :wal,
  synchronous: :normal,
  busy_timeout: 5_000

config :phoenix_bench, PhoenixBenchWeb.Endpoint,
  adapter: Bandit.PhoenixAdapter,
  render_errors: [formats: [json: PhoenixBenchWeb.ErrorJSON], layout: false],
  pubsub_server: PhoenixBench.PubSub,
  check_origin: false

config :phoenix, :json_library, Jason

import_config "#{config_env()}.exs"
