defmodule PhoenixBench.Seeder do
  use GenServer
  alias PhoenixBench.{Note, Repo}
  alias Ecto.Adapters.SQL

  def start_link(_opts), do: GenServer.start_link(__MODULE__, :ok, name: __MODULE__)

  @impl true
  def init(:ok) do
    {:ok, _} = SQL.query(Repo, "CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL DEFAULT (unixepoch()))", [])
    if Repo.aggregate(Note, :count, :id) == 0 do
      for start <- 1..10_000//500 do
        rows = for n <- start..(start + 499), do: %{title: "Seed note #{n}", body: "Deterministic benchmark note #{n}."}
        Repo.insert_all(Note, rows)
      end
    end
    {:ok, :ready}
  end
end
