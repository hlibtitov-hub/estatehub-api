const crypto = require('crypto')
const User   = require('../models/User')
const { sendEmail, verifyEmailTemplate } = require('../utils/email')

// Called after register — sends verification email
const sendVerificationEmail = async (user) => {
  const token    = crypto.randomBytes(32).toString('hex')
  user.verifyEmailToken = token
  await user.save({ validateBeforeSave: false })

  const FRONTEND  = process.env.FRONTEND_URL || 'http://localhost:3000'
  const verifyUrl = `${FRONTEND}/verify-email/${token}`

  if (!process.env.SMTP_USER) {
    console.log(`[DEV] Email verify URL: ${verifyUrl}`)
    return { devLink: verifyUrl }
  }

  await sendEmail({
    to:      user.email,
    subject: 'Confirm your EstateHub email',
    html:    verifyEmailTemplate(verifyUrl, user.name),
  })

  return {}
}

// GET /api/auth/verify-email/:token
const verifyEmail = async (req, res) => {
  try {
    const user = await User.findOne({ verifyEmailToken: req.params.token })
    if (!user) return res.status(400).json({ message: 'Invalid or expired verification link.' })

    user.isVerified       = true
    user.verifyEmailToken = null
    await user.save({ validateBeforeSave: false })

    res.json({ message: 'Email verified successfully. You can now sign in.' })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
}

// POST /api/auth/resend-verification
const resendVerification = async (req, res) => {
  try {
    const { email } = req.body
    const user = await User.findOne({ email: email?.toLowerCase().trim() })
    if (!user) return res.status(200).json({ message: 'If that email exists, a verification link was sent.' })
    if (user.isVerified) return res.status(400).json({ message: 'Email is already verified.' })

    const result = await sendVerificationEmail(user)
    res.json({ message: 'Verification email sent.', ...result })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
}

module.exports = { sendVerificationEmail, verifyEmail, resendVerification }
