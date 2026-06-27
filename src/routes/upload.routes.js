const express = require('express')
const multer = require('multer')
const { uploadImage } = require('../controllers/upload.controller')
const protect = require('../middleware/protect')

// храним файл в памяти (buffer), не на диске
const upload = multer({ storage: multer.memoryStorage() })

const router = express.Router()

router.post('/', protect, upload.single('image'), uploadImage)

module.exports = router