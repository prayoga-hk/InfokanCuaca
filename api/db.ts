import type { IncomingMessage, ServerResponse } from 'node:http'
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { neon } from '@neondatabase/serverless'

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface SessionPayload {
  sub: string
  email?: string
  name?: string
  exp: number
}

interface PlanInput {
  title: string
  date: string
  startTime: string
  endTime: string
  location: string
  lat: number
  lon: number
  category: 'outdoor' | 'indoor'
}

interface AlertInput {
  label: string
  metric: 'rain' | 'temp_high' | 'temp_low' | 'wind'
  threshold: number
  location: string
  lat: number
  lon: number
}

interface PlanRow {
  id: string
  title: string
  date: string
  start_time: string
  end_time: string
  location: string
  lat: number
  lon: number
  category: 'outdoor' | 'indoor'
}

interface AlertRow {
  id: string
  label: string
  metric: AlertInput['metric']
  threshold: number
  location: string
  lat: number
  lon: number
  enabled: boolean
}

class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
}

function getSql() {
  const url = process.env.DATABASE_URL
  if (!url) throw new HttpError(503, 'DATABASE_URL belum diatur.')
  return neon(url)
}

function signSession(payload: SessionPayload): string {
  const secret = process.env.SESSION_SECRET
  if (!secret) throw new HttpError(503, 'SESSION_SECRET belum diatur.')
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = createHmac('sha256', secret).update(body).digest('base64url')
  return `${body}.${sig}`
}

function verifySession(token: string): SessionPayload {
  const secret = process.env.SESSION_SECRET
  if (!secret) throw new HttpError(503, 'SESSION_SECRET belum diatur.')
  const [body, sig] = token.split('.')
  if (!body || !sig) throw new HttpError(401, 'Sesi tidak valid.')
  const expected = createHmac('sha256', secret).update(body).digest('base64url')
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new HttpError(401, 'Sesi tidak valid.')
  }
  let payload: SessionPayload
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload
  } catch {
    throw new HttpError(401, 'Sesi tidak valid.')
  }
  if (!payload.sub || !payload.exp || payload.exp * 1000 < Date.now()) {
    throw new HttpError(401, 'Sesi kedaluwarsa.')
  }
  return payload
}

async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  }
  const raw = Buffer.concat(chunks).toString('utf8')
  if (!raw) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error()
    return parsed as Record<string, unknown>
  } catch {
    throw new HttpError(400, 'Body JSON tidak valid.')
  }
}

function text(value: unknown, max = 300): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    throw new HttpError(400, 'Data tidak valid.')
  }
  return value.trim()
}

function number(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new HttpError(400, 'Data tidak valid.')
  }
  return value
}

function id(value: unknown): string {
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) {
    throw new HttpError(400, 'ID tidak valid.')
  }
  return value
}

function lat(value: unknown): number {
  const n = number(value)
  if (n < -90 || n > 90) throw new HttpError(400, 'Koordinat tidak valid.')
  return n
}

function lon(value: unknown): number {
  const n = number(value)
  if (n < -180 || n > 180) throw new HttpError(400, 'Koordinat tidak valid.')
  return n
}

function parsePlan(value: unknown): PlanInput {
  if (!value || typeof value !== 'object') throw new HttpError(400, 'Data jadwal tidak valid.')
  const v = value as Record<string, unknown>
  const date = text(v.date, 10)
  const startTime = text(v.startTime, 5)
  const endTime = text(v.endTime, 5)
  if (!DATE_PATTERN.test(date) || !TIME_PATTERN.test(startTime) || !TIME_PATTERN.test(endTime) || startTime === endTime) {
    throw new HttpError(400, 'Tanggal atau jam tidak valid.')
  }
  const category = v.category
  if (category !== 'outdoor' && category !== 'indoor') {
    throw new HttpError(400, 'Kategori tidak valid.')
  }
  return {
    title: text(v.title),
    date,
    startTime,
    endTime,
    location: text(v.location),
    lat: lat(v.lat),
    lon: lon(v.lon),
    category,
  }
}

function parseAlert(value: unknown): AlertInput {
  if (!value || typeof value !== 'object') throw new HttpError(400, 'Data peringatan tidak valid.')
  const v = value as Record<string, unknown>
  const metric = v.metric
  if (metric !== 'rain' && metric !== 'temp_high' && metric !== 'temp_low' && metric !== 'wind') {
    throw new HttpError(400, 'Metrik tidak valid.')
  }
  return {
    label: text(v.label),
    metric,
    threshold: number(v.threshold),
    location: text(v.location),
    lat: lat(v.lat),
    lon: lon(v.lon),
  }
}

function rowToPlan(row: PlanRow) {
  return {
    id: row.id,
    title: row.title,
    date: row.date,
    startTime: row.start_time,
    endTime: row.end_time,
    location: row.location,
    lat: Number(row.lat),
    lon: Number(row.lon),
    category: row.category,
  }
}

function rowToAlert(row: AlertRow) {
  return {
    id: row.id,
    label: row.label,
    metric: row.metric,
    threshold: Number(row.threshold),
    location: row.location,
    lat: Number(row.lat),
    lon: Number(row.lon),
    enabled: row.enabled,
  }
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    send(res, 405, { error: 'Method not allowed' })
    return
  }

  try {
    const body = await readJson(req)
    const action = body.action
    if (typeof action !== 'string') throw new HttpError(400, 'Action wajib diisi.')

    if (action === 'login') {
      if (typeof body.credential !== 'string') {
        throw new HttpError(400, 'Credential Google wajib diisi.')
      }
      const clientId = process.env.VITE_GOOGLE_CLIENT_ID ?? process.env.GOOGLE_CLIENT_ID
      if (!clientId) throw new HttpError(503, 'GOOGLE_CLIENT_ID belum diatur.')
      const infoRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(body.credential)}`,
      )
      const info = (await infoRes.json()) as Record<string, unknown>
      if (!infoRes.ok || info.aud !== clientId || typeof info.sub !== 'string') {
        throw new HttpError(401, 'Login Google tidak valid.')
      }
      const user = {
        sub: info.sub,
        email: typeof info.email === 'string' ? info.email : null,
        name: typeof info.name === 'string' ? info.name : null,
      }
      const token = signSession({
        sub: user.sub,
        email: user.email ?? undefined,
        name: user.name ?? undefined,
        exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
      })
      send(res, 200, { token, user })
      return
    }

    const authHeader = req.headers.authorization ?? ''
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : ''
    if (!bearer) throw new HttpError(401, 'Perlu masuk terlebih dahulu.')
    const session = verifySession(bearer)
    const sql = getSql()

    switch (action) {
      case 'plans:list': {
        const rows = (await sql`
          select id, title, date, start_time, end_time, location, lat, lon, category
          from plans where user_id = ${session.sub} order by date, start_time
        `) as PlanRow[]
        send(res, 200, { plans: rows.map(rowToPlan) })
        return
      }
      case 'plans:add': {
        const plan = parsePlan(body.plan)
        const row: PlanRow = {
          id: randomUUID(),
          title: plan.title,
          date: plan.date,
          start_time: plan.startTime,
          end_time: plan.endTime,
          location: plan.location,
          lat: plan.lat,
          lon: plan.lon,
          category: plan.category,
        }
        await sql`
          insert into plans (id, user_id, title, date, start_time, end_time, location, lat, lon, category)
          values (${row.id}, ${session.sub}, ${row.title}, ${row.date}, ${row.start_time}, ${row.end_time}, ${row.location}, ${row.lat}, ${row.lon}, ${row.category})
        `
        send(res, 200, { plan: rowToPlan(row) })
        return
      }
      case 'plans:remove': {
        await sql`delete from plans where id = ${id(body.id)} and user_id = ${session.sub}`
        send(res, 200, { ok: true })
        return
      }
      case 'alerts:list': {
        const rows = (await sql`
          select id, label, metric, threshold, location, lat, lon, enabled
          from alerts where user_id = ${session.sub} order by created_at
        `) as AlertRow[]
        send(res, 200, { alerts: rows.map(rowToAlert) })
        return
      }
      case 'alerts:add': {
        const alert = parseAlert(body.alert)
        const row: AlertRow = { id: randomUUID(), ...alert, enabled: true }
        await sql`
          insert into alerts (id, user_id, label, metric, threshold, location, lat, lon, enabled)
          values (${row.id}, ${session.sub}, ${row.label}, ${row.metric}, ${row.threshold}, ${row.location}, ${row.lat}, ${row.lon}, ${row.enabled})
        `
        send(res, 200, { alert: rowToAlert(row) })
        return
      }
      case 'alerts:remove': {
        await sql`delete from alerts where id = ${id(body.id)} and user_id = ${session.sub}`
        send(res, 200, { ok: true })
        return
      }
      case 'alerts:toggle': {
        if (typeof body.enabled !== 'boolean') throw new HttpError(400, 'Data tidak valid.')
        await sql`
          update alerts set enabled = ${body.enabled}
          where id = ${id(body.id)} and user_id = ${session.sub}
        `
        send(res, 200, { ok: true })
        return
      }
      default:
        throw new HttpError(400, 'Action tidak dikenal.')
    }
  } catch (err) {
    if (err instanceof HttpError) {
      send(res, err.status, { error: err.message })
      return
    }
    console.error('[api/db]', err)
    const raw = err instanceof Error ? err.message : ''
    const hint =
      /relation .* does not exist/i.test(raw)
        ? 'Tabel database belum dibuat. Jalankan neon/schema.sql di Neon.'
        : /password authentication failed|ENOTFOUND|ECONNREFUSED|getaddrinfo/i.test(raw)
          ? 'Koneksi database Neon gagal. Periksa DATABASE_URL.'
          : 'Terjadi kesalahan server.'
    send(res, 500, { error: hint })
  }
}
