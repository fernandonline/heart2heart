import mongoose from 'mongoose'

const rateLimitSchema = new mongoose.Schema({
  key: { type: String, required: true },
  count: { type: Number, required: true, min: 1 },
  expiresAt: { type: Date, required: true },
}, {
  versionKey: false,
})

rateLimitSchema.index({ key: 1 }, { unique: true })
rateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export const RateLimit = mongoose.models.RateLimit || mongoose.model('RateLimit', rateLimitSchema)
