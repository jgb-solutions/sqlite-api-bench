# Results: Intel N100 server, load over a gigabit LAN

Server: 4 CPUs (Intel N100 mini PC, Docker, host networking), load from oha on another machine; 10s per run after a 3 s warm-up; concurrency 16, 64, 128, 256, 512. "Max" is the best run with p99 under 50 ms and only 200s.

## List the 20 newest notes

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

## One note by random id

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

## Insert a note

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

## Memory and mixed load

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
