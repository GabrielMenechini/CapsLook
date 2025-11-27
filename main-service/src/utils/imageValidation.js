const path = require('path');

const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif'];
const maxSize = 2 * 1024 * 1024; // 2MB

function validateImage(req, res, next) {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  
  const ext = path.extname(req.file.originalname).toLowerCase();
  if (!allowedExtensions.includes(ext)) {
    return res.status(400).json({ error: 'Invalid file type. Only jpg, jpeg, png, gif are allowed.' });
  }
  
  if (req.file.size > maxSize) {
    return res.status(400).json({ error: 'File too large. Maximum size allowed is 2MB.' });
  }
  
  next();
}

module.exports = validateImage;
