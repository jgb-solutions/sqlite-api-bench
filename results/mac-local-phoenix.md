# Results: Mac mini (Apple M4), server and load on the same machine

Server: Docker with 10 CPUs on a Mac mini (Apple M4, 16 GB); load from oha on the same machine; 10s per run after a 3 s warm-up; concurrency 16, 64, 128, 256, 512. "Max" is the best run with p99 under 50 ms and only 200s.

## List the 20 newest notes

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Axum 0.8 | 23,094 | 1.4 | 16 |
| Phoenix 1.8 | 18,702 | 3.8 | 16 |
| Bun (plain) | 54,782 | 2.5 | 128 |

## One note by random id

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Axum 0.8 | 50,861 | 1.8 | 64 |
| Phoenix 1.8 | 26,280 | 1.9 | 16 |
| Bun (plain) | 62,224 | 2.1 | 128 |

## Insert a note

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Axum 0.8 | 16,796 | 26.7 | 256 |
| Phoenix 1.8 | 20,307 | 11.3 | 64 |
| Bun (plain) | 44,196 | 4.5 | 128 |

## Memory and mixed load

| Stack | Idle MiB | Peak MiB | Mixed: reads/s | Mixed: writes/s |
|---|---:|---:|---:|---:|
| Axum 0.8 | 4 | 57 | 44,727 | 3,331 |
| Phoenix 1.8 | 149 | 212 | 17,218 | 1,900 |
| Bun (plain) | 10 | 23 | 48,748 | 5,687 |
