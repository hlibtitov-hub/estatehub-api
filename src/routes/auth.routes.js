const express = require('express')
const { register, login, getMe } = require('../controllers/auth.controller')
const { redirectToGoogle, handleGoogleCallback } = require('../controllers/google.controller')
const { forgotPassword, resetPassword } = require('../controllers/password.controller')
const { verifyEmail, resendVerification } = require('../controllers/verify.controller')
const protect = require('../middleware/protect')
const { authLimiter, forgotPasswordLimiter } = require('../middleware/rateLimiter')
const {
  validate, registerRules, loginRules,
  forgotPasswordRules, resetPasswordRules,
} = require('../middleware/validate')

const router = express.Router()

router.post('/register',  authLimiter,          registerRules,       validate, register)
router.post('/login',     authLimiter,          loginRules,          validate, login)
router.get('/me',         protect,              getMe)

// Password reset
router.post('/forgot-password',      forgotPasswordLimiter, forgotPasswordRules, validate, forgotPassword)
router.post('/reset-password/:token',                       resetPasswordRules,  validate, resetPassword)

// Email verification
router.get('/verify-email/:token',                       verifyEmail)
router.post('/resend-verification', forgotPasswordLimiter, resendVerification)

// Google OAuth
router.get('/google',          redirectToGoogle)
router.get('/google/callback', handleGoogleCallback)

module.exports = router