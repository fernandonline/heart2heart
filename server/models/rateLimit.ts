import mongoose from 'mongoose'

export interface RateLimitRecord {
  key: string
  count: number
  expiresAt: Date
}

const rateLimitSchema = new mongoose.Schema<RateLimitRecord>({
  key: { type: String, required: true },
  count: { type: Number, required: true, min: 1 },
  expiresAt: { type: Date, required: true },
}, {
  versionKey: false,
})

rateLimitSchema.index({ key: 1 }, { unique: true })
rateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

const existingRateLimitModel = mongoose.models.RateLimit as mongoose.Model<RateLimitRecord> | undefined

export const RateLimit = existingRateLimitModel ??
  mongoose.model<RateLimitRecord>('RateLimit', rateLimitSchema)
