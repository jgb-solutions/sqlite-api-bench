defmodule PhoenixBenchWeb.Endpoint do
  use Phoenix.Endpoint, otp_app: :phoenix_bench

  plug Plug.Parsers, parsers: [:json], pass: ["application/json"], json_decoder: Jason
  plug PhoenixBenchWeb.Router
end
