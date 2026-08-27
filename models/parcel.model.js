const mongoose = require('mongoose')

const STAGES = [
  'Order placed',
  'Picked up by courier',
  'Arrived at origin hub',
  'In transit',
  'Arrived at destination hub',
  'Out for delivery',
  'Delivered',
]

const timelineEntrySchema = new mongoose.Schema({
  stage: { type: String, required: true },
  note: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now },
  location: { type: String, default: '' },
})

const packageItemSchema = new mongoose.Schema({
  itemName: { type: String, required: true },
  weight: { type: String, required: true },
  quantity: { type: Number, required: true },
  images: [{ type: String }],
})

const personSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, default: '' },
  address: { type: String, default: '' },
  country: { type: String, default: '' },
})

const parcelSchema = new mongoose.Schema(
  {
    trackingNumber: {
      type: String, required: true, unique: true,
      uppercase: true, trim: true,
    },
    sender: { type: personSchema, required: true },
    recipient: { type: personSchema, required: true },
    origin: { type: String, required: true },
    destination: { type: String, required: true },
    currentLocation: { type: String, default: '' },
    estimatedDelivery: { type: Date, required: true },
    currentStageIndex: { type: Number, default: 0 },
    paused: { type: Boolean, default: false },
    pauseReason: { type: String, default: '' },
    packages: [packageItemSchema],
    timeline: [timelineEntrySchema],
  },
  { timestamps: true }
)

parcelSchema.statics.STAGES = STAGES

module.exports = mongoose.model('Parcel', parcelSchema)