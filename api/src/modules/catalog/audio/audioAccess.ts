import {
  createHmac,
  timingSafeEqual
} from 'node:crypto'

function signature(
  itemId: string,
  trackId: string
): string {
  const secret = process.env.JWT_SECRET

  if (!secret) {
    throw new Error('JWT_SECRET manquant')
  }

  return createHmac('sha256', secret)
    .update(`music-room:audio:${itemId}:${trackId}`)
    .digest('hex')
}

export function sessionAudioUrl(
  itemId: string,
  trackId: string
): string {
  const params = new URLSearchParams({
    item: itemId,
    signature: signature(itemId, trackId)
  })

  return `/api/audio/${trackId}.wav?${params}`
}

export function validAudioSignature(
  itemId: string,
  trackId: string,
  provided: string
): boolean {
  if (!/^[0-9a-f]{64}$/.test(provided)) {
    return false
  }

  return timingSafeEqual(
    Buffer.from(provided, 'hex'),
    Buffer.from(signature(itemId, trackId), 'hex')
  )
}
