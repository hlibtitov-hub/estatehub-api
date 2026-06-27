require('dotenv').config()
const express        = require('express')
const helmet         = require('helmet')
const cors           = require('cors')
const compression    = require('compression')
const mongoSanitize  = require('express-mongo-sanitize')
const http           = require('http')
const { Server } = require('socket.io')
const jwt        = require('jsonwebtoken')
const User       = require('./models/User')
const Message    = require('./models/Message')
const connectDB  = require('./config/db')
const mongoose   = require('mongoose')

const app    = express()
const server = http.createServer(app)
const PORT   = process.env.PORT || 5000

// ─── CORS ────────────────────────────────────────────────────────────────────
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',').map(s => s.trim()).filter(Boolean)

const corsOrigin = (origin, callback) => {
  // Allow requests with no origin (mobile apps, curl, etc.)
  if (!origin) return callback(null, true)
  // Always allow localhost / LAN in dev
  if (/^http:\/\/(localhost|127\.0\.0\.1|172\.|192\.168\.|10\.)/.test(origin)) {
    return callback(null, true)
  }
  // Allow explicitly configured production origins
  if (ALLOWED_ORIGINS.includes(origin)) return callback(null, true)
  // Allow Vercel preview deployments for this project
  if (/\.vercel\.app$/.test(origin)) return callback(null, true)

  callback(new Error('Not allowed by CORS'))
}

// ─── Security headers ─────────────────────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // allow images from Supabase CDN
  contentSecurityPolicy: false, // disabled — API only, no HTML served
}))

app.use(compression())
app.use(cors({ origin: corsOrigin, credentials: true }))
app.use(express.json({ limit: '2mb' }))
// Sanitize only body/params — req.query is a getter in this Express version
app.use((req, res, next) => {
  if (req.body)   req.body   = mongoSanitize.sanitize(req.body)
  if (req.params) req.params = mongoSanitize.sanitize(req.params)
  next()
})

// ─── REST routes ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => res.json({ status: 'ok' }))

app.use('/api/auth',       require('./routes/auth.routes'))
app.use('/api/properties', require('./routes/property.routes'))
app.use('/api/favorites',  require('./routes/favorites.routes'))
app.use('/api/contact',    require('./routes/contact.routes'))
app.use('/api/users',      require('./routes/user.routes'))
app.use('/api/upload',     require('./routes/upload.routes'))
app.use('/api/admin',      require('./routes/admin.routes'))
app.use('/api/messages',   require('./routes/message.routes'))

app.use((req, res) => res.status(404).json({ message: 'Route not found' }))
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' })
})

// ─── Socket.io ───────────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: { origin: corsOrigin, credentials: true },
})

// Auth middleware — verify JWT from handshake
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token
    if (!token) return next(new Error('No token'))
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    const user    = await User.findById(decoded.userId).select('-password')
    if (!user) return next(new Error('User not found'))
    socket.user = user
    next()
  } catch {
    next(new Error('Invalid token'))
  }
})

// Track online users: userId → Set of socketIds
const onlineUsers = new Map()

io.on('connection', (socket) => {
  const userId = String(socket.user._id)

  // Join personal room so we can target messages to this user
  socket.join(`user:${userId}`)

  // Track online
  if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set())
  onlineUsers.get(userId).add(socket.id)
  io.emit('online_users', [...onlineUsers.keys()])

  // ── send_message ────────────────────────────────────────────────────────────
  socket.on('send_message', async ({ toUserId, text, propertyId }) => {
    try {
      if (!text?.trim() || !toUserId) return
      if (!mongoose.Types.ObjectId.isValid(toUserId)) return

      const pair = [userId, toUserId].sort()
      const msg  = await Message.create({
        participants: pair.map(id => new mongoose.Types.ObjectId(id)),
        property: propertyId || null,
        sender:   socket.user._id,
        text:     text.trim(),
      })
      await msg.populate('sender', 'name avatar')
      await msg.populate('participants', 'name avatar')

      const payload = msg.toObject()

      // Deliver to both sender and recipient
      io.to(`user:${userId}`).to(`user:${toUserId}`).emit('new_message', payload)
    } catch (err) {
      console.error('socket send_message error:', err)
    }
  })

  // ── mark_read ───────────────────────────────────────────────────────────────
  socket.on('mark_read', async ({ fromUserId, propertyId }) => {
    try {
      const query = {
        participants: { $all: [userId, fromUserId], $size: 2 },
        sender: fromUserId,
        read: false,
      }
      if (propertyId) query.property = propertyId
      await Message.updateMany(query, { $set: { read: true } })
    } catch (err) {
      console.error('socket mark_read error:', err)
    }
  })

  // ── typing ──────────────────────────────────────────────────────────────────
  socket.on('typing', ({ toUserId }) => {
    socket.to(`user:${toUserId}`).emit('user_typing', { fromUserId: userId })
  })
  socket.on('stop_typing', ({ toUserId }) => {
    socket.to(`user:${toUserId}`).emit('user_stop_typing', { fromUserId: userId })
  })

  // ── disconnect ──────────────────────────────────────────────────────────────
  socket.on('disconnect', () => {
    const sockets = onlineUsers.get(userId)
    if (sockets) {
      sockets.delete(socket.id)
      if (sockets.size === 0) onlineUsers.delete(userId)
    }
    io.emit('online_users', [...onlineUsers.keys()])
  })
})

// ─── Start ───────────────────────────────────────────────────────────────────
connectDB().then(() => {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on port ${PORT}`)
    console.log(`⚡ Socket.io ready`)
  })
})
