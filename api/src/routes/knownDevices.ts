import { Router } from 'express'
import { prisma } from '../db.js'
import { requireAuth } from '../middleware/requireAuth.js'

export const knownDevicesRouter = Router()

const MAX_DEVICES = 50

const installationPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const selection = {
  installationId: true,
  platform: true,
  label: true,
  version: true,
  firstSeenAt: true,
  lastSeenAt: true
} as const

function validText(
  value: unknown,
  min: number,
  max: number
): value is string {
  return typeof value === 'string' &&
    value.trim().length >= min &&
    value.trim().length <= max &&
    !/[\u0000-\u001f\u007f]/u.test(value)
}

knownDevicesRouter.get(
  '/me/devices',
  requireAuth,
  async (_req, res) => {
    const userId: string = res.locals.userId

    try {
      const devices = await prisma.knownDevice.findMany({
        where: { userId },
        select: selection,
        orderBy: [
          { lastSeenAt: 'desc' },
          { id: 'desc' }
        ],
        take: MAX_DEVICES
      })

      res.json({ devices })
    } catch (error) {
      console.error('Known devices read:', error)

      res.status(500).json({
        error: 'Impossible de lire les appareils'
      })
    }
  }
)

knownDevicesRouter.put(
  '/me/devices/:installationId',
  requireAuth,
  async (req, res) => {
    const userId: string = res.locals.userId
    const installationId = req.params.installationId

    const {
      platform,
      label,
      version = ''
    } = req.body ?? {}

    if (
      typeof installationId !== 'string' ||
      !installationPattern.test(installationId) ||
      !['android', 'ios', 'web'].includes(platform) ||
      !validText(label, 1, 100) ||
      !validText(version, 0, 40)
    ) {
      res.status(400).json({
        error: 'Informations appareil invalides'
      })
      return
    }

    const normalizedId = installationId.toLowerCase()

    try {
      const device = await prisma.$transaction(async tx => {
        // Serialiser les inscriptions d'un meme compte.
        await tx.$queryRaw`
          SELECT id FROM "User"
          WHERE id = ${userId}
          FOR UPDATE
        `

        const data = {
          platform,
          label: label.trim(),
          version: version.trim(),
          lastSeenAt: new Date()
        }

        const device = await tx.knownDevice.upsert({
          where: {
            userId_installationId: {
              userId,
              installationId: normalizedId
            }
          },
          create: {
            userId,
            installationId: normalizedId,
            ...data
          },
          update: data,
          select: selection
        })

        // Conserver au maximum les 50 derniers appareils.
        const obsolete = await tx.knownDevice.findMany({
          where: { userId },
          orderBy: [
            { lastSeenAt: 'desc' },
            { id: 'desc' }
          ],
          skip: MAX_DEVICES,
          select: { id: true }
        })

        if (obsolete.length > 0) {
          await tx.knownDevice.deleteMany({
            where: {
              userId,
              id: {
                in: obsolete.map(row => row.id)
              }
            }
          })
        }

        return device
      })

      res.json({ device })
    } catch (error) {
      console.error('Known device registration:', error)

      res.status(500).json({
        error: 'Impossible d’enregistrer cet appareil'
      })
    }
  }
)
