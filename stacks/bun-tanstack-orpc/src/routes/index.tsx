import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: () => <p>Notes API: /api/notes and /api/rpc/notes/*</p> })
