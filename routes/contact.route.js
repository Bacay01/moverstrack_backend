const nodemailer = require('nodemailer')
const express = require('express')
const router = express.Router()

const emailConfigured = !!(process.env.PRIVATEEMAIL_USER && process.env.PRIVATEEMAIL_PASS)
let transporter = null
if (emailConfigured) {
  transporter = nodemailer.createTransport({
    host: 'smtp.privateemail.com',
    port: 587,
    secure: false,
    requireTLS: true,
    auth: {
      user: process.env.PRIVATEEMAIL_USER,
      pass: process.env.PRIVATEEMAIL_PASS,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
  })
} else {
  console.warn('[contact] No email provider configured — contact form messages will be logged only, not emailed.')
}

router.post('/contact', async (req, res) => {
  try {
    const { name, email, phone, message } = req.body
    if (!name || !email || !message) {
      return res.status(400).json({ message: 'Name, email, and message are required.' })
    }
    if (!emailConfigured) {
      console.log('[contact] New message received (no email provider configured yet):', { name, email, phone, message })
      return res.status(200).json({ message: "Message received. We'll get back to you soon." })
    }
        await transporter.sendMail({
  from: '"moverstrack Website" <contact@moverstrack.com>',
  to: 'contact@moverstrack.com',
  replyTo: email,
  subject: `New contact form message from ${name}`,
  text: `Name: ${name}\nEmail: ${email}\nPhone: ${phone || 'Not provided'}\n\nMessage:\n${message}`,
})
console.log('[contact] Email sent successfully to contact@moverstrack.com')
    res.status(200).json({ message: 'Message sent successfully.' })
  } catch (err) {
    console.error('Contact form email error:', err)
    res.status(500).json({ message: 'Failed to send message', error: err.message })
  }
})

module.exports = router