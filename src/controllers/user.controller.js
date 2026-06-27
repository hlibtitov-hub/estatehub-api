const User     = require('../models/User')
const Property = require('../models/Property')
const Message  = require('../models/Message')
const bcrypt   = require('bcryptjs')

const getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('name avatar email')
    if (!user) return res.status(404).json({ message: 'User not found' })
    res.json(user)
  } catch (err) {
    next(err)
  }
}

const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, avatar } = req.body

    const user = await User.findById(req.user._id)

    if (name) user.name = name
    if (phone) user.phone = phone
    if (avatar) user.avatar = avatar

    await user.save()

    res.json(user)
  } catch (error) {
    next(error)
  }
}

// GET /api/users/:id/public — no auth required
const getPublicProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('name avatar phone createdAt')
    if (!user) return res.status(404).json({ message: 'User not found' })

    const listings = await Property.find({ owner: user._id, status: 'active' })
      .select('title price dealType type rooms area address images status createdAt')
      .sort({ createdAt: -1 })
      .limit(20)

    res.json({ user, listings })
  } catch (err) {
    next(err)
  }
}

// PUT /api/users/password
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body
    if (!currentPassword || !newPassword)
      return res.status(400).json({ message: 'Both fields are required' })
    if (newPassword.length < 6)
      return res.status(400).json({ message: 'New password must be at least 6 characters' })

    const user = await User.findById(req.user._id).select('+password')
    if (!user.password)
      return res.status(400).json({ message: 'Password change is not available for Google accounts' })

    const match = await bcrypt.compare(currentPassword, user.password)
    if (!match) return res.status(401).json({ message: 'Current password is incorrect' })

    user.password = await bcrypt.hash(newPassword, 10)
    await user.save()

    res.json({ message: 'Password changed successfully' })
  } catch (err) {
    next(err)
  }
}

// DELETE /api/users/me
const deleteAccount = async (req, res, next) => {
  try {
    await Property.deleteMany({ owner: req.user._id })
    await Message.deleteMany({ participants: req.user._id })
    await User.findByIdAndDelete(req.user._id)
    res.json({ message: 'Account deleted' })
  } catch (err) {
    next(err)
  }
}

module.exports = { getUser, updateProfile, getPublicProfile, changePassword, deleteAccount }