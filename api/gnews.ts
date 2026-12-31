import type { IncomingMessage, ServerResponse } from 'node:http'

// Proxy Google News RSS untuk deployment Vercel (pengganti proxy Vite).
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405
    res.setHeader('Allow', 'GET, HEAD')
    res.end('Method not allowed')
    return
  }

  res.setHeader('Access-Control-Allow-Origin', '*')
  const url = new URL(req.url ?? '/', 'http://localhost')
  const path = url.pathname.replace(/^\/(?:api\/)?gnews/, '')
  if (!path.startsWith('/rss')) {
    res.statusCode = 404
    res.end('Not found')
    return
  }

  try {
    const upstream = await fetch(`https://news.google.com${path}${url.search}`, {
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Accept: 'application/rss+xml, application/xml, text/xml',
      },
    })
    const body = await upstream.text()
    res.statusCode = upstream.status
    res.setHeader(
      'Content-Type',
      upstream.headers.get('content-type') ?? 'application/rss+xml; charset=utf-8',
    )
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=60')
    res.end(body)
  } catch {
    res.statusCode = 502
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.end('Gagal memuat berita')
  }
}
