const mongoose = require('mongoose')

const contactSchema = new mongoose.Schema(
  {
    // кто отправил запрос
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // по какому объекту
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['new', 'read'],
      default: 'new',
    },
  },
  { timestamps: true }
)

module.exports = mongoose.model('Contact', contactSchema)