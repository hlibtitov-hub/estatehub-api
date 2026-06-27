const express  = require('express')
const router   = express.Router()
const protect  = require('../middleware/protect')
const ctrl     = require('../controllers/message.controller')

router.use(protect)

router.get('/unread-count',         ctrl.getUnreadCount)
router.get('/conversations',        ctrl.getConversations)
router.get('/:otherUserId',         ctrl.getMessages)
router.post('/:otherUserId',        ctrl.sendMessage)

module.exports = router
