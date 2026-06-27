const express = require('express')
const { toggleFavorite, getFavorites } = require('../controllers/favorites.controller')
const protect = require('../middleware/protect')

const router = express.Router()

router.get('/', protect, getFavorites)
router.post('/:propertyId', protect, toggleFavorite)

module.exports = router