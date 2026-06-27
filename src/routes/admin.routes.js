const express = require('express')
const router = express.Router()
const protect = require('../middleware/protect')
const isAdmin = require('../middleware/isAdmin')
const {
  getAllUsers, deleteUser, changeUserRole,
  getAllProperties, updatePropertyStatus, deleteProperty,
  getStats,
} = require('../controllers/admin.controller')

router.use(protect)
router.use(isAdmin)

router.get('/stats',             getStats)
router.get('/users',             getAllUsers)
router.delete('/users/:id',      deleteUser)
router.put('/users/:id/role',    changeUserRole)
router.get('/properties',        getAllProperties)
router.put('/properties/:id',    updatePropertyStatus)
router.delete('/properties/:id', deleteProperty)

module.exports = router