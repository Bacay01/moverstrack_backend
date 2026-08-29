require('dotenv').config()
const express = require('express')
const cors = require('cors')
const mongoose = require('mongoose')

const adminRoutes = require('./routes/admin.route')
const trackRoutes = require('./routes/track.route')
const contactRoutes = require('./routes/contact.route')

const app = express()

app.use(cors({
  origin: [
    'https://moverstrack-production.up.railway.app',
  'https://moverstrack.com',
  'https://www.moverstrack.com',
  'http://localhost:5173'
  ],
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))
app.use(express.json())

const jwt = require('jsonwebtoken')

// Admin login — checks the password on the server, never ships it to the browser
app.post('/api/admin/login', (req, res) => {
  const { password } = req.body
  if (!password || password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ message: 'Incorrect password.' })
  }
  const token = jwt.sign({ role: 'admin' }, process.env.ADMIN_SECRET, { expiresIn: '12h' })
  res.json({ token })
})

// Admin protection middleware — verifies the short-lived token instead of a static shared secret
app.use('/api/admin', (req, res, next) => {
  const authHeader = req.headers['authorization'] || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null
  if (!token) {
    return res.status(401).json({ message: 'Missing admin token.' })
  }
  try {
    jwt.verify(token, process.env.ADMIN_SECRET)
    next()
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired admin token.' })
  }
})

app.use('/api/admin', adminRoutes)
app.use('/api/track', trackRoutes)
app.use('/api', contactRoutes)

app.get('/', (req, res) => res.json({ status: 'MoversTrack Delivery API running' }))

const PORT = process.env.PORT || 5001

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected')
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`))
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message)
    process.exit(1)
  })