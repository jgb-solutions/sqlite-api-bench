defmodule PhoenixBenchWeb.ErrorJSON do
  def render(_template, _assigns), do: %{errors: %{detail: "Request failed"}}
end
