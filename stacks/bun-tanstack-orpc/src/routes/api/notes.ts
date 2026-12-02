import { createFileRoute } from '@tanstack/react-router'
import { addNote, latestNotes } from '../../db'
import { NewNote } from '../../rpc'

// The same endpoints as plain TanStack Start server routes (no oRPC), to show what oRPC adds.
export const Route = createFileRoute('/api/notes')({
  server: {
    handlers: {
      GET: () => Response.json(latestNotes()),
      POST: async ({ request }) => {
        const input = NewNote.safeParse(await request.json().catch(() => null))
        return input.success ? Response.json(addNote(input.data)) : new Response(null, { status: 422 })
      },
    },
  },
})
