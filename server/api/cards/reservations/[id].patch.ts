import { CardReservation } from '@/../server/models/cardReservation'
import { User } from '@/../server/models/user'
import { connectDB } from '@/../server/utils/mongoose'
import {
  CARD_RESERVATION_TTL_MS,
  withCardQuotaLock,
} from '@/../server/utils/cardQuota'

export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event)
  const reservationId = getRouterParam(event, 'id')

  if (!reservationId || !/^[\da-f]{24}$/i.test(reservationId)) {
    throw createError({
      statusCode: 400,
      message: 'ID da reserva inválido.',
    })
  }

  await connectDB()
  const dbUser = await User.findOne({ googleId: user.id }).select('_id')
  if (!dbUser) {
    throw createError({
      statusCode: 404,
      message: 'Usuário não encontrado.',
    })
  }

  const expiresAt = await withCardQuotaLock(dbUser._id, async (session) => {
    const now = new Date()
    const reservation = await CardReservation.findOneAndUpdate(
      {
        _id: reservationId,
        userId: dbUser._id,
        expiresAt: { $gt: now },
      },
      { $set: { expiresAt: new Date(now.getTime() + CARD_RESERVATION_TTL_MS) } },
      { new: true, session },
    ).select('expiresAt')

    if (!reservation) {
      throw createError({
        statusCode: 410,
        message: 'A reserva expirou. Volte ao painel para iniciar novamente.',
      })
    }

    return reservation.expiresAt
  })

  return { expiresAt: expiresAt.toISOString() }
})
