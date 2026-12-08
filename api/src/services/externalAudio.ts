import type { Prisma } from '@prisma/client'
import type { Response } from 'express'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { resolve } from 'node:path'
import { prisma } from '../db.js'
import {
  externalAudioFiles,
  findCatalogTrack,
  findCatalogTrackById
} from './musicCatalog.js'

type Database = Prisma.TransactionClient

type ExternalTrack = {
  id: string
  title: string
  artist: string
  sourceUrl: string
  audioUrl: string
  license: string
  size: number
}

type Metadata = ExternalTrack & {
  premium: true
  upstreamUrl: string
}

type CatalogChoice =
  | NonNullable<ReturnType<typeof findCatalogTrackById>>
  | Metadata

type WikiPage = {
  pageid?: number
  title?: string
  imageinfo?: {
    url: string
    mime: string
    size: number
    extmetadata?: Record<string, { value: string }>
  }[]
}

export class CatalogError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message)
  }
}

const MAX_BYTES = 10 * 1024 * 1024
let retryAt = 0

async function request(
  url: string,
  headers: Record<string, string> = {},
  signal?: AbortSignal
) {
  if (Date.now() < retryAt) {
    throw new CatalogError(503, 'Wikimedia temporairement indisponible')
  }

  const timeout = AbortSignal.timeout(30000)

  const response = await fetch(url, {
    headers: {
      'User-Agent': 'MusicRoom42/1.0 (educational audio demonstration)',
      ...headers
    },
    redirect: 'error',
    signal: signal
      ? AbortSignal.any([signal, timeout])
      : timeout
  })

  if (response.status === 429 || response.status === 503) {
    const header = response.headers.get('Retry-After')

    const delay = header
      ? /^\d+$/.test(header)
        ? Number(header) * 1000
        : Date.parse(header) - Date.now()
      : 60000

    retryAt = Date.now() + Math.max(
      1000,
      Number.isFinite(delay) ? delay : 60000
    )
  }

  if (!response.ok && response.status !== 416) {
    await response.body?.cancel()
    throw new CatalogError(503, `Wikimedia HTTP ${response.status}`)
  }

  return response
}

function safeUrl(value: string) {
  const url = new URL(value)

  if (
    url.protocol !== 'https:' ||
    url.hostname !== 'upload.wikimedia.org' ||
    url.port ||
    url.username ||
    url.password ||
    !url.pathname.startsWith('/wikipedia/commons/')
  ) {
    throw new CatalogError(503, 'Source Wikimedia invalide')
  }

  url.search = ''
  url.hash = ''

  return url.toString()
}

function plain(value: string, maximum: number) {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maximum)
}

function parsePage(page: WikiPage): ExternalTrack | null {
  const info = page.imageinfo?.[0]
  const metadata = info?.extmetadata

  if (
    !page.pageid ||
    !page.title ||
    !info ||
    info.mime !== 'audio/wav' ||
    !Number.isSafeInteger(info.size) ||
    info.size <= 44 ||
    info.size > MAX_BYTES
  ) return null

  const license = metadata?.LicenseShortName?.value ?? ''

  // Limiter la demonstration aux licences sans obligation
  // complexe d'attribution.
  if (!/^(CC0(?: 1\.0)?|Public domain)$/i.test(license)) {
    return null
  }

  const title = plain(
    page.title.replace(/^File:/i, '')
      .replace(/\.wav$/i, '')
      .replace(/_/g, ' '),
    150
  )

  const artist = plain(
    metadata?.Artist?.value || 'Auteur non renseigne',
    120
  )

  if (title.length < 2 || artist.length < 2) return null

  return {
    id: `wikimedia-${page.pageid}`,
    title,
    artist,
    sourceUrl: `https://commons.wikimedia.org/?curid=${page.pageid}`,
    audioUrl: safeUrl(info.url),
    license,
    size: info.size
  }
}

async function query(extra: Record<string, string>) {
  const params = new URLSearchParams({
    action: 'query',
    prop: 'imageinfo',
    iiprop: 'url|mime|size|extmetadata',
    iiextmetadatafilter: 'LicenseShortName|Artist',
    format: 'json',
    formatversion: '2',
    ...extra
  })

  const response = await request(
    `https://commons.wikimedia.org/w/api.php?${params}`
  )

  const data = await response.json() as {
    error?: unknown
    query?: { pages?: WikiPage[] }
  }

  if (data.error) {
    throw new CatalogError(503, 'Recherche Wikimedia indisponible')
  }

  return (data.query?.pages ?? [])
    .map(page => {
      try {
        return parsePage(page)
      } catch {
        return null
      }
    })
    .filter((track): track is ExternalTrack => track !== null)
}

function catalogEntry(track: ExternalTrack): Metadata {
  return {
    ...track,
    premium: true,
    upstreamUrl: track.audioUrl,
    audioUrl: `/api/audio/${track.id}.wav`
  }
}

// Cache temporaire de metadonnees uniquement, en RAM.
const recent = new Map<string, {
  track: ExternalTrack
  expiresAt: number
}>()

export async function searchExternalTracks(value: string) {
  const q = value.trim()

  if (
    q.length < 2 ||
    q.length > 80 ||
    !/^[\p{L}\p{N} .'-]+$/u.test(q)
  ) {
    throw new CatalogError(400, 'Recherche invalide')
  }

  const tracks = await query({
    generator: 'search',
    gsrsearch: `${q} filemime:"audio/wav" filesize:1,10240`,
    gsrnamespace: '6',
    gsrlimit: '30'
  })

  for (const track of tracks) {
    recent.set(track.id, {
      track,
      expiresAt: Date.now() + 300000
    })
  }

  while (recent.size > 200) {
    const first = recent.keys().next()
    if (first.done) break
    recent.delete(first.value)
  }

  return tracks.map(track => ({
    id: track.id,
    title: track.title,
    artist: track.artist,
    premium: true,
    sourceUrl: track.sourceUrl,
    license: track.license,
    audioUrl: `/api/audio/${track.id}.wav`
  }))
}

export async function lookupCatalogId(
  id: unknown,
  db: Database = prisma
): Promise<CatalogChoice | null> {
  const local = findCatalogTrackById(id)
  if (local) return local

  if (
    typeof id !== 'string' ||
    !/^wikimedia-[0-9]{1,15}$/.test(id)
  ) return null

  const stored = await db.externalCatalogTrack.findUnique({
    where: { id }
  })

  return stored ? catalogEntry(stored) : null
}

export async function selectCatalogTrack(
  id: unknown,
  userId: string
): Promise<CatalogChoice | null> {
  const local = findCatalogTrackById(id)

  if (local) return local.premium ? null : local

  if (
    typeof id !== 'string' ||
    !/^wikimedia-[0-9]{1,15}$/.test(id)
  ) return null

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { subscription: true }
  })

  if (user?.subscription !== 'PREMIUM') {
    throw new CatalogError(403, 'Abonnement Premium requis')
  }

  const stored = await lookupCatalogId(id)
  if (stored) return stored

  const cached = recent.get(id)

  if (cached && cached.expiresAt > Date.now()) {
    return catalogEntry(cached.track)
  }

  const tracks = await query({
    pageids: id.slice('wikimedia-'.length)
  })

  const selected = tracks.find(track => track.id === id)

  return selected ? catalogEntry(selected) : null
}

export async function rememberCatalogTrack(
  db: Database,
  track: CatalogChoice
) {
  if (!('upstreamUrl' in track)) return

  const stored = await db.externalCatalogTrack.upsert({
    where: { id: track.id },
    update: {},
    create: {
      id: track.id,
      title: track.title,
      artist: track.artist,
      sourceUrl: track.sourceUrl,
      license: track.license,
      audioUrl: track.upstreamUrl,
      size: track.size
    }
  })

  if (
    stored.title !== track.title ||
    stored.artist !== track.artist
  ) {
    throw new CatalogError(409, 'Metadonnees modifiees, actualise le catalogue')
  }
}

export async function lookupTrack(
  item: {
    catalogTrackId?: string | null
    title: string
    artist: string
  },
  db: Database = prisma
): Promise<CatalogChoice | null> {
  if (item.catalogTrackId) {
    return lookupCatalogId(item.catalogTrackId, db)
  }

  // Compatibilite avec les anciens morceaux.
  return findCatalogTrack(item.title, item.artist) ?? null
}

export async function streamExternalAudio(
  track: CatalogChoice,
  range: string | undefined,
  res: Response
) {
  // Fixtures reservees au serveur de tests isole.
  // Aucun fichier externe dans le serveur normal.
  if (
    process.env.PORT === '3199' &&
    process.env.TEST_API_URL === 'http://127.0.0.1:3199' &&
    process.env.MUSIC_ROOM_EXTERNAL_AUDIO_DIR
  ) {
    res.sendFile(resolve(
      process.env.MUSIC_ROOM_EXTERNAL_AUDIO_DIR,
      `${track.id}.wav`
    ), { cacheControl: false })

    return
  }

  if (range && !/^bytes=(?:\d+-\d*|-\d+)$/.test(range)) {
    res.status(416).end()
    return
  }

  let url: string

  if ('upstreamUrl' in track) {
    url = safeUrl(track.upstreamUrl)
  } else {
    // Compatibilite temporaire avec les deux anciens titres.
    const title = externalAudioFiles[track.id]

    if (!title) {
      throw new CatalogError(404, 'Morceau externe introuvable')
    }

    const tracks = await query({ titles: title })

    if (!tracks[0]) {
      throw new CatalogError(503, 'Audio Wikimedia indisponible')
    }

    url = tracks[0].audioUrl
  }

  const controller = new AbortController()
  const abort = () => controller.abort()

  res.once('close', abort)

  try {
    const upstream = await request(
      url,
      range ? { Range: range } : {},
      controller.signal
    )

    if (upstream.status === 416) {
      const contentRange = upstream.headers.get('content-range')
      if (contentRange) res.set('Content-Range', contentRange)

      await upstream.body?.cancel()
      res.status(416).end()
      return
    }

    const mime = upstream.headers.get('content-type') ?? ''
    const length = Number(upstream.headers.get('content-length'))

    if (
      !/^audio\/(?:wav|x-wav|vnd\.wave)(?:;|$)/i.test(mime) ||
      length > MAX_BYTES ||
      !upstream.body
    ) {
      await upstream.body?.cancel()
      throw new CatalogError(503, 'Flux audio invalide')
    }

    res.status(upstream.status)
    res.set('Content-Type', 'audio/wav')
    res.set('Cache-Control', 'private, no-store')

    for (const name of [
      'content-length',
      'content-range',
      'accept-ranges'
    ]) {
      const value = upstream.headers.get(name)
      if (value) res.set(name, value)
    }

    if (res.req.method === 'HEAD') {
      await upstream.body.cancel()
      res.end()
      return
    }

    let total = 0

    const reader = upstream.body.getReader()

    async function* chunks() {
      try {
        while (true) {
          const result = await reader.read()
          if (result.done) break

          total += result.value.byteLength

          if (total > MAX_BYTES) {
            throw new Error('Flux audio trop volumineux')
          }

          yield Buffer.from(result.value)
        }
      } finally {
        await reader.cancel().catch(() => {})
      }
    }

    // Transmission progressive, aucun fichier ecrit.
    await pipeline(Readable.from(chunks()), res)
  } finally {
    controller.abort()
    res.off('close', abort)
  }
}
