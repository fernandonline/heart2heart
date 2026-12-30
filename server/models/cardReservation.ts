import mongoose from 'mongoose'

const cardReservationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  expiresAt: { type: Date, required: true },
})

cardReservationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export const CardReservation = mongoose.models.CardReservation ||
  mongoose.model('CardReservation', cardReservationSchema)
