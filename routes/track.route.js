const express = require('express')
const router = express.Router()
const Parcel = require('../models/parcel.model')

router.get('/:trackingNumber', async (req, res) => {
  try {
    const parcel = await Parcel.findOne({
      trackingNumber: req.params.trackingNumber.toUpperCase(),
    })

    if (!parcel) {
      return res.status(404).json({ message: 'Tracking number not found.' })
    }

    res.json({
      trackingNumber: parcel.trackingNumber,
      sender: parcel.sender,
      recipient: parcel.recipient,
      origin: parcel.origin,
      destination: parcel.destination,
      currentLocation: parcel.currentLocation,
      estimatedDelivery: parcel.estimatedDelivery,
      currentStage: Parcel.STAGES[parcel.currentStageIndex],
      currentStageIndex: parcel.currentStageIndex,
      totalStages: Parcel.STAGES.length,
      stages: Parcel.STAGES,
      paused: parcel.paused,
      pauseReason: parcel.pauseReason,
      packages: parcel.packages,
      timeline: parcel.timeline,
      createdAt: parcel.createdAt,
    })
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message })
  }
})

module.exports = router