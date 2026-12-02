FROM hexpm/elixir:1.20.5-erlang-29.1.3-debian-bookworm-20261123 AS build
ENV MIX_ENV=prod
WORKDIR /app
RUN mix local.hex --force && mix local.rebar --force
COPY mix.exs ./
RUN mix deps.get --only prod
COPY config ./config
COPY lib ./lib
RUN mix compile && mix release

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 openssl libncurses6 locales ca-certificates && rm -rf /var/lib/apt/lists/*
ENV LANG=C.UTF-8
WORKDIR /app
COPY --from=build /app/_build/prod/rel/phoenix_bench ./
CMD ["/app/bin/phoenix_bench", "start"]
