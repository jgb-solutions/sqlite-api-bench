import { Link } from '@inertiajs/react';
type Note = { id: number; title: string; body: string; created_at: string };
export default function Show({ note }: { note: Note }) {
    return <main className="mx-auto max-w-3xl px-6 py-12 text-slate-900"><Link href="/notes" className="font-semibold text-indigo-700">← All notes</Link><article className="mt-8 rounded-2xl border bg-white p-8"><p className="text-sm font-bold uppercase tracking-[.2em] text-indigo-600">Note #{note.id}</p><h1 className="mt-3 text-4xl font-black">{note.title}</h1><p className="mt-6 whitespace-pre-wrap leading-7 text-slate-700">{note.body}</p></article></main>;
}
