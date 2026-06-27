const express = require('express')
const { getUser, updateProfile, getPublicProfile, changePassword, deleteAccount } = require('../controllers/user.controller')
const protect = require('../middleware/protect')

const router = express.Router()

router.get('/:id/public',  getPublicProfile)          // public — no auth
router.get('/:id',         protect, getUser)
router.put('/profile',     protect, updateProfile)
router.put('/password',    protect, changePassword)
router.delete('/me',       protect, deleteAccount)

module.exports = router