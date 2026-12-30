import { createHmac } from 'node:crypto'
import { isIP } from 'node:net'
import { getRequestIP, setResponseHeader, type H3Event } from 'h3'
import { RateLimit } from '@/../server/models/rateLimit'
import { connectDB } from '@/../server/utils/mongoose'

interface RateLimitOptions {
  scope: string
  identity: string
  limit: number
  windowMs: number
}

let indexesReady: Promise<void> | undefined

async function ensureIndexes() {
  if (!indexesReady) {
    indexesReady = RateLimit.createIndexes().then(() => undefined)
  }

  try {
    await indexesReady
  } catch (error) {
    indexesReady = undefined
    throw error
  }
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
}

export function getRateLimitClientIp(event: H3Event): string {
  const { rateLimit } = useRuntimeConfig(event)
  const ip = getRequestIP(event, {
    xForwardedFor: rateLimit.trustProxyHeaders,
  })

  if (!ip || !isIP(ip)) {
    throw createError({
      statusCode: 503,
      message: 'Não foi possível verificar a origem da solicitação.',
    })
  }

  return ip
}

export async function enforceRateLimit(
  event: H3Event,
  { scope, identity, limit, windowMs }: RateLimitOptions,
): Promise<void> {
  const { appSecret } = useRuntimeConfig(event)
  if (!appSecret) {
    throw createError({
      statusCode: 503,
      message: 'A proteção temporária está indisponível.',
    })
  }

  const now = Date.now()
  const windowStart = Math.floor(now / windowMs) * windowMs
  const key = `${scope}:${createHmac('sha256', appSecret)
    .update(`${identity}:${windowStart}`)
    .digest('hex')}`
  const expiresAt = new Date(windowStart + windowMs * 2)

  await connectDB()
  await ensureIndexes()

  let counter
  try {
    counter = await RateLimit.findOneAndUpdate(
      { key, count: { $lt: limit } },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, new: true },
    ).select('count').lean()
  } catch (error) {
    if (!isDuplicateKeyError(error)) {
      throw error
    }

    counter = await RateLimit.findOneAndUpdate(
      { key, count: { $lt: limit } },
      { $inc: { count: 1 } },
      { new: true },
    ).select('count').lean()
  }

  if (counter) {
    return
  }

  const retryAfter = Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000))
  setResponseHeader(event, 'Retry-After', String(retryAfter))
  throw createError({
    statusCode: 429,
    message: 'Muitas solicitações. Tente novamente em instantes.',
  })
}
