// oRPC served straight from Bun.serve, without TanStack Start: same contract, router and database code
// as ../bun-tanstack-orpc (imported from there), to separate oRPC's cost from the framework's.
import { handler } from '../bun-tanstack-orpc/src/rpc'

const server = Bun.serve({
  port: Number(process.env.PORT ?? 3002),
  hostname: process.env.HOST ?? '0.0.0.0',
  async fetch(request) {
    const { matched, response } = await handler.handle(request, { prefix: '/api/rpc', context: {} })
    return matched ? response : new Response('Not found', { status: 404 })
  },
})
console.log(`bun-orpc on ${server.url}`)
