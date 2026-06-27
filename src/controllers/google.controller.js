const axios = require('axios')
const authService = require('../services/auth.service')

const GOOGLE_CLIENT_ID     = process.env.GOOGLE_CLIENT_ID
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET
const REDIRECT_URI         = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5000/api/auth/google/callback'
const FRONTEND_URL         = process.env.FRONTEND_URL        || 'http://localhost:3000'

// Step 1 — redirect user to Google
const redirectToGoogle = (req, res) => {
  console.log('[Google OAuth] Step 1 — redirecting to Google')
  console.log('[Google OAuth] CLIENT_ID:', GOOGLE_CLIENT_ID ? GOOGLE_CLIENT_ID.slice(0,20) + '...' : 'MISSING')
  console.log('[Google OAuth] CLIENT_SECRET:', GOOGLE_CLIENT_SECRET ? '****' + GOOGLE_CLIENT_SECRET.slice(-4) : 'MISSING')
  console.log('[Google OAuth] REDIRECT_URI:', REDIRECT_URI)

  const params = new URLSearchParams({
    client_id:     GOOGLE_CLIENT_ID,
    redirect_uri:  REDIRECT_URI,
    response_type: 'code',
    scope:         'openid email profile',
    access_type:   'offline',
    prompt:        'select_account',
  })
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`)
}

// Step 2 — Google redirects back with ?code=...
const handleGoogleCallback = async (req, res) => {
  const { code, error: googleError } = req.query

  // Google returned an error (e.g. user cancelled)
  if (googleError) {
    console.error('[Google OAuth] Google returned error:', googleError)
    return res.redirect(`${FRONTEND_URL}/login?error=no_code`)
  }

  if (!code) {
    console.error('[Google OAuth] No code in callback')
    return res.redirect(`${FRONTEND_URL}/login?error=no_code`)
  }

  console.log('[Google OAuth] Step 2 — got code, exchanging for token...')

  try {
    // Exchange code for access token
    const tokenRes = await axios.post('https://oauth2.googleapis.com/token', {
      code,
      client_id:     GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      redirect_uri:  REDIRECT_URI,
      grant_type:    'authorization_code',
    })

    console.log('[Google OAuth] Step 3 — got access token ✓')
    const accessToken = tokenRes.data.access_token

    // Get user info from Google
    const userRes = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })

    const { id: googleId, email, name, picture } = userRes.data
    console.log('[Google OAuth] Step 4 — got user info:', email)

    // Find or create user in our DB
    const { user, token } = await authService.loginWithGoogle({
      googleId, email, name, avatar: picture,
    })

    console.log('[Google OAuth] Step 5 — user saved to DB ✓ role:', user.role)
    console.log('[Google OAuth] Step 6 — redirecting to frontend ✓')

    res.redirect(`${FRONTEND_URL}/auth/callback?token=${token}`)
  } catch (err) {
    const detail = err.response?.data || err.message
    console.error('[Google OAuth] ❌ FAILED at step:', detail)
    res.redirect(`${FRONTEND_URL}/login?error=google_failed`)
  }
}

module.exports = { redirectToGoogle, handleGoogleCallback }
