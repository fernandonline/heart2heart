import { connectDB } from '@/../server/utils/mongoose'
import { Card } from '@/../server/models/card'
import { enforceRateLimit, getRateLimitClientIp } from '@/../server/utils/rateLimit'

export default defineEventHandler(async (event) => {
  const publicId = getRouterParam(event, 'publicId') || event.context.params?.publicId || getRouterParam(event, 'id');
  
  if (!publicId) {
    throw createError({
      statusCode: 400,
      message: 'ID do card não fornecido'
    })
  }

  await enforceRateLimit(event, {
    scope: 'cards:public:ip',
    identity: getRateLimitClientIp(event),
    limit: 120,
    windowMs: 60_000,
  })

  await connectDB()
  
  const card = await Card.findOne({ 
    publicId,
    active: true 
  })
  
  if (!card) {
    throw createError({
      statusCode: 404,
      message: 'Card não encontrado'
    })
  }

  const response = {
    imageUrl: card.imageUrl,
    title: card.title,
    date: card.date,
    message: card.message,
  }
  return response;
})