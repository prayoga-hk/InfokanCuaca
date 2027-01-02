import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import babel from '@rolldown/plugin-babel'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { resolveGoogleNews } from './server/resolveGoogleNews.ts'
import dbHandler from './api/db.ts'

// Google News RSS tidak mengirim header CORS, jadi diteruskan lewat proxy Vite.
const gnewsProxy = {
  '/gnews': {
    target: 'https://news.google.com',
    changeOrigin: true,
    followRedirects: true,
    rewrite: (path: string) => path.replace(/^\/gnews/, ''),
  },
}

function newsResolver(): Plugin {
  const handler = async (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void,
  ) => {
    if (!req.url?.startsWith('/resolve-news')) return next()
    const target = new URL(req.url, 'http://localhost').searchParams.get('url') ?? ''
    if (!target.startsWith('https://news.google.com/rss/articles/')) {
      res.statusCode = 400
      res.end('URL berita tidak valid')
      return
    }
    const resolved = await resolveGoogleNews(target)
    res.statusCode = 302
    res.setHeader('Location', resolved ?? target)
    res.end()
  }
  return {
    name: 'news-resolver',
    configureServer(server) {
      server.middlewares.use(handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler)
    },
  }
}

function neonDb(): Plugin {
  const handler = async (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void,
  ) => {
    if (!req.url?.startsWith('/api/db')) return next()
    try {
      await dbHandler(req, res)
    } catch {
      res.statusCode = 500
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify({ error: 'Terjadi kesalahan server.' }))
    }
  }
  return {
    name: 'neon-db',
    configureServer(server) {
      server.middlewares.use(handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler)
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  process.env.DATABASE_URL ??= env.DATABASE_URL
  process.env.SESSION_SECRET ??= env.SESSION_SECRET
  process.env.VITE_GOOGLE_CLIENT_ID ??= env.VITE_GOOGLE_CLIENT_ID

  return {
    devtools: {
      // Remove this `apply` property to enable devtools for build as well
      apply: 'serve',
    },
    server: { proxy: gnewsProxy },
    preview: { proxy: gnewsProxy },
    plugins: [
      react(),
      tailwindcss(),
      newsResolver(),
      neonDb(),
      babel({ presets: [reactCompilerPreset()] }),
    ],
  }
})
