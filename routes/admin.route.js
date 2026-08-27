const express = require('express')
const router = express.Router()
const Parcel = require('../models/parcel.model')
const multer = require('multer')
const cloudinary = require('cloudinary').v2
const { CloudinaryStorage } = require('multer-storage-cloudinary')

// Cloudinary config
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

// Multer storage using Cloud inary
const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'moverstrack',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
  },
})
const upload = multer({ storage })

// GET all parcels
router.get('/parcels', async (req, res) => {
  try {
    const parcels = await Parcel.find().sort({ createdAt: -1 })
    res.json(parcels)
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message })
  }
})

// POST create parcel
router.post('/parcels', async (req, res) => {
  try {
    const {
      trackingNumber, origin, destination, estimatedDelivery,
      sender, recipient, packages, currentLocation
    } = req.body

    if (!trackingNumber || !origin || !destination || !estimatedDelivery || !sender || !recipient) {
      return res.status(400).json({ message: 'All fields are required.' })
    }
    if (!sender.name || !sender.name.trim()) {
      return res.status(400).json({ message: 'Sender name is required.' })
    }
    if (!recipient.name || !recipient.name.trim()) {
      return res.status(400).json({ message: 'Recipient name is required.' })
    }

    const parcel = new Parcel({
      trackingNumber,
      sender,
      recipient,
      origin,
      destination,
      currentLocation: currentLocation || origin,
      estimatedDelivery,
      packages: packages || [],
      currentStageIndex: 0,
      paused: false,
      timeline: [
        {
          stage: Parcel.STAGES[0],
          note: 'Parcel registered in system',
          timestamp: new Date(),
          location: currentLocation || origin,
        },
      ],
    })

    await parcel.save()
    res.status(201).json(parcel)
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Tracking number already exists.' })
    }
    res.status(500).json({ message: 'Server error', error: err.message })
  }
})

// PATCH push to next stage with custom date/time and location
router.patch('/parcels/:id/next', async (req, res) => {
  try {
    const parcel = await Parcel.findById(req.params.id)
    if (!parcel) return res.status(404).json({ message: 'Parcel not found.' })

    if (parcel.paused) {
      return res.status(400).json({ message: 'Parcel is paused. Unpause it first.' })
    }
    if (parcel.currentStageIndex >= Parcel.STAGES.length - 1) {
      return res.status(400).json({ message: 'Parcel is already at final stage.' })
    }

    parcel.currentStageIndex += 1
    const newStage = Parcel.STAGES[parcel.currentStageIndex]
    const customTimestamp = req.body.timestamp ? new Date(req.body.timestamp) : new Date()
    const location = req.body.location || parcel.destination

    parcel.currentLocation = location
    parcel.timeline.push({
      stage: newStage,
      note: req.body.note || '',
      timestamp: customTimestamp,
      location,
    })

    await parcel.save()
    res.json(parcel)
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message })
  }
})

// PATCH pause/unpause
router.patch('/parcels/:id/pause', async (req, res) => {
  try {
    const parcel = await Parcel.findById(req.params.id)
    if (!parcel) return res.status(404).json({ message: 'Parcel not found.' })

    parcel.paused = !parcel.paused
    parcel.pauseReason = parcel.paused ? (req.body.reason || '') : ''
    await parcel.save()
    res.json({ paused: parcel.paused, pauseReason: parcel.pauseReason })
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message })
  }
})

// POST upload package images
// POST upload package images
router.post('/parcels/:id/images', (req, res) => {
  upload.array('images', 5)(req, res, async (uploadErr) => {
    if (uploadErr) {
      console.error('Cloudinary/multer upload error:', uploadErr)
      return res.status(500).json({
        message: 'Image upload failed.',
        error: uploadErr.message || JSON.stringify(uploadErr),
      })
    }

    try {
      const parcel = await Parcel.findById(req.params.id)
      if (!parcel) return res.status(404).json({ message: 'Parcel not found.' })

      const urls = req.files.map((f) => f.path)
      const pkgIndex = req.body.packageIndex || 0

      if (parcel.packages[pkgIndex]) {
        parcel.packages[pkgIndex].images.push(...urls)
      }

      await parcel.save()
      res.json({ images: urls })
    } catch (err) {
      res.status(500).json({ message: 'Server error', error: err.message })
    }
  })
})

// DELETE parcel
router.delete('/parcels/:id', async (req, res) => {
  try {
    await Parcel.findByIdAndDelete(req.params.id)
    res.json({ message: 'Parcel deleted.' })
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message })
  }
})

module.exports = router