const Message = require('../models/Message')
const User    = require('../models/User')
const mongoose = require('mongoose')

// ── Helper: canonical pair (sorted IDs) ─────────────────────────────────────
const pair = (a, b) => [a, b].map(String).sort()

// GET /api/messages/conversations
// Returns the latest message for each unique conversation the current user is in
exports.getConversations = async (req, res) => {
  try {
    const userId = req.user._id

    // Aggregate: group by the OTHER participant + property, pick latest message
    const convos = await Message.aggregate([
      { $match: { participants: userId } },
      { $sort:  { createdAt: -1 } },
      {
        $group: {
          _id: {
            // Unique conversation key: sorted participant IDs + property
            participants: '$participants',
            property: '$property',
          },
          lastMessage: { $first: '$$ROOT' },
          unread: {
            $sum: {
              $cond: [
                { $and: [
                  { $eq: ['$read', false] },
                  { $ne: ['$sender', userId] },
                ]},
                1, 0,
              ],
            },
          },
        },
      },
      { $sort: { 'lastMessage.createdAt': -1 } },
      { $limit: 50 },
    ])

    // Populate sender + other participant + property
    await Message.populate(convos, [
      { path: 'lastMessage.sender',       model: 'User', select: 'name avatar' },
      { path: 'lastMessage.participants', model: 'User', select: 'name avatar' },
      { path: 'lastMessage.property',     model: 'Property', select: 'title images address' },
    ])

    res.json(convos)
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Server error' })
  }
}

// GET /api/messages/:otherUserId?propertyId=xxx
// Returns full message history between current user and another user (optionally filtered by property)
exports.getMessages = async (req, res) => {
  try {
    const userId = req.user._id
    if (!mongoose.Types.ObjectId.isValid(req.params.otherUserId)) {
      return res.status(400).json({ message: 'Invalid user ID' })
    }
    const otherUserId = new mongoose.Types.ObjectId(req.params.otherUserId)
    const propertyId  = req.query.propertyId || null

    const query = {
      participants: { $all: [userId, otherUserId], $size: 2 },
    }
    if (propertyId) query.property = propertyId

    const messages = await Message
      .find(query)
      .sort({ createdAt: 1 })
      .limit(200)
      .populate('sender', 'name avatar')

    // Mark as read
    await Message.updateMany(
      { ...query, sender: otherUserId, read: false },
      { $set: { read: true } },
    )

    res.json(messages)
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Server error' })
  }
}

// POST /api/messages/:otherUserId
// Save a new message (also emitted via socket, but we persist here too)
exports.sendMessage = async (req, res) => {
  try {
    const userId = req.user._id
    if (!mongoose.Types.ObjectId.isValid(req.params.otherUserId)) {
      return res.status(400).json({ message: 'Invalid user ID' })
    }
    const otherUserId = new mongoose.Types.ObjectId(req.params.otherUserId)
    const { text, propertyId } = req.body

    if (!text?.trim()) return res.status(400).json({ message: 'Text required' })

    const msg = await Message.create({
      participants: pair(userId, otherUserId).map(id => new mongoose.Types.ObjectId(id)),
      property: propertyId || null,
      sender: userId,
      text: text.trim(),
    })

    await msg.populate('sender', 'name avatar')

    res.status(201).json(msg)
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Server error' })
  }
}

// GET /api/messages/unread-count
exports.getUnreadCount = async (req, res) => {
  try {
    const count = await Message.countDocuments({
      participants: req.user._id,
      sender: { $ne: req.user._id },
      read: false,
    })
    res.json({ count })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
}
