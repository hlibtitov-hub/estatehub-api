const User = require('../models/User')

// Добавить / убрать из избранного (toggle)
const toggleFavorite = async (req, res, next) => {
  try {
    const { propertyId } = req.params
    const user = await User.findById(req.user._id)

    const index = user.favorites.indexOf(propertyId)

    if (index === -1) {
      // нет в избранном — добавляем
      user.favorites.push(propertyId)
    } else {
      // уже есть — убираем
      user.favorites.splice(index, 1)
    }

    await user.save()
    res.json({ favorites: user.favorites })
  } catch (error) {
    next(error)
  }
}

// Получить список избранного
const getFavorites = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('favorites')

    res.json(user.favorites)
  } catch (error) {
    next(error)
  }
}

module.exports = { toggleFavorite, getFavorites }