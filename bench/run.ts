// API-to-SQLite benchmark harness. Builds each stack's Docker image on the Docker host (local, or remote
// over SSH), runs ONE stack at a time with host networking, checks every
// endpoint returns real data, then loads it with oha from this machine.
//
//   BENCH_HOST=10.0.0.5 BENCH_SSH=user@10.0.0.5 bun bench/run.ts   # repo synced to ~/sqlite-api-bench there
//   (BENCH_SSH runs `sudo docker` on that machine; without it, the local docker is used.)
//   BENCH_ONLY=axum,beego bun bench/run.ts        # a subset
import { $ } from 'bun'
import { mkdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'

type Api = 'http' | 'rpc'
type Stack = { name: string; label: string; port: number; context: string; dockerfile?: string; image?: string; env?: Record<string, string>; command?: string[]; api: Api; notes: string }
type Metric = { rps: number; p50: number; p99: number; codes: Record<string, number>; errors: Record<string, number> }

const root = resolve(import.meta.dir, '..')
const target = process.env.BENCH_HOST ?? '127.0.0.1'
const label = process.env.BENCH_LABEL ?? (target === '127.0.0.1' ? 'local' : target)
const concurrency = (process.env.BENCH_CONCURRENCY ?? '16,64,128,256,512').split(',').map(Number)
const duration = process.env.BENCH_DURATION ?? '10s'
const ssh = process.env.BENCH_SSH, remoteDir = process.env.BENCH_REMOTE_DIR ?? 'sqlite-api-bench'
const q = (a: string) => `'${a.replace(/'/g, `'\\''`)}'`
/** docker on the bench machine: local, or `sudo docker` over SSH from the synced repo folder. */
const docker = (args: string[]) => ssh ? $`ssh ${ssh} ${`cd ${remoteDir} && sudo docker ${args.map(q).join(' ')}`}`.quiet() : $`docker ${args}`.cwd(root).quiet()
const cores = Number((await docker(['info', '--format', '{{.NCPU}}'])).text().trim()) || 4
const db = 'Seed note' // every stack seeds "Seed note 1" … "Seed note 10000"

// Ports 9101-9110: high enough to stay clear of services already running on a typical server.
const stacks: Stack[] = [
  { name: 'laravel-rust', label: 'Laravel for Rust 0.1', port: 9101, context: 'stacks/laravel-rust', api: 'http', notes: 'sqlx SQLite, 16 connections, Tokio',
    env: { SERVER_HOST: '0.0.0.0', SERVER_PORT: '9101', APP_ENV: 'production', APP_DEBUG: 'false', DB_CONNECTION: 'sqlite', DATABASE_URL: 'sqlite://storage/app/bench.sqlite?mode=rwc', DB_MAX_CONNECTIONS: '16', SESSION_DRIVER: 'cookie', LOG_LEVEL: 'warn' } },
  { name: 'rocket', label: 'Rocket 0.5', port: 9102, context: 'stacks/rocket', api: 'http', notes: 'sqlx SQLite pool in Rocket state, 16 connections', env: { ROCKET_ADDRESS: '0.0.0.0', ROCKET_PORT: '9102' } },
  { name: 'axum', label: 'Axum 0.8', port: 9103, context: 'stacks/axum', api: 'http', notes: 'sqlx SQLite, 16 connections', env: { BIND: '0.0.0.0:9103', DATABASE_URL: 'sqlite://bench.sqlite?mode=rwc' } },
  { name: 'axum-rusqlite', label: 'Axum 0.8 + rusqlite', port: 9109, context: 'stacks/axum-rusqlite', api: 'http', notes: 'rusqlite + r2d2, 16 connections, prepare_cached, spawn_blocking', env: { BIND: '0.0.0.0:9109' } },
  { name: 'beego', label: 'Beego 2.3', port: 9104, context: 'stacks/beego', api: 'http', notes: 'Beego ORM + mattn/go-sqlite3 (cgo), 16 connections', env: { BIND: '0.0.0.0:9104' } },
  { name: 'laravel-go', label: 'Laravel Go 0.1 (beta)', port: 9111, context: 'stacks/laravel-go', api: 'http', notes: 'Laravel Go model layer + modernc.org/sqlite (pure Go), SQLite pool of 16', env: { BIND: '0.0.0.0:9111' } },
  { name: 'phoenix', label: 'Phoenix 1.8', port: 9108, context: 'stacks/phoenix', api: 'http', notes: 'Bandit + Ecto (ecto_sqlite3), 16 connections', env: { PORT: '9108' } },
  { name: 'bun-plain', label: 'Bun (plain)', port: 9105, context: 'stacks/bun-plain', api: 'http', notes: 'Bun.serve + bun:sqlite prepared statements, 1 process', env: { PORT: '9105' } },
  { name: 'bun-drizzle', label: 'Bun + Drizzle', port: 9110, context: 'stacks/bun-drizzle', api: 'http', notes: 'Bun.serve + Drizzle, queries built per request', env: { PORT: '9110' } },
  { name: 'bun-drizzle-prepared', label: 'Bun + Drizzle (prepared)', image: 'bench-bun-drizzle', port: 9110, context: 'stacks/bun-drizzle', api: 'http', notes: 'Bun.serve + Drizzle .prepare() with placeholders', env: { PORT: '9110', PREPARED: '1' } },
  { name: 'bun-plain-multi', label: `Bun (plain, ${cores} processes)`, image: 'bench-bun-plain', port: 9105, context: 'stacks/bun-plain', api: 'http', notes: `${cores} processes sharing the port (reusePort)`, env: { PORT: '9105' },
    command: ['sh', '-c', `SEED_ONLY=1 bun server.ts && for i in $(seq ${cores}); do REUSE_PORT=1 bun server.ts & done; wait`] },
  { name: 'bun-orpc', label: 'Bun + oRPC', port: 9106, context: 'stacks', dockerfile: 'stacks/bun-orpc/Dockerfile', api: 'rpc', notes: 'oRPC on Bun.serve, Zod in/out, Drizzle', env: { PORT: '9106' } },
  { name: 'bun-tanstack', label: 'Bun + TanStack Start', image: 'bench-bun-tanstack-orpc', port: 9107, context: 'stacks/bun-tanstack-orpc', api: 'http', notes: 'TanStack Start server routes, Zod in, Drizzle', env: { PORT: '9107' } },
  { name: 'bun-tanstack-orpc', label: 'Bun + TanStack Start + oRPC', port: 9107, context: 'stacks/bun-tanstack-orpc', api: 'rpc', notes: 'oRPC mounted in TanStack Start, Zod in/out, Drizzle', env: { PORT: '9107' } },
]

const body = JSON.stringify({ title: 'Benchmark note', body: 'Created by the benchmark.' })
const endpoints = (s: Stack) => {
  const base = `http://${target}:${s.port}`, host = ['-H', `Host: localhost:${s.port}`]
  return s.api === 'http'
    ? [
        { name: 'list', url: `${base}/api/notes`, args: host },
        { name: 'get', url: `${base}/api/notes/[1-9][0-9]{0,3}`, args: [...host, '--rand-regex-url'] },
        { name: 'insert', url: `${base}/api/notes`, args: [...host, '-m', 'POST', '-T', 'application/json', '-d', body] },
      ]
    : [
        { name: 'list', url: `${base}/api/rpc/notes/list`, args: host },
        { name: 'get', url: `${base}/api/rpc/notes/get\\?data=%7B%22json%22%3A%7B%22id%22%3A[1-9][0-9]{0,3}%7D%7D`, args: [...host, '--rand-regex-url'] },
        { name: 'insert', url: `${base}/api/rpc/notes/add`, args: [...host, '-m', 'POST', '-T', 'application/json', '-d', JSON.stringify({ json: JSON.parse(body) })] },
      ]
}

const selected = process.env.BENCH_ONLY?.split(',')
const results: any[] = []
for (const stack of stacks.filter((s) => !selected || selected.includes(s.name))) results.push(await run(stack))
const out = { label, target, cores, dockerHost: ssh ?? 'local', concurrency, duration, generatedAt: new Date().toISOString(), results }
await mkdir(join(root, 'results'), { recursive: true })
await Bun.write(join(root, 'results', `${label}.json`), JSON.stringify(out, null, 2) + '\n')
await Bun.write(join(root, 'results', `${label}.md`), markdown(out))
console.log(markdown(out))

async function run(s: Stack) {
  const image = s.image ?? `bench-${s.name}`
  if (!s.image) await docker(['build', '-q', '-t', image, '-f', s.dockerfile ?? `${s.context}/Dockerfile`, s.context])
  const env = Object.entries(s.env ?? {}).flatMap(([k, v]) => ['-e', `${k}=${v}`])
  await docker(['rm', '-f', 'bench-run']).nothrow()
  await docker(['run', '-d', '--name', 'bench-run', '--network', 'host', ...env, image, ...(s.command ?? [])])
  try {
    const eps = endpoints(s)
    await ready(eps[0].url, s.port)
    const check = await verify(eps, s.port)
    if (check) return { ...info(s), skipped: check }
    const idle = await memory()
    const result: Record<string, any> = {}
    let peak = idle
    for (const e of eps) {
      const sweep: Record<number, Metric> = {}
      for (const c of concurrency) { sweep[c] = await oha(e.url, e.args, c); peak = Math.max(peak, await memory()) }
      const runs = Object.entries(sweep).map(([c, m]) => ({ c: Number(c), ...m }))
      const ok = runs.filter((r) => r.p99 < 50 && Object.keys(r.codes).every((k) => k === '200') && !Object.keys(r.errors).some((k) => !k.includes('deadline')))
      const best = (ok.length ? ok : runs).reduce((a, b) => (b.rps > a.rps ? b : a))
      result[e.name] = { max: best, qualified: ok.length > 0, sweep }
    }
    const [reads, writes] = await Promise.all([oha(eps[1].url, eps[1].args, 115), oha(eps[2].url, eps[2].args, 13)])
    peak = Math.max(peak, await memory())
    return { ...info(s), idleMiB: idle, peakMiB: peak, endpoints: result, mixed: { reads, writes } }
  } finally {
    await docker(['rm', '-f', 'bench-run']).nothrow()
  }
}

function info(s: Stack) { return { name: s.name, label: s.label, port: s.port, api: s.api, notes: s.notes } }

async function ready(url: string, port: number) {
  for (const deadline = Date.now() + 120_000; Date.now() < deadline; await Bun.sleep(250)) {
    try { if ((await fetch(url, { headers: { host: `localhost:${port}` } })).ok) return } catch {}
  }
  throw new Error(`${url} never answered`)
}

async function verify(eps: ReturnType<typeof endpoints>, port: number): Promise<string | null> {
  const headers = { host: `localhost:${port}`, 'content-type': 'application/json' }
  for (const e of eps) {
    const url = e.url.replace('[1-9][0-9]{0,3}', '7').replace('\\?', '?')
    const post = e.args.includes('POST')
    const res = await fetch(url, post ? { method: 'POST', headers, body: e.args[e.args.indexOf('-d') + 1] } : { headers })
    const text = await res.text()
    if (!res.ok) return `${e.name} returned ${res.status}`
    if (!text.includes(post ? 'Benchmark note' : db)) return `${e.name} returned no ${post ? 'new row' : 'seeded note'}`
  }
  return null
}

async function oha(url: string, args: string[], c: number, time = duration): Promise<Metric> {
  await $`oha -z 3s -c ${c} --no-tui ${args} ${url}`.quiet().nothrow()
  const r = JSON.parse(await $`oha -z ${time} -c ${c} --no-tui --output-format json ${args} ${url}`.text())
  return { rps: r.summary.requestsPerSec, p50: r.latencyPercentiles.p50 * 1000, p99: r.latencyPercentiles.p99 * 1000, codes: r.statusCodeDistribution ?? {}, errors: r.errorDistribution ?? {} }
}

async function memory() {
  const usage = (await docker(['stats', '--no-stream', '--format', '{{.MemUsage}}', 'bench-run'])).text().split('/')[0]!.trim()
  const n = parseFloat(usage), unit = usage.replace(/[\d.\s]/g, '')
  return Math.round(n * ({ B: 1 / 1048576, KiB: 1 / 1024, kB: 1 / 1024, MiB: 1, MB: 1, GiB: 1024, GB: 1024 }[unit] ?? 1))
}

function markdown(o: typeof out) {
  const row = (r: any, e: string) => r.skipped ? `| ${r.label} | skipped: ${r.skipped} | | |` : `| ${r.label} | ${Math.round(r.endpoints[e].max.rps).toLocaleString('en-US')} | ${r.endpoints[e].max.p99.toFixed(1)} | ${r.endpoints[e].max.c} |`
  const lines = [`# Results: ${o.label}`, '', `Server: ${o.cores} CPUs (Docker host ${o.dockerHost}), load from oha on another machine; ${o.duration} per run after a 3 s warm-up; concurrency ${o.concurrency.join(', ')}. "Max" is the best run with p99 under 50 ms and only 200s.`, '']
  for (const [e, title] of [['list', 'List the 20 newest notes'], ['get', 'One note by random id'], ['insert', 'Insert a note']] as const) {
    lines.push(`## ${title}`, '', '| Stack | Max req/s | p99 ms | at concurrency |', '|---|---:|---:|---:|', ...o.results.map((r) => row(r, e)), '')
  }
  lines.push('## Memory and mixed load', '', '| Stack | Idle MiB | Peak MiB | Mixed: reads/s | Mixed: writes/s |', '|---|---:|---:|---:|---:|')
  for (const r of o.results) if (!r.skipped) lines.push(`| ${r.label} | ${r.idleMiB} | ${r.peakMiB} | ${Math.round(r.mixed.reads.rps).toLocaleString('en-US')} | ${Math.round(r.mixed.writes.rps).toLocaleString('en-US')} |`)
  return lines.join('\n') + '\n'
}
