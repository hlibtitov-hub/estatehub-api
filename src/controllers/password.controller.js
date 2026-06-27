const crypto = require('crypto')
const User   = require('../models/User')
const { sendEmail, passwordResetEmail } = require('../utils/email')

// POST /api/auth/forgot-password
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body
    if (!email) return res.status(400).json({ message: 'Email is required' })

    const user = await User.findOne({ email: email.toLowerCase().trim() })
    // Always respond 200 to avoid email enumeration
    if (!user) return res.status(200).json({ message: 'If that email exists, a reset link has been sent.' })

    if (user.googleId && !user.password) {
      return res.status(400).json({ message: 'This account uses Google sign-in. Please sign in with Google.' })
    }

    // Generate token
    const token   = crypto.randomBytes(32).toString('hex')
    const expires = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

    user.resetPasswordToken  = token
    user.resetPasswordExpire = expires
    await user.save({ validateBeforeSave: false })

    const FRONTEND = process.env.FRONTEND_URL || 'http://localhost:3000'
    const resetUrl = `${FRONTEND}/reset-password/${token}`

    // In dev without SMTP configured — return the URL directly for testing
    if (process.env.NODE_ENV !== 'production' && !process.env.SMTP_USER) {
      console.log(`[DEV] Password reset URL: ${resetUrl}`)
      return res.status(200).json({
        message: 'If that email exists, a reset link has been sent.',
        devLink: resetUrl,
      })
    }

    // Send real email
    try {
      await sendEmail({
        to:      user.email,
        subject: 'Reset your EstateHub password',
        html:    passwordResetEmail(resetUrl),
      })
    } catch (emailErr) {
      console.error('[forgotPassword] email send failed:', emailErr.message)
      // Clear the token so user can try again
      user.resetPasswordToken  = null
      user.resetPasswordExpire = null
      await user.save({ validateBeforeSave: false })
      return res.status(500).json({ message: 'Failed to send email. Please try again later.' })
    }

    res.status(200).json({ message: 'If that email exists, a reset link has been sent.' })
  } catch (err) {
    console.error('[forgotPassword]', err)
    res.status(500).json({ message: 'Server error' })
  }
}

// POST /api/auth/reset-password/:token
exports.resetPassword = async (req, res) => {
  try {
    const { token }    = req.params
    const { password } = req.body

    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' })
    }

    const user = await User.findOne({
      resetPasswordToken:  token,
      resetPasswordExpire: { $gt: Date.now() },
    })

    if (!user) {
      return res.status(400).json({ message: 'Reset link is invalid or has expired.' })
    }

    user.password            = password
    user.resetPasswordToken  = null
    user.resetPasswordExpire = null
    await user.save()

    res.status(200).json({ message: 'Password updated successfully. You can now log in.' })
  } catch (err) {
    console.error('[resetPassword]', err)
    res.status(500).json({ message: 'Server error' })
  }
}
