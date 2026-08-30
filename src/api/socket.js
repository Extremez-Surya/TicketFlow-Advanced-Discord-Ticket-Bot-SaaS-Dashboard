const { Server } = require('socket.io');
const { logger } = require('../lib/functions/common.js');

let io = null;

function initSocket(httpServer) {
    io = new Server(httpServer, {
        cors: {
            origin: '*',
            methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
        }
    });

    io.on('connection', (socket) => {
        const guildId = socket.handshake.query.guildId;
        if (guildId) {
            socket.join(`guild:${guildId}`);
        }

        socket.on('join_guild', (targetGuildId) => {
            socket.join(`guild:${targetGuildId}`);
        });

        socket.on('leave_guild', (targetGuildId) => {
            socket.leave(`guild:${targetGuildId}`);
        });
    });

    logger.Info('Socket.IO', 'Real-time WebSocket server initialized.');
    return io;
}

function broadcast(guildId, event, data) {
    if (!io) return;
    if (guildId) {
        io.to(`guild:${guildId}`).emit(event, data);
    } else {
        io.emit(event, data);
    }
}

function getIO() {
    return io;
}

module.exports = { initSocket, broadcast, getIO };
