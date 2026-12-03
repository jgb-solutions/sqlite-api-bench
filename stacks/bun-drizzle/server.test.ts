import { describe, expect, test } from 'bun:test'
import { handler } from './server'

const call = (path: string, init?: RequestInit) => handler(new Request(`http://localhost${path}`, init))

describe('notes API', () => {
  test('lists notes and fetches a seeded note', async () => {
    const list = await call('/api/notes')
    expect(list.status).toBe(200)
    expect((await list.json()).length).toBe(20)
    const get = await call('/api/notes/1')
    expect(get.status).toBe(200)
    expect(await get.json()).toMatchObject({ id: 1, title: 'Seed note 1', body: 'Deterministic benchmark note 1.' })
  })
  test('inserts and validates notes', async () => {
    const created = await call('/api/notes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Test', body: 'Created' }) })
    expect(created.status).toBe(200)
    expect(await created.json()).toMatchObject({ title: 'Test', body: 'Created' })
    const invalid = await call('/api/notes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: '', body: '' }) })
    expect(invalid.status).toBe(422)
  })
  test('returns 404 for missing notes', async () => {
    expect((await call('/api/notes/999999')).status).toBe(404)
  })
})
