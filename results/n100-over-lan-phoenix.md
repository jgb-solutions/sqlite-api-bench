# Results: Intel N100 server, load over a gigabit LAN (Phoenix run, with Axum and Bun as reference)

Server: Intel N100, 4 cores, Docker; load from oha on another machine on the same LAN; 10s per run after a 3 s warm-up; concurrency 16, 64, 128, 256, 512. "Max" is the best run with p99 under 50 ms and only 200s.

## List the 20 newest notes

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Axum 0.8 | 10,926 | 2.3 | 16 |
| Phoenix 1.8 | 7,086 | 15.7 | 64 |
| Bun (plain) | 11,908 | 1.5 | 16 |

## One note by random id

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Axum 0.8 | 10,995 | 1.7 | 16 |
| Phoenix 1.8 | 9,815 | 37.0 | 256 |
| Bun (plain) | 11,934 | 1.6 | 16 |

## Insert a note

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Axum 0.8 | 10,877 | 13.9 | 64 |
| Phoenix 1.8 | 10,230 | 24.0 | 128 |
| Bun (plain) | 11,203 | 1.8 | 16 |

## Memory and mixed load

| Stack | Idle MiB | Peak MiB | Mixed: reads/s | Mixed: writes/s |
|---|---:|---:|---:|---:|
| Axum 0.8 | 2 | 67 | 10,394 | 1,134 |
| Phoenix 1.8 | 140 | 260 | 8,203 | 910 |
| Bun (plain) | 7 | 91 | 10,184 | 1,141 |
