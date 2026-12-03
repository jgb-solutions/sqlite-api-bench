import { Database } from 'bun:sqlite'
import { desc, eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/bun-sqlite'
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

const notes = sqliteTable('notes', {
  id: integer('id').primaryKey(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  createdAt: integer('created_at').notNull(),
})
type Note = typeof notes.$inferSelect

type NewNote = { title: string; body: string }
const sqlite = new Database(process.env.DATABASE_PATH ?? 'bench.sqlite', { create: true })
sqlite.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 5000;')
sqlite.exec('CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL DEFAULT (unixepoch()))')
const count = sqlite.query<{ n: number }, []>('SELECT count(*) AS n FROM notes').get()
if (count && count.n === 0) {
  const insert = sqlite.prepare('INSERT INTO notes (title, body, created_at) VALUES (?, ?, unixepoch())')
  sqlite.transaction(() => {
    for (let n = 1; n <= 10_000; n++) insert.run(`Seed note ${n}`, `Deterministic benchmark note ${n}.`)
  })()
}
const db = drizzle(sqlite)

function valid(value: unknown): value is NewNote {
  if (!value || typeof value !== 'object' || !('title' in value) || !('body' in value)) return false
  const { title, body } = value
  return typeof title === 'string' && typeof body === 'string' && !!title.trim() && !!body.trim() && title.length <= 120 && body.length <= 2000
}

const prepared = process.env.PREPARED === '1'
const latestPrepared = db.select().from(notes).orderBy(desc(notes.id)).limit(20).prepare()
const byIdPrepared = db.select().from(notes).where(eq(notes.id, sql.placeholder('id'))).prepare()
const insertPrepared = db.insert(notes).values({ title: sql.placeholder('title'), body: sql.placeholder('body'), createdAt: sql`unixepoch()` }).returning().prepare()

export function handler(request: Request): Response | Promise<Response> {
  const url = new URL(request.url)
  if (request.method === 'GET' && url.pathname === '/api/notes') {
    const result: Note[] = prepared ? latestPrepared.all() : db.select().from(notes).orderBy(desc(notes.id)).limit(20).all()
    return Response.json(result)
  }
  const match = url.pathname.match(/^\/api\/notes\/(\d+)$/)
  if (request.method === 'GET' && match) {
    const id = Number(match[1])
    const note: Note | undefined = prepared ? byIdPrepared.get({ id }) : db.select().from(notes).where(eq(notes.id, id)).get()
    return note ? Response.json(note) : new Response(null, { status: 404 })
  }
  if (request.method === 'POST' && url.pathname === '/api/notes') {
    return request.json().then((input: unknown) => {
      if (!valid(input)) return Response.json({ errors: { title: ['required, max 120'], body: ['required, max 2000'] } }, { status: 422 })
      const inserted: Note | undefined = prepared
        ? insertPrepared.get({ title: input.title, body: input.body })
        : db.insert(notes).values({ ...input, createdAt: Math.floor(Date.now() / 1000) }).returning().get()
      return inserted ? Response.json(inserted) : new Response(null, { status: 500 })
    }).catch(() => new Response(null, { status: 422 }))
  }
  return new Response('Not found', { status: 404 })
}

const port = Number(process.env.PORT ?? 9110)
if (import.meta.main) Bun.serve({ port, fetch: handler })
