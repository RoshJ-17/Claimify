const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_lab_key_123';

// Verify Token is present and valid
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) return res.status(401).json({ success: false, error: 'Access Denied: No Token' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ success: false, error: 'Access Denied: Invalid Token' });
        req.user = user;
        next();
    });
};

// Check if user has one of the allowed roles
const authorizeRole = (roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ success: false, error: `Access Denied: Requires ${roles.join(' or ')} role.` });
        }
        next();
    };
};

module.exports = { authenticateToken, authorizeRole };
