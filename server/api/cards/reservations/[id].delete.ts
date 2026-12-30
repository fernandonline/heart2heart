import { CardReservation } from '@/../server/models/cardReservation'
import { User } from '@/../server/models/user'
import { connectDB } from '@/../server/utils/mongoose'
import { withCardQuotaLock } from '@/../server/utils/cardQuota'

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
    return { success: true }
  }

  await withCardQuotaLock(dbUser._id, async (session) => {
    await CardReservation.deleteOne({
      _id: reservationId,
      userId: dbUser._id,
    }, { session })
  })

  return { success: true }
})
