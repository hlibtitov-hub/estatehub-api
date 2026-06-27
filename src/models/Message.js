const mongoose = require('mongoose')

const messageSchema = new mongoose.Schema({
  // The two participants — always stored as sorted pair so we can query easily
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],

  // Which property this conversation is about (optional but useful)
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', default: null },

  sender:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text:    { type: String, required: true, maxlength: 2000 },
  read:    { type: Boolean, default: false },
}, { timestamps: true })

// Index for fast conversation lookup
messageSchema.index({ participants: 1, createdAt: -1 })
messageSchema.index({ property: 1 })

module.exports = mongoose.model('Message', messageSchema)
