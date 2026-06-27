const axios = require('axios')

const uploadImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file provided' })
    }

    const mimeToExt = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp' }
    const ext = mimeToExt[req.file.mimetype] || 'jpg'
    const fileName = `${Date.now()}.${ext}`

    const supabaseUrl = process.env.SUPABASE_URL
    const supabaseKey = process.env.SUPABASE_SERVICE_KEY
    const bucket = 'properties'

    // Прямой запрос к Supabase Storage REST API — минуя SDK
    await axios.put(
      `${supabaseUrl}/storage/v1/object/${bucket}/${fileName}`,
      req.file.buffer,
      {
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': req.file.mimetype,
          'x-upsert': 'true',
        },
        maxBodyLength: Infinity,
      }
    )

    const publicUrl = `${supabaseUrl}/storage/v1/object/public/${bucket}/${fileName}`
    console.log('Uploaded URL:', publicUrl)
    res.json({ url: publicUrl })
  } catch (error) {
    console.error('Upload error:', error.response?.status, JSON.stringify(error.response?.data))
    next(error)
  }
}

module.exports = { uploadImage }
