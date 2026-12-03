# SQLite API benchmark

This benchmark compares the same small JSON API in fourteen stacks. The API lists the 20 newest notes, gets one note by id, and inserts a note. Each app uses SQLite with 10,000 seeded notes. oha sends load over a real network.

## The stacks

| Stack | Language | Framework / version | Database layer | Notes |
|---|---|---|---|---|
| Laravel for Rust 0.1 | Rust | Laravel for Rust 0.1 | sqlx SQLite | 16 connections, Tokio |
| Rocket 0.5 | Rust | Rocket 0.5 | sqlx SQLite | Pool in Rocket state, 16 connections |
| Axum 0.8 | Rust | Axum 0.8 | sqlx SQLite | 16 connections |
| Axum 0.8 + rusqlite | Rust | Axum 0.8 | rusqlite + r2d2 | 16 connections, cached prepared statements, blocking thread pool (Mac run only) |
| Beego 2.3 | Go | Beego 2.3.10 | Beego ORM + mattn/go-sqlite3 (cgo) | 16 connections |
| Laravel Go 0.1 (beta) | Go | Laravel Go 0.1.0 | Laravel Go models + modernc.org/sqlite (pure Go) | 16 connections; WAL and busy timeout are the framework defaults |
| Phoenix 1.8 | Elixir | Phoenix 1.8 + Bandit, Elixir 1.20, OTP 29 | Ecto + ecto_sqlite3 | 16 connections |
| Bun (plain) | TypeScript | Bun 1.4.5, no framework | bun:sqlite | Prepared statements, 1 process |
| Bun (plain, 4 processes) | TypeScript | Bun 1.4.5, no framework | bun:sqlite | 4 processes share the port with reusePort |
| Bun + Drizzle | TypeScript | Bun 1.4.5 | Drizzle 0.45 | Bun.serve, queries built per request (Mac run only) |
| Bun + Drizzle (prepared) | TypeScript | Bun 1.4.5 | Drizzle 0.45 | Bun.serve, queries prepared once with placeholders (Mac run only) |
| Bun + oRPC | TypeScript | Bun 1.4.5 + oRPC 2.0.0-beta.52 | Drizzle | Bun.serve, Zod input and output |
| Bun + TanStack Start | TypeScript | Bun 1.4.5 + TanStack Start 1.169.7 | Drizzle | Server routes, Zod input |
| Bun + TanStack Start + oRPC | TypeScript | Bun 1.4.5 + TanStack Start 1.169.7 + oRPC 2.0.0-beta.52 | Drizzle | oRPC mounted in TanStack Start, Zod input and output |

## Setup

The server is a 4-core Intel N100 mini PC running Docker. It runs one stack at a time with host networking. The load generator is oha 1.17 on a separate Mac mini on the same wired gigabit home network, with about 2 ms ping.

Each endpoint gets a 3 s warm-up, then a 10 s run at concurrency 16, 64, 128, 256 and 512. “Max” is the best run with p99 below 50 ms and only HTTP 200 responses. Memory is read from `docker stats`.

The mixed run sends reads by random note id at concurrency 115 while sending inserts at concurrency 13, at the same time. Each runs for 10 s after its warm-up.

## Results

Phoenix (marked *) was added later and measured in its own run, with Axum and plain Bun re-run next to it as reference points. Both came out within 5% of their numbers below, so the rows are comparable. The full run is in `results/n100-over-lan-phoenix.md`.

Laravel Go (marked †, beta released 2026-12-02) was measured the same way in its own run, with Axum, Beego and plain Bun re-run next to it. The reference stacks came out within 6% of their numbers below. The full run is in `results/n100-laravel-go.md`.

### List the 20 newest notes

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Laravel for Rust 0.1 | 9,556 | 2.5 | 16 |
| Rocket 0.5 | 10,380 | 6.8 | 64 |
| Axum 0.8 | 11,443 | 1.8 | 16 |
| Beego 2.3 | 11,657 | 7.5 | 64 |
| Phoenix 1.8 * | 7,086 | 15.7 | 64 |
| Laravel Go 0.1 (beta) † | 10,114 | 14.8 | 128 |
| Bun (plain) | 12,186 | 1.5 | 16 |
| Bun (plain, 4 processes) | 11,879 | 1.6 | 16 |
| Bun + oRPC | 8,801 | 14.4 | 64 |
| Bun + TanStack Start | 8,374 | 4.1 | 16 |
| Bun + TanStack Start + oRPC | 6,127 | 41.0 | 128 |

### One note by random id

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Laravel for Rust 0.1 | 9,627 | 2.0 | 16 |
| Rocket 0.5 | 10,635 | 1.7 | 16 |
| Axum 0.8 | 11,666 | 1.6 | 16 |
| Beego 2.3 | 11,492 | 7.8 | 64 |
| Phoenix 1.8 * | 9,815 | 37.0 | 256 |
| Laravel Go 0.1 (beta) † | 10,435 | 7.7 | 64 |
| Bun (plain) | 11,631 | 6.0 | 64 |
| Bun (plain, 4 processes) | 11,941 | 1.6 | 16 |
| Bun + oRPC | 11,038 | 20.6 | 128 |
| Bun + TanStack Start | 9,433 | 13.6 | 64 |
| Bun + TanStack Start + oRPC | 6,975 | 19.5 | 64 |

### Insert a note

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Laravel for Rust 0.1 | 8,558 | 39.3 | 64 |
| Rocket 0.5 | 9,983 | 15.5 | 64 |
| Axum 0.8 | 11,074 | 13.8 | 64 |
| Beego 2.3 | 11,033 | 22.2 | 64 |
| Phoenix 1.8 * | 10,230 | 24.0 | 128 |
| Laravel Go 0.1 (beta) † | 5,055 | 35.7 | 16 |
| Bun (plain) | 11,332 | 1.6 | 16 |
| Bun (plain, 4 processes) | 11,041 | 43.9 | 64 |
| Bun + oRPC | 8,259 | 23.5 | 64 |
| Bun + TanStack Start | 7,044 | 42.4 | 128 |
| Bun + TanStack Start + oRPC | 5,422 | 29.0 | 64 |

### Memory and mixed load

| Stack | Idle MiB | Peak MiB | Mixed: reads/s | Mixed: writes/s |
|---|---:|---:|---:|---:|
| Laravel for Rust 0.1 | 24 | 194 | 8,704 | 963 |
| Rocket 0.5 | 3 | 51 | 8,425 | 1,026 |
| Axum 0.8 | 6 | 66 | 9,955 | 1,079 |
| Beego 2.3 | 23 | 73 | 10,187 | 1,109 |
| Phoenix 1.8 * | 140 | 260 | 8,203 | 910 |
| Laravel Go 0.1 (beta) † | 10 | 112 | 8,394 | 1,020 |
| Bun (plain) | 44 | 133 | 10,201 | 1,162 |
| Bun (plain, 4 processes) | 15 | 102 | 10,244 | 1,164 |
| Bun + oRPC | 20 | 34 | 9,773 | 1,148 |
| Bun + TanStack Start | 24 | 41 | 7,375 | 860 |
| Bun + TanStack Start + oRPC | 23 | 36 | 5,787 | 700 |

## What the numbers say

- Simple reads cluster around 10–12k req/s. Plain Bun with four processes is no faster than one process. That points to the network path and server kernel as the limit. Over a real network, framework differences mostly disappear for simple reads.
- The stacks below that read ceiling are Laravel for Rust, Phoenix (on the list), Bun + oRPC, Bun + TanStack Start, and Bun + TanStack Start + oRPC. Their read rates are lower in the tables.
- SQLite allows one writer at a time. In the mixed run, Bun plain, Bun plain with four processes, Beego, Axum, Rocket and Bun + oRPC sustain about 1,000–1,164 writes/s. Laravel for Rust is just under 1,000; Phoenix (910) and both TanStack stacks are lower.
- Idle / peak memory in MiB: Laravel for Rust 24/194; Rocket 3/51; Axum 6/66; Beego 23/73; Bun plain 44/133; Bun plain with four processes 15/102; Bun + oRPC 20/34; Bun + TanStack Start 24/41; Bun + TanStack Start + oRPC 23/36.
- Phoenix handles inserts and single-note reads near the top group but lists notes more slowly, and reaches its best numbers at higher concurrency with a higher p99. It uses the most memory: the Erlang VM reserves about 140 MiB at idle.
- Rocket initially set SQLite pragmas on only one pooled connection. It was fixed so every connection uses WAL, `synchronous=NORMAL` and a 5 s busy timeout, matching the other stacks.
- Laravel Go reads at about the same rate as Beego and Axum (10–10.4k req/s), but inserts top out lower: 5,055 req/s within the 50 ms p99 limit and about 7,300 req/s at most, against about 11,000 for Beego. Each insert is a single `INSERT … RETURNING` with no transaction, so the likely cause is its pure-Go SQLite driver (modernc.org/sqlite), where Beego uses the C one through cgo. It is a first beta, so this may change.

## Same machine: Mac mini

Phoenix, Axum and plain Bun were also run on a Mac mini (Apple M4, 16 GB) with Docker given 10 CPUs and oha on the same machine. With no network in the way, the gaps between stacks show much more clearly. The full run is in `results/mac-local-phoenix.md`.

| Stack | List req/s | Get req/s | Insert req/s | Mixed reads/s | Mixed writes/s | Idle / peak MiB |
|---|---:|---:|---:|---:|---:|---:|
| Axum 0.8 | 23,094 | 50,861 | 16,796 | 44,727 | 3,331 | 4 / 57 |
| Phoenix 1.8 | 18,702 | 26,280 | 20,307 | 17,218 | 1,900 | 149 / 212 |
| Bun (plain) | 54,782 | 62,224 | 44,196 | 48,748 | 5,687 | 10 / 23 |

## Laravel Go on the Mac mini

The same Mac setup, with Laravel Go next to Beego (the other Go stack), Axum and plain Bun. The full run is in `results/mac-local-laravel-go.md`.

| Stack | List req/s | Get req/s | Insert req/s | Mixed reads/s | Mixed writes/s | Idle / peak MiB |
|---|---:|---:|---:|---:|---:|---:|
| Axum 0.8 | 22,448 | 53,308 | 17,427 | 40,431 | 3,393 | 3 / 50 |
| Beego 2.3 | 24,290 | 38,880 | 29,705 | 35,150 | 3,868 | 10 / 58 |
| Laravel Go 0.1 (beta) | 20,638 | 31,077 | 19,008 | 26,200 | 1,991 | 11 / 87 |
| Bun (plain) | 58,710 | 62,803 | 45,890 | 51,593 | 6,666 | 9 / 221 |

With the network out of the way, Laravel Go trails Beego on every endpoint: about 85% of its list rate, 80% of its single-note reads, 64% of its inserts, and about half of its writes under mixed load. The gap is widest on writes, which fits the pure-Go SQLite driver explanation above.

## SQLite drivers and Drizzle: Mac mini

Two questions, measured on the same Mac setup: is sqlx what holds the Rust stacks back, and does Drizzle cost much over raw `bun:sqlite`? Full run in `results/mac-local-drivers.md`.

| Stack | List req/s | Get req/s | Insert req/s | Mixed reads/s | Mixed writes/s | Idle / peak MiB |
|---|---:|---:|---:|---:|---:|---:|
| Axum 0.8 (sqlx) | 23,870 | 51,672 | 17,488 | 44,203 | 3,227 | 4 / 58 |
| Axum 0.8 + rusqlite | 55,154 | 61,823 | 40,987 | 37,018 | 3,865 | 5 / 61 |
| Bun (plain) | 53,376 | 60,542 | 45,230 | 44,475 | 6,747 | 10 / 21 |
| Bun + Drizzle | 33,429 | 44,236 | 23,000 | 25,118 | 3,440 | 18 / 44 |
| Bun + Drizzle (prepared) | 36,549 | 53,310 | 31,458 | 43,095 | 4,825 | 20 / 27 |

- Swapping sqlx for rusqlite more than doubles Axum on lists and inserts. sqlx runs each SQLite connection on its own thread and passes every query and result across it; rusqlite calls SQLite directly with cached prepared statements.
- Drizzle building each query per request costs about 25–50% against raw `bun:sqlite`. Preparing the queries once with placeholders wins most of it back on single reads, inserts and mixed load; lists stay about a third slower because Drizzle still maps each row.

## Run it yourself

For a local run, use `bun bench/run.ts`. Docker and oha must be installed.

For a remote run, sync the repo to `~/sqlite-api-bench` on the server, then run:

```sh
BENCH_HOST=<server-ip> BENCH_SSH=<user>@<server-ip> bun bench/run.ts
```

The remote command uses `sudo docker`. The server firewall must allow ports 9101–9110 from the load machine.

Useful environment variables:

- `BENCH_ONLY`: comma-separated stack names, such as `axum,beego`.
- `BENCH_CONCURRENCY`: comma-separated concurrency levels. Default: `16,64,128,256,512`.
- `BENCH_DURATION`: duration per run. Default: `10s`.
- `BENCH_LABEL`: result file label. Defaults to `local` locally or the target name remotely.

Results are written to `results/<label>.json` and `results/<label>.md`.

## Caveats

This is one small machine, one run per setting, SQLite, and a home network. The apps are small and written to be fair. They are not tuned to the limit. PRs are welcome.

## Licence

MIT
