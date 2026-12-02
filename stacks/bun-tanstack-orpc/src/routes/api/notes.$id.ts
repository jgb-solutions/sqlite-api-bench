import { createFileRoute } from '@tanstack/react-router'
import { findNote } from '../../db'

export const Route = createFileRoute('/api/notes/$id')({
  server: {
    handlers: {
      GET: ({ params }) => {
        const note = findNote(Number(params.id))
        return note ? Response.json(note) : new Response(null, { status: 404 })
      },
    },
  },
})
