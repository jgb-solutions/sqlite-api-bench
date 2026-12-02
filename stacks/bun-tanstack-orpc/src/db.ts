import { Database } from 'bun:sqlite'
import { desc, eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/bun-sqlite'
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const notes = sqliteTable('notes', {
  id: integer('id').primaryKey(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  createdAt: integer('created_at').notNull(),
})
export type Note = typeof notes.$inferSelect

const sqlite = new Database(process.env.DATABASE_PATH ?? 'bench.sqlite', { create: true })
sqlite.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 5000;')
sqlite.exec('CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL)')
if ((sqlite.query('SELECT count(*) AS n FROM notes').get() as { n: number }).n === 0) {
  const insert = sqlite.prepare('INSERT INTO notes (title, body, created_at) VALUES (?, ?, unixepoch())')
  sqlite.transaction(() => {
    for (let n = 1; n <= 10_000; n++) insert.run(`Seed note ${n}`, `Deterministic benchmark note ${n}.`)
  })()
}
const db = drizzle(sqlite)

export const latestNotes = () => db.select().from(notes).orderBy(desc(notes.id)).limit(20).all()
export const findNote = (id: number) => db.select().from(notes).where(eq(notes.id, id)).get()
export const addNote = (input: { title: string; body: string }) =>
  db.insert(notes).values({ ...input, createdAt: Math.floor(Date.now() / 1000) }).returning().get()
