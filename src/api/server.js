const express = require('express');
const http = require('http');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { initSocket } = require('./socket.js');
const { logger } = require('../lib/functions/common.js');

// Routes
const authRoutes = require('./routes/auth.js');
const guildsRoutes = require('./routes/guilds.js');
const ticketsRoutes = require('./routes/tickets.js');
const panelsRoutes = require('./routes/panels.js');
const staffRoutes = require('./routes/staff.js');
const automationRoutes = require('./routes/automation.js');
const knowledgeRoutes = require('./routes/knowledge.js');
const blacklistRoutes = require('./routes/blacklist.js');
const analyticsRoutes = require('./routes/analytics.js');
const settingsRoutes = require('./routes/settings.js');

function startApiServer(client) {
    const app = express();
    const server = http.createServer(app);

    const PORT = process.env.API_PORT || process.env.PORT || 4000;

    // Middleware
    app.use(cors({
        origin: '*',
        credentials: true
    }));
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use(cookieParser());

    // Initialize Socket.IO
    initSocket(server);

    // Mount Routes
    app.use('/api/auth', authRoutes);
    app.use('/api/guilds', guildsRoutes(client));
    app.use('/api/tickets', ticketsRoutes(client));
    app.use('/api/panels', panelsRoutes(client));
    app.use('/api/staff', staffRoutes(client));
    app.use('/api/automation', automationRoutes());
    app.use('/api/knowledge', knowledgeRoutes());
    app.use('/api/blacklist', blacklistRoutes(client));
    app.use('/api/analytics', analyticsRoutes());
    app.use('/api/settings', settingsRoutes());

    // Health check
    app.get('/api/health', (req, res) => {
        res.json({
            status: 'ok',
            botOnline: client ? client.isReady() : false,
            timestamp: new Date().toISOString()
        });
    });

    // Root route handler & redirect to Next.js Dashboard
    app.get('/', (req, res) => {
        res.send(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>TicketFlow API Server</title>
                <meta http-equiv="refresh" content="1;url=http://localhost:3000" />
                <style>
                    body { background: #0B1120; color: #F8FAFC; font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; text-align: center; }
                    .card { background: #111827; border: 1px solid #243044; padding: 32px; border-radius: 16px; max-width: 420px; box-shadow: 0 10px 25px rgba(0,0,0,0.5); }
                    .btn { display: inline-block; background: #5865F2; color: white; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: bold; margin-top: 16px; }
                </style>
            </head>
            <body>
                <div class="card">
                    <h2 style="margin: 0 0 8px;">🎫 TicketFlow Backend Active</h2>
                    <p style="color: #94A3B8; font-size: 14px; margin: 0 0 16px;">The API & WebSocket server is running on port 4000.<br/>Redirecting to the Web Dashboard...</p>
                    <a href="http://localhost:3000" class="btn">Open Web Dashboard (Port 3000)</a>
                </div>
            </body>
            </html>
        `);
    });

    server.listen(PORT, () => {
        logger.Info('API Server', `TicketFlow API & WebSockets running on http://localhost:${PORT}`);
    });

    return { app, server };
}

module.exports = { startApiServer };
