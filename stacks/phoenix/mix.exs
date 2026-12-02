defmodule PhoenixBench.MixProject do
  use Mix.Project

  def project do
    [app: :phoenix_bench, version: "0.1.0", elixir: "~> 1.18", start_permanent: Mix.env() == :prod,
     deps: deps(), releases: [phoenix_bench: [applications: [runtime_tools: :permanent]]]]
  end

  def application do
    [mod: {PhoenixBench.Application, []}, extra_applications: [:logger, :runtime_tools]]
  end

  defp deps do
    [
      {:phoenix, "~> 1.8.17"},
      {:bandit, "~> 1.15"},
      {:ecto_sql, "~> 3.15"},
      {:ecto_sqlite3, "~> 0.27"},
      {:jason, "~> 1.4"}
    ]
  end
end
