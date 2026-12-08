import { Router } from 'express'
import { fileURLToPath } from 'node:url'
import { prisma } from '../db.js'
import {
  lookupCatalogId, streamExternalAudio
} from '../services/externalAudio.js'
import {
  resolveAuthenticatedUser
} from '../services/authenticatedUser.js'
import {
  validAudioSignature
} from '../services/audioAccess.js'

export const audioRouter = Router()

const audioRoot = fileURLToPath(
  new URL('../../audio/', import.meta.url)
)

const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

audioRouter.get('/:filename', async (req, res) => {
  try {
    const match = /^([a-z0-9-]{1,80})\.wav$/.exec(
      req.params.filename
    )

    const track = match
      ? await lookupCatalogId(match[1])
      : null

    if (!track) {
      res.status(404).json({ error: 'Morceau introuvable' })
      return
    }

    if (track.premium) {
      res.set('Cache-Control', 'private, no-store')

      let allowed = false

      // Acces direct reserve aux abonnes Premium.
      const authorization = req.headers.authorization

      if (authorization?.startsWith('Bearer ')) {
        const userId = await resolveAuthenticatedUser(
          authorization.slice(7)
        ).catch(() => null)

        if (userId) {
          const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { subscription: true }
          })

          allowed = user?.subscription === 'PREMIUM'
        }
      }

      // Une session peut continuer a diffuser un morceau
      // Premium deja accepte, meme apres un desabonnement.
      const itemId = req.query.item
      const signed = req.query.signature

      if (
        !allowed &&
        typeof itemId === 'string' &&
        uuid.test(itemId) &&
        typeof signed === 'string' &&
        validAudioSignature(itemId, track.id, signed)
      ) {
        const item = await prisma.musicSessionItem.findUnique({
          where: { id: itemId },
          select: {
            catalogTrackId: true,
            title: true,
            artist: true,
            position: true,
            session: {
              select: {
                state: true,
                currentIndex: true,
                event: {
                  select: {
                    startsAt: true,
                    endsAt: true
                  }
                }
              }
            }
          }
        })

        const now = new Date()

        allowed = Boolean(
          item &&
          (
            item.catalogTrackId
              ? item.catalogTrackId === track.id
              : item.title.toLowerCase() === track.title.toLowerCase() &&
                item.artist.toLowerCase() === track.artist.toLowerCase()
          ) &&
          item.position === item.session.currentIndex &&
          item.session.state !== 'STOPPED' &&
          item.session.event.startsAt <= now &&
          now < item.session.event.endsAt
        )
      }

      if (!allowed) {
        res.status(403).json({
          error: 'Acces Premium requis'
        })
        return
      }
    }

    if (track.id.startsWith('wikimedia-')) {
      try {
        await streamExternalAudio(
          track,
          req.headers.range,
          res
        )
      } catch (error) {
        console.error('Audio Wikimedia:', error)

        if (res.headersSent) {
          res.destroy()
        } else {
          res.status(503).json({
            error: 'Audio Wikimedia temporairement indisponible'
          })
        }
      }

      return
    }

    // Le nom provient exclusivement du catalogue.
    // sendFile conserve le support des requetes Range.
    res.sendFile(`${track.id}.wav`, {
      root: audioRoot,
      cacheControl: !track.premium,
      dotfiles: 'deny'
    })
  } catch (error) {
    console.error('Audio access:', error)

    res.status(500).json({
      error: 'Audio indisponible'
    })
  }
})
