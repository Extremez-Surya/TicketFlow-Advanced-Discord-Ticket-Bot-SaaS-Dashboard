const express = require('express');
const router = express.Router();
const axios = require('axios');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../middleware/auth.js');

const CLIENT_ID = process.env.DISCORD_CLIENT_ID || process.env.CLIENT_ID || '1526109358474264686';
const CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET || process.env.CLIENT_SECRET || '';
const REDIRECT_URI = process.env.DISCORD_REDIRECT_URI || 'http://localhost:3000/auth/callback';

// 1. Get OAuth2 Login URL
router.get('/url', (req, res) => {
    if (!CLIENT_ID || !CLIENT_SECRET) {
        return res.json({
            url: null,
            configured: false,
            message: 'Discord Client ID or Client Secret not configured in .env'
        });
    }

    const scope = encodeURIComponent('identify guilds email');
    const redirect = encodeURIComponent(REDIRECT_URI);
    const url = `https://discord.com/api/oauth2/authorize?client_id=${CLIENT_ID}&redirect_uri=${redirect}&response_type=code&scope=${scope}`;
    res.json({ url, configured: true });
});

// 2. Exchange OAuth2 Code
router.post('/callback', async (req, res) => {
    const { code } = req.body;
    if (!code) {
        return res.status(400).json({ error: 'Missing OAuth code' });
    }

    try {
        const tokenRes = await axios.post(
            'https://discord.com/api/oauth2/token',
            new URLSearchParams({
                client_id: CLIENT_ID,
                client_secret: CLIENT_SECRET,
                grant_type: 'authorization_code',
                code,
                redirect_uri: REDIRECT_URI
            }).toString(),
            {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            }
        );

        const { access_token } = tokenRes.data;

        // Fetch user profile
        const userRes = await axios.get('https://discord.com/api/users/@me', {
            headers: { Authorization: `Bearer ${access_token}` }
        });

        // Fetch user's guilds
        const guildsRes = await axios.get('https://discord.com/api/users/@me/guilds', {
            headers: { Authorization: `Bearer ${access_token}` }
        });

        const userData = userRes.data;
        const guilds = guildsRes.data;

        // Create JWT token
        const token = jwt.sign(
            {
                id: userData.id,
                username: userData.username,
                discriminator: userData.discriminator,
                avatar: userData.avatar,
                global_name: userData.global_name,
                email: userData.email,
                guilds: guilds.map(g => ({
                    id: g.id,
                    name: g.name,
                    icon: g.icon,
                    owner: g.owner,
                    permissions: g.permissions
                }))
            },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            token,
            user: {
                id: userData.id,
                username: userData.username,
                avatar: userData.avatar,
                global_name: userData.global_name,
                email: userData.email
            }
        });
    } catch (err) {
        console.error('OAuth Callback Error:', err.response?.data || err.message);
        res.status(500).json({ error: 'Failed to authenticate with Discord' });
    }
});

// 3. Instant Demo Login (Zero friction testing)
router.post('/demo', (req, res) => {
    const demoUser = {
        id: '1299394763933618239',
        username: 'Vinay',
        global_name: 'Vinay',
        avatar: null,
        email: 'admin@ticketflow.dev',
        isDemo: true
    };

    const token = 'demo-token-ticketflow-admin';
    res.json({ token, user: demoUser });
});

// 4. Current User Profile
router.get('/me', (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'Unauthorized' });

    const token = authHeader.split(' ')[1];
    if (token === 'demo-token-ticketflow-admin') {
        return res.json({
            id: '1299394763933618239',
            username: 'Vinay',
            global_name: 'Vinay',
            avatar: null,
            email: 'admin@ticketflow.dev',
            isDemo: true
        });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        res.json(decoded);
    } catch {
        res.status(401).json({ error: 'Invalid token' });
    }
});

module.exports = router;
