import { createHmac } from 'node:crypto'
import { isIP } from 'node:net'
import { getRequestHeader, getRequestHost, setResponseHeader, type H3Event } from 'h3'
import { RateLimit, type RateLimitRecord } from '@/../server/models/rateLimit'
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
  const contextAddress = event.context.clientAddress
  const socketAddress = event.node.req.socket.remoteAddress
  const directAddress = typeof contextAddress === 'string' && contextAddress
    ? contextAddress
    : socketAddress

  if (!directAddress && isLocalDevelopmentHost(event)) {
    return '127.0.0.1'
  }

  if (!directAddress || !isIP(directAddress)) {
    throw createError({
      statusCode: 503,
      message: 'Não foi possível verificar a origem da solicitação.',
    })
  }

  const normalizedDirectAddress = normalizeIp(directAddress)
  if (typeof contextAddress === 'string' && contextAddress) {
    return normalizedDirectAddress
  }

  if (!rateLimit.trustProxyHeaders || !socketAddress) {
    return normalizedDirectAddress
  }

  const trustedProxyAddresses = getTrustedProxyAddresses()
  if (!trustedProxyAddresses.has(normalizedDirectAddress)) {
    return normalizedDirectAddress
  }

  const forwardedFor = getRequestHeader(event, 'x-forwarded-for')
  if (!forwardedFor) {
    return normalizedDirectAddress
  }

  const forwardedAddresses = forwardedFor.split(',').map((address) => address.trim())
  if (forwardedAddresses.some((address) => !isIP(address))) {
    return normalizedDirectAddress
  }

  const addressChain = [...forwardedAddresses.map(normalizeIp), normalizedDirectAddress]
  let clientAddressIndex = addressChain.length - 1

  while (clientAddressIndex > 0) {
    const address = addressChain[clientAddressIndex]
    if (!address || !trustedProxyAddresses.has(address)) {
      break
    }

    clientAddressIndex--
  }

  return addressChain[clientAddressIndex] ?? normalizedDirectAddress
}

function normalizeIp(ip: string): string {
  const normalizedIp = ip.toLowerCase()
  if (normalizedIp.startsWith('::ffff:') && isIP(normalizedIp.slice(7)) === 4) {
    return normalizedIp.slice(7)
  }

  return normalizedIp
}

function getTrustedProxyAddresses(): Set<string> {
  const addresses = process.env.NUXT_RATE_LIMIT_TRUSTED_PROXY_IPS || ''
  return new Set(
    addresses
      .split(',')
      .map((address) => address.trim())
      .filter((address) => isIP(address))
      .map(normalizeIp),
  )
}

function isLocalDevelopmentHost(event: H3Event): boolean {
  if (process.env.NODE_ENV !== 'development') {
    return false
  }

  try {
    const hostname = new URL(`http://${getRequestHost(event, { xForwardedHost: false })}`)
      .hostname
      .replace(/^\[|\]$/g, '')
      .toLowerCase()

    return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1'
  } catch {
    return false
  }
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

  let counter: Pick<RateLimitRecord, 'count'> | null
  try {
    counter = await RateLimit.findOneAndUpdate(
      { key, count: { $lt: limit } },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, returnDocument: 'after' },
    ).select('count').lean()
  } catch (error) {
    if (!isDuplicateKeyError(error)) {
      throw error
    }

    counter = await RateLimit.findOneAndUpdate(
      { key, count: { $lt: limit } },
      { $inc: { count: 1 } },
      { returnDocument: 'after' },
    ).select('count').lean()
  }

  if (counter) {
    return
  }

  const retryAfter = Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000))
  setResponseHeader(event, 'Retry-After', retryAfter)
  throw createError({
    statusCode: 429,
    message: 'Muitas solicitações. Tente novamente em instantes.',
  })
}
