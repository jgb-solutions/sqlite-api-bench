# Results: Mac mini (Apple M4), server and load on the same machine (Laravel Go run)

Server: Docker with 10 CPUs on a Mac mini (Apple M4, 16 GB); load from oha on the same machine; 10s per run after a 3 s warm-up; concurrency 16, 64, 128, 256, 512. "Max" is the best run with p99 under 50 ms and only 200s.

## List the 20 newest notes

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Axum 0.8 | 22,448 | 1.5 | 16 |
| Beego 2.3 | 24,290 | 23.7 | 128 |
| Laravel Go 0.1 (beta) | 20,638 | 27.1 | 128 |
| Bun (plain) | 58,710 | 2.4 | 128 |

## One note by random id

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Axum 0.8 | 53,308 | 2.8 | 128 |
| Beego 2.3 | 38,880 | 10.9 | 128 |
| Laravel Go 0.1 (beta) | 31,077 | 14.7 | 128 |
| Bun (plain) | 62,803 | 2.2 | 128 |

## Insert a note

| Stack | Max req/s | p99 ms | at concurrency |
|---|---:|---:|---:|
| Axum 0.8 | 17,427 | 42.4 | 512 |
| Beego 2.3 | 29,705 | 14.0 | 64 |
| Laravel Go 0.1 (beta) | 19,008 | 40.1 | 128 |
| Bun (plain) | 45,890 | 3.1 | 128 |

## Memory and mixed load

| Stack | Idle MiB | Peak MiB | Mixed: reads/s | Mixed: writes/s |
|---|---:|---:|---:|---:|
| Axum 0.8 | 3 | 50 | 40,431 | 3,393 |
| Beego 2.3 | 10 | 58 | 35,150 | 3,868 |
| Laravel Go 0.1 (beta) | 11 | 87 | 26,200 | 1,991 |
| Bun (plain) | 9 | 221 | 51,593 | 6,666 |
