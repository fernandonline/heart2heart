import { Card } from '@/../server/models/card'
import { CardReservation } from '@/../server/models/cardReservation'
import { User } from '@/../server/models/user'
import { connectDB } from '@/../server/utils/mongoose'
import { enforceRateLimit } from '@/../server/utils/rateLimit'
import {
  CARD_RESERVATION_TTL_MS,
  ensureCardReservationIndexes,
  getActiveCardLimit,
  withCardQuotaLock,
} from '@/../server/utils/cardQuota'

export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event)
  await enforceRateLimit(event, {
    scope: 'cards:reserve:user',
    identity: user.id,
    limit: 10,
    windowMs: 60_000,
  })

  await connectDB()
  await ensureCardReservationIndexes()

  const dbUser = await User.findOneAndUpdate(
    { googleId: user.id },
    {
      $setOnInsert: {
        email: user.email,
        name: user.name,
        urlPic: user.urlPic,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  )
  const limit = getActiveCardLimit(event)

  const reservation = await withCardQuotaLock(dbUser._id, async (session) => {
    const now = new Date()
    const activeCards = await Card.countDocuments({
      userId: dbUser._id,
      active: true,
    }).session(session)
    const pendingReservations = await CardReservation.countDocuments({
      userId: dbUser._id,
      expiresAt: { $gt: now },
    }).session(session)

    if (activeCards + pendingReservations >= limit) {
      throw createError({
        statusCode: 409,
        message: `Você já tem o limite de ${limit} cards ativos. Remova um card para criar outro.`,
      })
    }

    return CardReservation.create({
      userId: dbUser._id,
      expiresAt: new Date(now.getTime() + CARD_RESERVATION_TTL_MS),
    }, { session })
  })

  return {
    id: reservation._id.toString(),
    expiresAt: reservation.expiresAt.toISOString(),
  }
})
