import { expect, test } from 'bun:test'
import { handler } from './rpc'

// Run with DATABASE_PATH=:memory: (the "test" script does) so the test gets a fresh seeded database.
const call = async (path: string, init?: RequestInit) => {
  const { response } = await handler.handle(new Request(`http://test/api/rpc${path}`, init), { prefix: '/api/rpc', context: {} })
  return { status: response!.status, body: (await response!.json()) as { json: unknown } }
}
const post = (path: string, json: unknown) =>
  call(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ json }) })

test('list, get, add and a validation error', async () => {
  const list = await call('/notes/list')
  expect(list.status).toBe(200)
  expect((list.body.json as { title: string }[])[0]?.title).toBe('Seed note 10000')
  expect((await call(`/notes/get?data=${encodeURIComponent(JSON.stringify({ json: { id: 5 } }))}`)).body.json).toMatchObject({ title: 'Seed note 5' })
  expect((await post('/notes/add', { title: 'Benchmark note', body: 'Hi' })).body.json).toMatchObject({ id: 10001 })
  expect((await post('/notes/add', { title: '', body: 'Hi' })).status).toBe(400)
})
