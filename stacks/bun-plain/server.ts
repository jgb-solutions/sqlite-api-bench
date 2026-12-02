import { Database } from 'bun:sqlite'

const databasePath = process.env.DATABASE_PATH ?? `${import.meta.dir}/plain-bun.sqlite`
const port = Number(process.env.PORT ?? 3001)
const db = new Database(databasePath, { create: true })
db.run('PRAGMA journal_mode = WAL')
db.run('PRAGMA synchronous = NORMAL')
db.run('PRAGMA busy_timeout = 5000')
db.run('CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL DEFAULT (unixepoch()))')
if ((db.query('SELECT count(*) AS count FROM notes').get() as { count: number }).count === 0) {
  const insert = db.prepare('INSERT INTO notes (title, body, created_at) VALUES (?, ?, unixepoch())')
  db.transaction(() => { for (let id = 1; id <= 10_000; id++) insert.run(`Seed note ${id}`, `Deterministic benchmark note ${id}.`) })()
}
if (process.env.SEED_ONLY === '1') process.exit(0)
const latest = db.query('SELECT id, title, body, created_at FROM notes ORDER BY id DESC LIMIT 20')
const byId = db.query('SELECT id, title, body, created_at FROM notes WHERE id = ?')
const insert = db.query('INSERT INTO notes (title, body, created_at) VALUES (?, ?, unixepoch()) RETURNING id, title, body, created_at')
function invalid(value: unknown): value is { title: string; body: string } {
  if (!value || typeof value !== 'object') return true
  const { title, body } = value as Record<string, unknown>
  return typeof title !== 'string' || typeof body !== 'string' || !title.trim() || !body.trim() || title.length > 120 || body.length > 2000
}
Bun.serve({ port, reusePort: process.env.REUSE_PORT === '1', fetch(request) {
  const url = new URL(request.url)
  if (request.method === 'GET' && url.pathname === '/api/notes') return Response.json(latest.all())
  const match = url.pathname.match(/^\/api\/notes\/(\d+)$/)
  if (request.method === 'GET' && match) { const note = byId.get(Number(match[1])); return note ? Response.json(note) : new Response(null, { status: 404 }) }
  if (request.method === 'POST' && url.pathname === '/api/notes') return request.json().then((input) => invalid(input) ? Response.json({ errors: { title: ['required, max 120'], body: ['required, max 2000'] } }, { status: 422 }) : Response.json(insert.get(input.title, input.body))).catch(() => new Response(null, { status: 422 }))
  return new Response('Not found', { status: 404 })
} })
