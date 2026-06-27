const mongoose = require('mongoose')

const propertySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
    },
    type: {
      type: String,
      enum: ['apartment', 'house', 'studio', 'commercial'],
      required: true,
    },
    address: {
      city: { type: String, required: true },
      street: { type: String, default: '' },
    },
    rooms: {
      type: Number,
      default: 1,
    },
    area:          { type: Number,  default: null },
    floor:         { type: Number,  default: null },
    furnished:     { type: Boolean, default: null },
    ac:            { type: Boolean, default: null },
    parking:       { type: Boolean, default: null },
    balcony:       { type: Boolean, default: null },
    pets:          { type: Boolean, default: null },
    availableFrom: { type: String,  default: null },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    images: [{ type: String }],
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
    dealType: {
      type: String,
      enum: ['rent', 'sale'],
      default: 'rent',
    },
    popularity: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
)

module.exports = mongoose.model('Property', propertySchema)