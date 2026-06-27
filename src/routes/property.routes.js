const express = require('express')
const { createProperty, getProperties, getPropertyById, updateProperty, deleteProperty, getMyProperties } = require('../controllers/property.controller')
const protect = require('../middleware/protect')

const router = express.Router()

router.get('/', getProperties)                    // публичный — без токена
router.post('/', protect, createProperty)         // защищённый — нужен токен
router.get('/my', protect, getMyProperties)       // только свои объявления

router.get('/:id', getPropertyById)               // публичный — без токена
router.put('/:id', protect, updateProperty)       // защищённый — нужен токен
router.delete('/:id', protect, deleteProperty)    // защищённый — нужен токен

module.exports = router