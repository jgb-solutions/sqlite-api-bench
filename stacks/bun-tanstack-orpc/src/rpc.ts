import { oc } from '@orpc/contract'
import { implement, ORPCError } from '@orpc/server'
import { RPCHandler } from '@orpc/server/fetch'
import * as z from 'zod'
import { addNote, findNote, latestNotes } from './db'

const Note = z.object({ id: z.number().int(), title: z.string(), body: z.string(), createdAt: z.number().int() })
export const NewNote = z.object({ title: z.string().trim().min(1).max(120), body: z.string().trim().min(1).max(2000) })

// Contract-first, with output validation on every procedure, as a typed client (web or mobile) would use it.
export const contract = {
  notes: {
    list: oc.output(z.array(Note)),
    get: oc.input(z.object({ id: z.number().int().positive() })).output(Note),
    add: oc.input(NewNote).output(Note),
  },
}

const os = implement(contract)
export const router = os.router({
  notes: {
    list: os.notes.list.handler(() => latestNotes()),
    get: os.notes.get.handler(({ input }) => {
      const note = findNote(input.id)
      if (!note) throw new ORPCError('NOT_FOUND')
      return note
    }),
    add: os.notes.add.handler(({ input }) => addNote(input)),
  },
})

// Reads may come as GET (cacheable), writes as POST.
export const handler = new RPCHandler(router, { allowMethods: (method) => method === 'GET' || method === 'POST' })
