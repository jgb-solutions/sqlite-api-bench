import { createFileRoute } from '@tanstack/react-router'
import { handler } from '../../rpc'

// oRPC at /api/rpc/*, mounted as a TanStack Start server route.
export const Route = createFileRoute('/api/rpc/$')({
  server: {
    handlers: {
      ANY: async ({ request }) => {
        const { matched, response } = await handler.handle(request, { prefix: '/api/rpc', context: {} })
        return matched ? response : new Response('Not found', { status: 404 })
      },
    },
  },
})
