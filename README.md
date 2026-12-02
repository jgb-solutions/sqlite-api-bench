# SQLite API benchmark

This benchmark compares the same small JSON API in nine stacks. The API lists the 20 newest notes, gets one note by id, and inserts a note. Each app uses SQLite with 10,000 seeded notes. oha sends load over a real network.

## The stacks

| Stack | Language | Framework / version | Database layer | Notes |
|---|---|---|---|---|
| Laravel for Rust 0.1 | Rust | Laravel for Rust 0.1 | sqlx SQLite | 16 connections, Tokio |
| Rocket 0.5 | Rust | Rocket 0.5 | sqlx SQLite | Pool in Rocket state, 16 connections |
| Axum 0.8 | Rust | Axum 0.8 | sqlx SQLite | 16 connections |
| Beego 2.3 | Go | Beego 2.3.10 | Beego ORM + mattn/go-sqlite3 (cgo) | 16 connections |
| Bun (plain) | TypeScript | Bun 1.4.5, no framework | bun:sqlite | Prepared statements, 1 process |
| Bun (plain, 4 processes) | TypeScript | Bun 1.4.5, no framework | bun:sqlite | 4 processes share the port with reusePort |
| Bun + oRPC | TypeScript | Bun 1.4.5 + oRPC 2.0.0-beta.52 | Drizzle | Bun.serve, Zod input and output |
| Bun + TanStack Start | TypeScript | Bun 1.4.5 + TanStack Start 1.169.7 | Drizzle | Server routes, Zod input |
| Bun + TanStack Start + oRPC | TypeScript | Bun 1.4.5 + TanStack Start 1.169.7 + oRPC 2.0.0-beta.52 | Drizzle | oRPC mounted in TanStack Start, Zod input and output |

## Setup

The server is a 4-core Intel N100 mini PC running Docker. It runs one stack at a time with host networking. The load generator is oha 1.17 on a separate Mac mini on the same wired gigabit home network, with about 2 ms ping.

Each endpoint gets a 3 s warm-up, then a 10 s run at concurrency 16, 64, 128, 256 and 512. “Max” is the best run with p99 below 50 ms and only HTTP 200 responses. Memory is read from `docker stats`.

The mixed run sends reads by random note id at concurrency 115 while sending inserts at concurrency 13, at the same time. Each runs for 10 s after its warm-up.

## Results

### List the 20 newest notes

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Laravel for Rust 0.1 | 9,556 | 2.5 | 16 |
| Rocket 0.5 | 10,380 | 6.8 | 64 |
| Axum 0.8 | 11,443 | 1.8 | 16 |
| Beego 2.3 | 11,657 | 7.5 | 64 |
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
| Bun (plain) | 44 | 133 | 10,201 | 1,162 |
| Bun (plain, 4 processes) | 15 | 102 | 10,244 | 1,164 |
| Bun + oRPC | 20 | 34 | 9,773 | 1,148 |
| Bun + TanStack Start | 24 | 41 | 7,375 | 860 |
| Bun + TanStack Start + oRPC | 23 | 36 | 5,787 | 700 |

## What the numbers say

- Simple reads cluster around 10–12k req/s. Plain Bun with four processes is no faster than one process. That points to the network path and server kernel as the limit. Over a real network, framework differences mostly disappear for simple reads.
- The stacks below that read ceiling are Laravel for Rust, Bun + oRPC, Bun + TanStack Start, and Bun + TanStack Start + oRPC. Their read rates are lower in the tables.
- SQLite allows one writer at a time. In the mixed run, Bun plain, Bun plain with four processes, Beego, Axum, Rocket and Bun + oRPC sustain about 1,000–1,164 writes/s. Laravel for Rust is just under 1,000; both TanStack stacks are lower.
- Idle / peak memory in MiB: Laravel for Rust 24/194; Rocket 3/51; Axum 6/66; Beego 23/73; Bun plain 44/133; Bun plain with four processes 15/102; Bun + oRPC 20/34; Bun + TanStack Start 24/41; Bun + TanStack Start + oRPC 23/36.
- Rocket initially set SQLite pragmas on only one pooled connection. It was fixed so every connection uses WAL, `synchronous=NORMAL` and a 5 s busy timeout, matching the other stacks.

## Run it yourself

For a local run, use `bun bench/run.ts`. Docker and oha must be installed.

For a remote run, sync the repo to `~/sqlite-api-bench` on the server, then run:

```sh
BENCH_HOST=<server-ip> BENCH_SSH=<user>@<server-ip> bun bench/run.ts
```

The remote command uses `sudo docker`. The server firewall must allow ports 9101–9107 from the load machine.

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
