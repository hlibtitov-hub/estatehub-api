const User = require('../models/User')
const Property = require('../models/Property')

const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 })
    res.json(users)
  } catch (error) {
    next(error)
  }
}

const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
    if (!user) return res.status(404).json({ message: 'User not found' })
    if (String(user._id) === String(req.user._id)) {
      return res.status(400).json({ message: 'Cannot delete yourself' })
    }
    await user.deleteOne()
    res.json({ message: 'User deleted' })
  } catch (error) {
    next(error)
  }
}

const changeUserRole = async (req, res, next) => {
  try {
    const { role } = req.body
    if (!['user', 'owner', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' })
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-password')
    if (!user) return res.status(404).json({ message: 'User not found' })
    res.json(user)
  } catch (error) {
    next(error)
  }
}

const getAllProperties = async (req, res, next) => {
  try {
    const properties = await Property.find()
      .populate('owner', 'name email')
      .sort({ createdAt: -1 })
    res.json(properties)
  } catch (error) {
    next(error)
  }
}

const updatePropertyStatus = async (req, res, next) => {
  try {
    const { status } = req.body
    const property = await Property.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    )
    if (!property) return res.status(404).json({ message: 'Property not found' })
    res.json(property)
  } catch (error) {
    next(error)
  }
}

const deleteProperty = async (req, res, next) => {
  try {
    const property = await Property.findByIdAndDelete(req.params.id)
    if (!property) return res.status(404).json({ message: 'Property not found' })
    res.json({ message: 'Property deleted' })
  } catch (error) {
    next(error)
  }
}

const getStats = async (req, res, next) => {
  try {
    const [totalUsers, totalProperties, activeProperties, owners] = await Promise.all([
      User.countDocuments(),
      Property.countDocuments(),
      Property.countDocuments({ status: 'active' }),
      User.countDocuments({ role: 'owner' }),
    ])

    // Properties by type
    const byType = await Property.aggregate([
      { $group: { _id: '$type', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ])

    // Properties by city
    const byCity = await Property.aggregate([
      { $group: { _id: '$address.city', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ])

    // New users last 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const newUsers = await User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } })

    res.json({
      totalUsers,
      totalProperties,
      activeProperties,
      owners,
      newUsers,
      byType,
      byCity,
    })
  } catch (error) {
    next(error)
  }
}

module.exports = {
  getAllUsers, deleteUser, changeUserRole,
  getAllProperties, updatePropertyStatus, deleteProperty,
  getStats,
}