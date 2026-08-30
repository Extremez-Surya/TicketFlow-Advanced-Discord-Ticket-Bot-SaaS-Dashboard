const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'ticketflow-super-secret-jwt-key-2026';

function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized: Missing or invalid token' });
    }

    const token = authHeader.split(' ')[1];

    // Handle instant Demo Mode
    if (token === 'demo-token-ticketflow-admin') {
        req.user = {
            id: '1299394763933618239',
            username: 'Vinay',
            discriminator: '0',
            global_name: 'Vinay',
            avatar: null,
            isDemo: true,
            roles: ['Administrator']
        };
        return next();
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
    }
}

module.exports = { requireAuth, JWT_SECRET };
