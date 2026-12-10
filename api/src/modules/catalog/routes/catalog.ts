import type { Prisma } from '@prisma/client'
import {
  findCatalogTrack,
  findCatalogTrackById,
  externalAudioFiles
} from '../services/musicCatalog.js'
import {
  CatalogError, searchExternalTracks
} from '../services/externalAudio.js'
import { Router } from 'express'
import { requireAuth } from '../../auth/middleware/requireAuth.js'
import { prisma } from '../../../shared/db.js'
import { availableCatalog } from '../services/musicCatalog.js'

export { musicCatalog } from '../services/musicCatalog.js'

export const catalogRouter = Router()

catalogRouter.get('/', requireAuth, async (_req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: res.locals.userId },
      select: { subscription: true }
    })

    if (!user) {
      res.status(401).json({ error: 'Compte introuvable' })
      return
    }

    res.json({
      userId: res.locals.userId,
      subscription: user.subscription,
      tracks: availableCatalog(user.subscription)
    })
  } catch (error) {
    console.error('Catalog API:', error)
    res.status(500).json({
      error: 'Catalogue indisponible'
    })
  }
})


// Recherche dynamique reservee aux abonnes Premium.
catalogRouter.get('/search', requireAuth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: res.locals.userId },
      select: { subscription: true }
    })

    if (user?.subscription !== 'PREMIUM') {
      res.status(403).json({ error: 'Abonnement Premium requis' })
      return
    }

    if (typeof req.query.q !== 'string') {
      res.status(400).json({ error: 'Recherche obligatoire' })
      return
    }

    res.json({
      tracks: await searchExternalTracks(req.query.q)
    })
  } catch (error) {
    const status = error instanceof CatalogError
      ? error.status : 503

    res.status(status).json({
      error: error instanceof CatalogError
        ? error.message
        : 'Recherche Wikimedia indisponible'
    })
  }
})


// Bibliotheque de metadonnees, jamais de fichiers audio.
catalogRouter.get('/library', requireAuth, async (_req, res) => {
  const userId: string = res.locals.userId

  try {
    const membership: Prisma.EventWhereInput = {
      OR: [
        { organizerId: userId },
        {
          invitations: {
            some: { userId, status: 'ACCEPTED' }
          }
        }
      ]
    }

    const result = await prisma.$transaction(async tx => {
      const account = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: { subscription: true }
      })

      const proposed = await tx.eventTrack.findMany({
        where: { event: membership },
        select: {
          catalogTrackId: true,
          title: true,
          artist: true,
          eventId: true
        }
      })

      const items = await tx.playlistItem.findMany({
        where: {
          playlist: {
            OR: [
              { event: membership },
              {
                ownerId: userId,
                event: {
                  OR: [
                    { visibility: 'PUBLIC' },
                    membership
                  ]
                }
              }
            ]
          }
        },
        select: {
          catalogTrackId: true,
          title: true,
          artist: true,
          playlistId: true,
          playlist: {
            select: { eventId: true }
          }
        }
      })

      const ids = [...new Set(
        [...proposed, ...items]
          .map(item => item.catalogTrackId)
          .filter((id): id is string => Boolean(id))
      )]

      const external = await tx.externalCatalogTrack.findMany({
        where: { id: { in: ids } },
        select: {
          id: true,
          title: true,
          artist: true,
          sourceUrl: true,
          license: true
        }
      })

      const metadata = new Map(
        external.map(track => [track.id, track])
      )

      type Entry = {
        id: string
        title: string
        artist: string
        premium: boolean
        sourceUrl?: string
        license?: string
        eventIds: string[]
        playlistIds: string[]
      }

      const library = new Map<string, Entry>()

      function add(
        item: {
          catalogTrackId: string | null
          title: string
          artist: string
        },
        eventId: string,
        playlistId?: string
      ) {
        const track = item.catalogTrackId
          ? findCatalogTrackById(item.catalogTrackId)
          : findCatalogTrack(item.title, item.artist)

        const remote = item.catalogTrackId
          ? metadata.get(item.catalogTrackId)
          : undefined

        if (!track && !remote) return

        const id = remote?.id ?? track!.id

        let entry = library.get(id)

        if (!entry) {
          const legacy = externalAudioFiles[id]

          entry = {
            id,
            title: remote?.title ?? track!.title,
            artist: remote?.artist ?? track!.artist,
            premium: remote ? true : Boolean(track?.premium),
            ...(remote ? {
              sourceUrl: remote.sourceUrl,
              license: remote.license
            } : legacy ? {
              sourceUrl: 'https://commons.wikimedia.org/wiki/' +
                encodeURIComponent(legacy.replace(/ /g, '_')),
              license: 'CC0'
            } : {}),
            eventIds: [],
            playlistIds: []
          }

          library.set(id, entry)
        }

        if (!entry.eventIds.includes(eventId)) {
          entry.eventIds.push(eventId)
        }

        if (
          playlistId &&
          !entry.playlistIds.includes(playlistId)
        ) {
          entry.playlistIds.push(playlistId)
        }
      }

      for (const item of proposed) {
        add(item, item.eventId)
      }

      for (const item of items) {
        add(item, item.playlist.eventId, item.playlistId)
      }

      return {
        userId,
        subscription: account.subscription,
        tracks: [...library.values()]
      }
    }, {
      isolationLevel: 'RepeatableRead'
    })

    res.set('Cache-Control', 'private, no-store')
    res.json(result)
  } catch (error) {
    console.error('Music library:', error)

    res.status(500).json({
      error: 'Bibliothèque indisponible'
    })
  }
})
