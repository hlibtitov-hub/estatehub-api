const authService = require('../services/auth.service')

const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'All fields are required' })
    }

    const { user, token } = await authService.register({ name, email, password, role })

    res.status(201).json({ user, token })
  } catch (error) {
    next(error) // передаём в global error handler
  }
}

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' })
    }

    const { user, token } = await authService.login({ email, password })

    res.json({ user, token })
  } catch (error) {
    next(error)
  }
}

const getMe = async (req, res) => {
  res.json(req.user)
}

module.exports = { register, login, getMe }