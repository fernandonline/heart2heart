import { connectDB } from '@/../server/utils/mongoose';
import { User } from '@/../server/models/user';
import { Card } from '@/../server/models/card';
import { getPublicCardUrl, getPublicSiteOrigin } from '@/../server/utils/getPublicCardUrl';
import { enforceRateLimit } from '@/../server/utils/rateLimit';

export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event)
  await enforceRateLimit(event, {
    scope: 'cards:list:user',
    identity: user.id,
    limit: 60,
    windowMs: 60_000,
  })

  const config = useRuntimeConfig(event)
  const siteOrigin = getPublicSiteOrigin(config.public.siteUrl)
  
  await connectDB()
  
  const dbUser = await User.findOne({ googleId: user.id })
  
  if (!dbUser) {
    return []
  }
  
  const cards = await Card.find({ 
    userId: dbUser._id,
    active: true 
  }).sort({ createdAt: -1 })
  
  return cards.map(card => ({
    id: card._id,
    publicId: card.publicId,
    imageUrl: card.imageUrl,
    message: card.message,
    title: card.title,
    date: card.date,
    createdAt: card.createdAt,
    url: getPublicCardUrl(siteOrigin, card.publicId)
  }))
})