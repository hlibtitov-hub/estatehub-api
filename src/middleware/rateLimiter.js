const rateLimit = require('express-rate-limit')

// Auth endpoints — stricter (brute-force protection)
const authLimiter = rateLimit({
  windowMs:  15 * 60 * 1000, // 15 minutes
  max:       20,              // max 20 requests per window
  standardHeaders: true,
  legacyHeaders:   false,
  message: { message: 'Too many requests. Please wait a few minutes and try again.' },
  skip: (req) => process.env.NODE_ENV === 'test',
})

// Forgot password — very strict (prevent email flooding)
const forgotPasswordLimiter = rateLimit({
  windowMs:  60 * 60 * 1000, // 1 hour
  max:       5,               // max 5 requests per hour
  standardHeaders: true,
  legacyHeaders:   false,
  message: { message: 'Too many password reset attempts. Please try again in an hour.' },
  skip: (req) => process.env.NODE_ENV === 'test',
})

// General API — loose (just prevents abuse)
const apiLimiter = rateLimit({
  windowMs:  15 * 60 * 1000,
  max:       200,
  standardHeaders: true,
  legacyHeaders:   false,
  message: { message: 'Too many requests from this IP.' },
  skip: (req) => process.env.NODE_ENV === 'test',
})

module.exports = { authLimiter, forgotPasswordLimiter, apiLimiter }
