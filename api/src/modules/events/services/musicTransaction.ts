import type { Prisma } from '@prisma/client'
import { prisma } from '../../../shared/db.js'

export function musicTransaction<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  return prisma.$transaction(operation, {
    maxWait: 5000,
    timeout: 10000
  })
}
