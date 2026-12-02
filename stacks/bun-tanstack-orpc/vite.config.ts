import { defineConfig } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { nitro } from 'nitro/vite'

// TanStack Start on Nitro's bun preset: `bun run build`, then `bun run start`.
export default defineConfig({ plugins: [tanstackStart(), nitro({ preset: 'bun' }), viteReact()] })
