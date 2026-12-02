import { Form, Link } from '@inertiajs/react';

type Note = { id: number; title: string; body: string; created_at: string };
export default function Index({ notes }: { notes: Note[] }) {
    return <main className="mx-auto max-w-3xl space-y-8 px-6 py-12 text-slate-900">
        <header><p className="text-sm font-bold uppercase tracking-[.2em] text-indigo-600">Notes</p><h1 className="mt-2 text-4xl font-black">A place for your thoughts</h1></header>
        <Form action="/notes" method="post" className="space-y-3 rounded-2xl border bg-white p-5 shadow-sm">
            {({ errors, processing }) => <>
                <input name="title" maxLength={120} placeholder="Title" className="w-full rounded-lg border p-3" />
                {errors.title && <p className="text-sm text-red-600">{errors.title}</p>}
                <textarea name="body" maxLength={2000} required placeholder="Write a note…" rows={4} className="w-full rounded-lg border p-3" />
                {errors.body && <p className="text-sm text-red-600">{errors.body}</p>}
                <button disabled={processing} className="rounded-lg bg-indigo-600 px-5 py-3 font-bold text-white">{processing ? 'Saving…' : 'Add note'}</button>
            </>}
        </Form>
        <section className="space-y-3">{notes.map(note => <article key={note.id} className="rounded-xl border bg-white p-5"><Link className="text-xl font-bold text-indigo-700" href={`/notes/${note.id}`}>{note.title}</Link><p className="mt-2 whitespace-pre-wrap text-slate-600">{note.body}</p></article>)}</section>
    </main>;
}
