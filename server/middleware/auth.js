const jwt = require('jsonwebtoken');

/**
 * Reads the JWT from the httpOnly cookie (preferred) or an Authorization
 * Bearer header (fallback, useful for API testing), verifies it, and
 * attaches the decoded payload to req.admin. Rejects with 401 otherwise.
 */
function requireAuth(req, res, next) {
  const bearer = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.split(' ')[1]
    : null;
  const token = req.cookies?.token || bearer;

  if (!token) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.admin = payload; // { id, username }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Session expired or invalid, please log in again' });
  }
}

module.exports = { requireAuth };
