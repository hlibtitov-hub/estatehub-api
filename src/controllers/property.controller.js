const Property = require('../models/Property')
const axios    = require('axios')

// ─── Nominatim geocoding ──────────────────────────────────────────────────────
const geocode = async (address) => {
  try {
    const q = [address.street, address.city, 'Cyprus'].filter(Boolean).join(', ')
    const { data } = await axios.get('https://nominatim.openstreetmap.org/search', {
      params: { q, format: 'json', limit: 1, countrycodes: 'cy' },
      headers: { 'User-Agent': 'EstateHub/1.0 (real-estate-platform)' },
      timeout: 5000,
    })
    if (data && data.length > 0) {
      return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) }
    }
  } catch (err) {
    console.warn('Geocoding failed:', err.message)
  }
  return { lat: null, lng: null }
}

// Создать объявление
const createProperty = async (req, res, next) => {
  try {
    const { title, description, price, type, address, rooms, images,
            area, floor, furnished, ac, parking, balcony, pets, availableFrom,
            dealType } = req.body

    const { lat, lng } = await geocode(address || {})

    const property = await Property.create({
      title, description, price, type, address, rooms,
      images: images || [],
      owner: req.user._id,
      lat, lng,
      dealType:      dealType      || 'rent',
      area:          area          ?? null,
      floor:         floor         ?? null,
      furnished:     furnished     ?? null,
      ac:            ac            ?? null,
      parking:       parking       ?? null,
      balcony:       balcony       ?? null,
      pets:          pets          ?? null,
      availableFrom: availableFrom ?? null,
    })

    res.status(201).json(property)
  } catch (error) {
    next(error)
  }
}

// Получить все объявления с фильтрами
const getProperties = async (req, res, next) => {
  try {
    const {
      city, type, minPrice, maxPrice, rooms,
      search, dealType,
      sort,
      page = 1, limit = 10
    } = req.query

    const filter = { status: 'active' }

    if (dealType && ['rent', 'sale'].includes(dealType)) filter.dealType = dealType
    if (city) filter['address.city'] = new RegExp(city, 'i')
    if (type) filter.type = type
    if (rooms) filter.rooms = Number(rooms)
    if (minPrice || maxPrice) {
      filter.price = {}
      if (minPrice) filter.price.$gte = Number(minPrice)
      if (maxPrice) filter.price.$lte = Number(maxPrice)
    }
    if (search) {
      filter.$or = [
        { title: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { 'address.city': new RegExp(search, 'i') },
      ]
    }

    const sortOptions = {
      newest: { createdAt: -1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      popular: { popularity: -1 },
    }
    const sortBy = sortOptions[sort] || { createdAt: -1 }

    const skip = (Number(page) - 1) * Number(limit)
    const total = await Property.countDocuments(filter)

    const properties = await Property.find(filter)
      .populate('owner', 'name email phone')
      .sort(sortBy)
      .skip(skip)
      .limit(Number(limit))

    res.json({
      properties,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit)),
      }
    })
  } catch (error) {
    next(error)
  }
}

// Получить один объект по id
const getPropertyById = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id)
      .populate('owner', 'name email phone')

    if (!property) {
      return res.status(404).json({ message: 'Property not found' })
    }

    property.popularity += 1
    await property.save()

    res.json(property)
  } catch (error) {
    next(error)
  }
}

// Обновить объект
const updateProperty = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id)

    if (!property) {
      return res.status(404).json({ message: 'Property not found' })
    }

    const isOwner = property.owner.toString() === req.user._id.toString()
    const isAdmin = req.user.role === 'admin'

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Access denied' })
    }

    Object.assign(property, req.body)

    // Re-geocode if address changed
    if (req.body.address) {
      const coords = await geocode(req.body.address)
      if (coords.lat) { property.lat = coords.lat; property.lng = coords.lng }
    }

    await property.save()

    res.json(property)
  } catch (error) {
    next(error)
  }
}

// Удалить объект
const deleteProperty = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id)

    if (!property) {
      return res.status(404).json({ message: 'Property not found' })
    }

    const isOwner = property.owner.toString() === req.user._id.toString()
    const isAdmin = req.user.role === 'admin'

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Access denied' })
    }

    await property.deleteOne()

    res.json({ message: 'Property deleted' })
  } catch (error) {
    next(error)
  }
}

// Получить только объявления текущего пользователя
const getMyProperties = async (req, res, next) => {
  try {
    const properties = await Property.find({ owner: req.user._id })
      .sort({ createdAt: -1 })
    res.json({ properties })
  } catch (error) {
    next(error)
  }
}

module.exports = { createProperty, getProperties, getPropertyById, updateProperty, deleteProperty, getMyProperties }