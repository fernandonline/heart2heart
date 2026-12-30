import mongoose from 'mongoose'

export interface UserRecord {
  googleId: string
  email: string
  name: string
  urlPic?: string
  cardQuotaRevision?: number
}

const userSchema = new mongoose.Schema<UserRecord>({
  googleId: { type: String, required: true, unique: true },
  email: { type: String, required: true },
  name: { type: String, required: true },
  urlPic: { type: String },
  cardQuotaRevision: { type: Number, default: 0 },
}, {
  timestamps: true
})

const existingUserModel = mongoose.models.User as mongoose.Model<UserRecord> | undefined

export const User = existingUserModel ?? mongoose.model<UserRecord>('User', userSchema)