const User = require('../models/User')
const jwt  = require('jsonwebtoken')
const { sendVerificationEmail } = require('../controllers/verify.controller')

const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' })
}

const validatePassword = (password) => {
  const errors = []
  if (!password || password.length < 8)    errors.push('at least 8 characters')
  if (!/[A-Z]/.test(password))             errors.push('one uppercase letter')
  if (!/[a-z]/.test(password))             errors.push('one lowercase letter')
  if (!/[0-9]/.test(password))             errors.push('one number')
  if (!/[^A-Za-z0-9]/.test(password))      errors.push('one special character')
  return errors
}

const register = async ({ name, email, password, role }) => {
  const pwErrors = validatePassword(password)
  if (pwErrors.length > 0) {
    const error = new Error(`Password must contain: ${pwErrors.join(', ')}`)
    error.status = 400
    throw error
  }

  const existing = await User.findOne({ email })
  if (existing) {
    const error = new Error('Email already in use')
    error.status = 409
    throw error
  }

  // Accept both 'user'/'owner' and 'USER'/'OWNER'
  const normalizedRole = (role || '').toLowerCase()
  const safeRole = ['user', 'owner'].includes(normalizedRole) ? normalizedRole : 'user'
  const user  = await User.create({ name, email, password, role: safeRole })
  const token = generateToken(user._id)

  // Send verification email (non-blocking — don't fail registration if email fails)
  sendVerificationEmail(user).catch(err => console.error('[verify email]', err.message))

  return { user, token }
}

const login = async ({ email, password }) => {
  const user = await User.findOne({ email })

  if (!user) {
    const error = new Error('Invalid email or password')
    error.status = 401
    throw error
  }

  // Google-only account — no password set
  if (!user.password) {
    const error = new Error('This account was created with Google. Please use "Continue with Google" to sign in.')
    error.status = 401
    throw error
  }

  const isMatch = await user.comparePassword(password)
  if (!isMatch) {
    const error = new Error('Invalid email or password')
    error.status = 401
    throw error
  }

  const token = generateToken(user._id)
  return { user, token }
}

const loginWithGoogle = async ({ googleId, email, name, avatar }) => {
  let user = await User.findOne({ $or: [{ googleId }, { email }] })

  if (user) {
    if (!user.googleId) { user.googleId = googleId; await user.save() }
  } else {
    user = await User.create({ name, email, googleId, avatar, isVerified: true })
  }

  const token = generateToken(user._id)
  return { user, token }
}

module.exports = { register, login, loginWithGoogle }
