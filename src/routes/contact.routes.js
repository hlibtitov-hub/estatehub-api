const express = require('express')
const { sendContact, getMyContacts, sendGeneralContact } = require('../controllers/contact.controller')
const protect = require('../middleware/protect')
const { validate, contactRules } = require('../middleware/validate')

const router = express.Router()

router.post('/general',     sendGeneralContact)  // public — validated in controller
router.post('/:propertyId', protect,               sendContact)          // auth
router.get('/',             protect,               getMyContacts)

module.exports = router