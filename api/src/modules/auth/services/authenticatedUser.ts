import { prisma } from '../../../shared/db.js'
import { verifySession } from './session.js'

// Verification commune aux transports HTTP et Socket.IO.
export async function resolveAuthenticatedUser(
  token: string
): Promise<string | null> {
  const session = verifySession(token)

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      tokenVersion: true,
      emailVerifiedAt: true
    }
  })

  if (
    !user ||
    !user.emailVerifiedAt ||
    user.tokenVersion !== session.tokenVersion
  ) {
    return null
  }

  return user.id
}
