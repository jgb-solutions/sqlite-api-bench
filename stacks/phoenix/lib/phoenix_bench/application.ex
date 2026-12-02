defmodule PhoenixBench.Application do
  use Application

  @impl true
  def start(_type, _args) do
    children = [
      PhoenixBench.Repo,
      PhoenixBench.Seeder,
      {Phoenix.PubSub, name: PhoenixBench.PubSub},
      PhoenixBenchWeb.Endpoint
    ]

    Supervisor.start_link(children, strategy: :one_for_one, name: PhoenixBench.Supervisor)
  end

  @impl true
  def config_change(changed, _new, removed), do: PhoenixBenchWeb.Endpoint.config_change(changed, removed)
end
