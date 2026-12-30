import mongoose from 'mongoose'
import type { Types } from 'mongoose'
import { CardReservation } from '@/../server/models/cardReservation'
import { User } from '@/../server/models/user'

export const CARD_RESERVATION_TTL_MS = 30 * 60 * 1000

let indexesReady: Promise<void> | undefined

export function getActiveCardLimit(event: Parameters<typeof useRuntimeConfig>[0]): number {
  const limit = Number(useRuntimeConfig(event).cardQuota.activePerUser)
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw createError({
      statusCode: 500,
      message: 'O limite de cards por usuário está configurado incorretamente.',
    })
  }

  return limit
}

export async function ensureCardReservationIndexes(): Promise<void> {
  if (!indexesReady) {
    indexesReady = CardReservation.createIndexes().then(() => undefined)
  }

  try {
    await indexesReady
  } catch (error) {
    indexesReady = undefined
    throw error
  }
}

export async function withCardQuotaLock<T>(
  userId: Types.ObjectId,
  operation: (session: mongoose.ClientSession) => Promise<T>,
): Promise<T> {
  const session = await mongoose.startSession()
  let result!: T

  try {
    await session.withTransaction(async () => {
      const lock = await User.updateOne(
        { _id: userId },
        { $inc: { cardQuotaRevision: 1 } },
        { session, timestamps: false },
      )
      if (lock.matchedCount !== 1) {
        throw createError({
          statusCode: 404,
          message: 'Usuário não encontrado.',
        })
      }

      result = await operation(session)
    })
  } finally {
    await session.endSession()
  }

  return result
}
