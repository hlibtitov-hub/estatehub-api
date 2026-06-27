const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      default: null,
    },
    googleId: {
      type: String,
      default: null,
    },
    role: {
      type: String,
      enum: ['user', 'owner', 'admin'],
      default: 'user',
    },
    avatar: {
      type: String,
      default: '',
    },
    phone: {
      type: String,
      default: '',
    },
    favorites: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Property',
      }
    ],
    resetPasswordToken:  { type: String,  default: null },
    resetPasswordExpire: { type: Date,    default: null },
    isVerified:          { type: Boolean, default: false },
    verifyEmailToken:    { type: String,  default: null },
  },
  { timestamps: true }
)

// Hash password only if it was changed AND is not null
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return
  if (!this.password) return          // Google users — no password to hash
  this.password = await bcrypt.hash(this.password, 10)
})

// Safe compare — returns false for Google-only accounts (no password)
userSchema.methods.comparePassword = function (candidatePassword) {
  if (!this.password) return Promise.resolve(false)
  return bcrypt.compare(candidatePassword, this.password)
}

// Strip password from all API responses
userSchema.methods.toJSON = function () {
  const obj = this.toObject()
  delete obj.password
  return obj
}

module.exports = mongoose.model('User', userSchema)
