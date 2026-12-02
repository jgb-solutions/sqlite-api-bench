defmodule PhoenixBenchWeb.Router do
  use Phoenix.Router

  pipeline :api do
    plug :accepts, ["json"]
  end

  scope "/api", PhoenixBenchWeb do
    pipe_through :api
    get "/notes", NoteController, :index
    get "/notes/:id", NoteController, :show
    post "/notes", NoteController, :create
  end
end
