defmodule PhoenixBenchWeb.NoteController do
  use Phoenix.Controller, formats: [:json]
  import Ecto.Query
  alias PhoenixBench.{Note, Repo}

  def index(conn, _params) do
    notes = Repo.all(from n in Note, order_by: [desc: n.id], limit: 20, select: %{id: n.id, title: n.title, body: n.body, created_at: n.created_at})
    json(conn, notes)
  end

  def show(conn, %{"id" => id}) do
    case Integer.parse(id) do
      {integer, ""} ->
        case Repo.one(from n in Note, where: n.id == ^integer, select: %{id: n.id, title: n.title, body: n.body, created_at: n.created_at}) do
          nil -> send_resp(conn, :not_found, "")
          note -> json(conn, note)
        end
      _ -> send_resp(conn, :not_found, "")
    end
  end

  def create(conn, %{"title" => title, "body" => body}) when is_binary(title) and is_binary(body) do
    if String.trim(title) == "" or String.trim(body) == "" or String.length(title) > 120 or String.length(body) > 2000 do
      send_resp(conn, :unprocessable_entity, "")
    else
      {:ok, %{rows: [[id, title, body, created_at]]}} =
        Ecto.Adapters.SQL.query(Repo, "INSERT INTO notes (title, body, created_at) VALUES (?, ?, unixepoch()) RETURNING id, title, body, created_at", [title, body])
      json(conn, %{id: id, title: title, body: body, created_at: created_at})
    end
  end

  def create(conn, _), do: send_resp(conn, :unprocessable_entity, "")
end
