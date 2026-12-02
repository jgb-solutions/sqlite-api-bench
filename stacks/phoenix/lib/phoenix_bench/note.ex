defmodule PhoenixBench.Note do
  use Ecto.Schema

  @primary_key {:id, :id, autogenerate: true}
  @derive {Jason.Encoder, only: [:id, :title, :body, :created_at]}
  schema "notes" do
    field :title, :string
    field :body, :string
    field :created_at, :integer
  end
end
