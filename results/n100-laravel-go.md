# Results: Intel N100 server, load over a gigabit LAN (Laravel Go run, with Axum, Beego and Bun as reference)

Server: Intel N100, 4 cores, Docker; load from oha on another machine on the same LAN; 10s per run after a 3 s warm-up; concurrency 16, 64, 128, 256, 512. "Max" is the best run with p99 under 50 ms and only 200s.

## List the 20 newest notes

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Axum 0.8 | 10,881 | 1.8 | 16 |
| Beego 2.3 | 10,990 | 13.8 | 128 |
| Laravel Go 0.1 (beta) | 10,114 | 14.8 | 128 |
| Bun (plain) | 11,955 | 1.5 | 16 |

## One note by random id

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Axum 0.8 | 11,103 | 1.7 | 16 |
| Beego 2.3 | 11,457 | 7.7 | 64 |
| Laravel Go 0.1 (beta) | 10,435 | 7.7 | 64 |
| Bun (plain) | 11,697 | 5.9 | 64 |

## Insert a note

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Axum 0.8 | 10,978 | 22.9 | 64 |
| Beego 2.3 | 11,029 | 23.1 | 64 |
| Laravel Go 0.1 (beta) | 5,055 | 35.7 | 16 |
| Bun (plain) | 11,368 | 1.6 | 16 |

## Memory and mixed load

| Stack | Idle MiB | Peak MiB | Mixed: reads/s | Mixed: writes/s |
|---|---:|---:|---:|---:|
| Axum 0.8 | 3 | 62 | 10,268 | 1,126 |
| Beego 2.3 | 8 | 69 | 10,168 | 1,129 |
| Laravel Go 0.1 (beta) | 10 | 112 | 8,394 | 1,020 |
| Bun (plain) | 7 | 82 | 10,205 | 1,157 |
