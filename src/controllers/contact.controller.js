const Contact = require('../models/Contact')
const Property = require('../models/Property')
const { sendEmail, contactFormEmail } = require('../utils/email')

// Отправить запрос владельцу
const sendContact = async (req, res, next) => {
  try {
    const { message } = req.body
    const { propertyId } = req.params

    if (!message) {
      return res.status(400).json({ message: 'Message is required' })
    }

    // проверяем что объект существует
    const property = await Property.findById(propertyId)
    if (!property) {
      return res.status(404).json({ message: 'Property not found' })
    }

    // нельзя писать самому себе
    if (property.owner.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot contact yourself' })
    }

    const contact = await Contact.create({
      from: req.user._id,
      property: propertyId,
      message,
    })

    res.status(201).json(contact)
  } catch (error) {
    next(error)
  }
}

// Получить входящие запросы (для владельца)
const getMyContacts = async (req, res, next) => {
  try {
    // находим все объекты текущего юзера
    const myProperties = await Property.find({ owner: req.user._id }).select('_id')
    const propertyIds = myProperties.map(p => p._id)

    // находим все запросы по этим объектам
    const contacts = await Contact.find({ property: { $in: propertyIds } })
      .populate('from', 'name email phone')
      .populate('property', 'title address')
      .sort({ createdAt: -1 })

    res.json(contacts)
  } catch (error) {
    next(error)
  }
}

// POST /api/contact/general — public contact form from /contact page
const sendGeneralContact = async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body

    if (!name || !email || !message) {
      return res.status(400).json({ message: 'Name, email and message are required' })
    }

    const adminEmail = process.env.ADMIN_EMAIL || process.env.SMTP_USER
    if (!adminEmail) {
      // No email configured — just log and return success (dev mode)
      console.log('[Contact form]', { name, email, subject, message })
      return res.status(200).json({ message: 'Message received.' })
    }

    await sendEmail({
      to:      adminEmail,
      subject: `[EstateHub Contact] ${subject || 'New message'} — from ${name}`,
      html:    contactFormEmail({ name, email, subject, message }),
    })

    res.status(200).json({ message: 'Message sent successfully.' })
  } catch (error) {
    next(error)
  }
}

module.exports = { sendContact, getMyContacts, sendGeneralContact }