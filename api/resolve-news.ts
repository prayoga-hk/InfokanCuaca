import type { IncomingMessage, ServerResponse } from 'node:http'
import { resolveGoogleNews } from '../server/resolveGoogleNews.ts'

const ARTICLE_PREFIX = 'https://news.google.com/rss/articles/'

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405
    res.setHeader('Allow', 'GET, HEAD')
    res.end('Method not allowed')
    return
  }

  const target =
    new URL(req.url ?? '/', 'http://localhost').searchParams.get('url') ?? ''
  if (!target.startsWith(ARTICLE_PREFIX)) {
    res.statusCode = 400
    res.end('URL berita tidak valid')
    return
  }

  const resolved = await resolveGoogleNews(target)
  res.statusCode = 302
  res.setHeader('Location', resolved ?? target)
  res.end()
}
