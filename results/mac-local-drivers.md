# Results: SQLite drivers and Drizzle, Mac mini (Apple M4), server and load on the same machine

Server: Docker with 10 CPUs on a Mac mini (Apple M4, 16 GB); load from oha on the same machine; 10s per run after a 3 s warm-up; concurrency 16, 64, 128, 256, 512. "Max" is the best run with p99 under 50 ms and only 200s.

## List the 20 newest notes

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Axum 0.8 | 23,870 | 1.4 | 16 |
| Axum 0.8 + rusqlite | 55,154 | 1.3 | 64 |
| Bun (plain) | 53,376 | 2.7 | 128 |
| Bun + Drizzle | 33,429 | 11.4 | 128 |
| Bun + Drizzle (prepared) | 36,549 | 2.7 | 64 |

## One note by random id

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Axum 0.8 | 51,672 | 3.2 | 128 |
| Axum 0.8 + rusqlite | 61,823 | 1.8 | 128 |
| Bun (plain) | 60,542 | 2.2 | 128 |
| Bun + Drizzle | 44,236 | 4.2 | 128 |
| Bun + Drizzle (prepared) | 53,310 | 2.6 | 128 |

## Insert a note

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Axum 0.8 | 17,488 | 14.0 | 64 |
| Axum 0.8 + rusqlite | 40,987 | 6.6 | 64 |
| Bun (plain) | 45,230 | 3.4 | 128 |
| Bun + Drizzle | 23,000 | 16.9 | 128 |
| Bun + Drizzle (prepared) | 31,458 | 9.1 | 64 |

## Memory and mixed load

| Stack | Idle MiB | Peak MiB | Mixed: reads/s | Mixed: writes/s |
|---|---:|---:|---:|---:|
| Axum 0.8 | 4 | 58 | 44,203 | 3,227 |
| Axum 0.8 + rusqlite | 5 | 61 | 37,018 | 3,865 |
| Bun (plain) | 10 | 21 | 44,475 | 6,747 |
| Bun + Drizzle | 18 | 44 | 25,118 | 3,440 |
| Bun + Drizzle (prepared) | 20 | 27 | 43,095 | 4,825 |
