function checkAdmin(req, res, next) {
  // Assume req.user object exists and has a role property
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Admins only.' });
  }
  next();
}

module.exports = { checkAdmin };
