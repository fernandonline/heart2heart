import { connectDB } from '@/../server/utils/mongoose';
import { User } from '@/../server/models/user';
import { Card } from '@/../server/models/card';
import { CardReservation } from '@/../server/models/cardReservation';
import { generatePublicId } from '@/../server/utils/generatePublicId';
import { getPublicCardUrl, getPublicSiteOrigin } from '@/../server/utils/getPublicCardUrl';
import { enforceRateLimit, getRateLimitClientIp } from '@/../server/utils/rateLimit';
import { withCardQuotaLock } from '@/../server/utils/cardQuota';

interface CreateCardBody {
  reservationId: string
  imageUrl: string
  title: string
  message: string
  date: Date
}

function invalidBody(): never {
  throw createError({
    statusCode: 400,
    message: 'Informe uma reserva, imagem do Cloudinary, título, mensagem e data válidos.'
  })
}

function validateCreateCardBody(body: unknown): CreateCardBody {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return invalidBody()
  }

  const input = body as Record<string, unknown>
  const reservationId = typeof input.reservationId === 'string' ? input.reservationId : ''
  const imageUrl = typeof input.imageUrl === 'string' ? input.imageUrl.trim() : ''
  const title = typeof input.title === 'string' ? input.title.trim() : ''
  const message = typeof input.message === 'string' ? input.message.trim() : ''
  const dateValue = typeof input.date === 'string' ? input.date : ''

  let parsedImageUrl: URL
  try {
    parsedImageUrl = new URL(imageUrl)
  } catch {
    return invalidBody()
  }

  const date = new Date(`${dateValue}T00:00:00.000Z`)
  if (
    !/^[\da-f]{24}$/i.test(reservationId) ||
    parsedImageUrl.protocol !== 'https:' ||
    parsedImageUrl.hostname !== 'res.cloudinary.com' ||
    imageUrl.length > 2048 ||
    !title ||
    title.length > 100 ||
    !message ||
    message.length > 5000 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dateValue) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== dateValue
  ) {
    return invalidBody()
  }

  return { reservationId, imageUrl, title, message, date }
}

function isPublicIdCollision(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('code' in error) || error.code !== 11000) {
    return false
  }

  return 'keyPattern' in error &&
    typeof error.keyPattern === 'object' &&
    error.keyPattern !== null &&
    'publicId' in error.keyPattern
}

export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event)
  const clientIp = getRateLimitClientIp(event)
  await enforceRateLimit(event, {
    scope: 'cards:create:ip',
    identity: clientIp,
    limit: 10,
    windowMs: 60_000,
  })
  await enforceRateLimit(event, {
    scope: 'cards:create:user',
    identity: user.id,
    limit: 5,
    windowMs: 60_000,
  })

  const body = validateCreateCardBody(await readBody<unknown>(event))
  const config = useRuntimeConfig(event)
  const siteOrigin = getPublicSiteOrigin(config.public.siteUrl)
  
  await connectDB()
  
  let dbUser = await User.findOne({ googleId: user.id })
  
  if (!dbUser) {
    dbUser = await User.create({
      googleId: user.id,
      email: user.email,
      name: user.name,
      urlPic: user.urlPic
    })
  }
  
  const { reservationId, ...cardBody } = body
  let card
  let cardUrl = ''
  for (let attempt = 0; attempt < 3; attempt++) {
    const publicId = generatePublicId()
    cardUrl = getPublicCardUrl(siteOrigin, publicId)

    try {
      card = await withCardQuotaLock(dbUser._id, async (session) => {
        const reservation = await CardReservation.findOne({
          _id: reservationId,
          userId: dbUser._id,
          expiresAt: { $gt: new Date() },
        }).session(session)

        if (!reservation) {
          throw createError({
            statusCode: 409,
            message: 'Sua reserva expirou ou foi cancelada. Volte ao painel e inicie novamente.',
          })
        }

        const [createdCard] = await Card.create([{
          userId: dbUser._id,
          ...cardBody,
          publicId,
          active: true,
        }], { session })

        await CardReservation.deleteOne({
          _id: reservation._id,
          userId: dbUser._id,
        }, { session })

        return createdCard
      })
      break
    } catch (error) {
      if (!isPublicIdCollision(error) || attempt === 2) {
        throw error
      }
    }
  }

  if (!card) {
    throw createError({
      statusCode: 500,
      message: 'Não foi possível gerar um identificador para o card.'
    })
  }
  
    return {
        success: true,
        card: {
            id: card._id,
            publicId: card.publicId,
            title: card.title,
            url: cardUrl
        }
    }
})