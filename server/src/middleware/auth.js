const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token.' });
    }
    req.user = user;
    next();
  });
};

const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
    }
    next();
  };
};

// Middleware to ensure a user only accesses data within their tenant
// (Unless they are a super_admin)
const requireTenantAccess = (req, res, next) => {
  if (req.user.role === 'super_admin') {
    return next();
  }
  
  const requestedTenantId = parseInt(req.params.tenantId || req.body?.tenant_id || req.query.tenant_id);
  
  if (requestedTenantId && requestedTenantId !== req.user.tenant_id) {
    return res.status(403).json({ error: 'Access denied. Cross-tenant request.' });
  }

  // Set the tenant_id on the request object for easy access in downstream controllers
  req.tenant_id = req.user.tenant_id;
  next();
};

module.exports = {
  authenticateToken,
  authorizeRoles,
  requireTenantAccess
};
