const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth.js');
const GuildSettings = require('../../database/models/GuildSettings.js');

module.exports = (client) => {
    // 1. Get Accessible Guilds for authenticated user
    router.get('/', requireAuth, async (req, res) => {
        try {
            const botGuilds = client.guilds.cache;
            const accessibleGuilds = [];
            const userGuilds = req.user.guilds || [];

            for (const [guildId, guild] of botGuilds) {
                // Find if user is in this guild with admin perms, or is bot developer
                const userGuild = userGuilds.find(g => g.id === guildId);
                const isAdmin = userGuild && (userGuild.owner || (BigInt(userGuild.permissions) & BigInt(0x8)) === BigInt(0x8));
                const isDev = client.config?.developerIds?.includes(req.user.id);

                if (isAdmin || isDev || userGuilds.length === 0) {
                    const settings = await GuildSettings.findOne({ guildId }) || {};

                    accessibleGuilds.push({
                        id: guild.id,
                        name: guild.name,
                        icon: guild.iconURL({ dynamic: true }),
                        memberCount: guild.memberCount,
                        ownerId: guild.ownerId,
                        botJoined: true,
                        ticketCount: settings.ticketCount || 0
                    });
                }
            }

            res.json({ guilds: accessibleGuilds });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 2. Get Single Guild Metadata
    router.get('/:guildId', requireAuth, async (req, res) => {
        const { guildId } = req.params;
        const guild = client.guilds.cache.get(guildId);

        if (!guild) {
            return res.status(404).json({ error: 'Bot is not in this guild or guild not found' });
        }

        const settings = await GuildSettings.findOne({ guildId }) || {};

        res.json({
            id: guild.id,
            name: guild.name,
            icon: guild.iconURL({ dynamic: true }),
            memberCount: guild.memberCount,
            ownerId: guild.ownerId,
            settings
        });
    });

    // 3. Get Guild Channels (Categories & Text Channels)
    router.get('/:guildId/channels', requireAuth, async (req, res) => {
        const { guildId } = req.params;
        const guild = client.guilds.cache.get(guildId);
        if (!guild) return res.status(404).json({ error: 'Guild not found' });

        try {
            const channels = guild.channels.cache.map(c => ({
                id: c.id,
                name: c.name,
                type: c.type, // 0 = Text, 4 = Category, 2 = Voice, 5 = Announcement
                parentId: c.parentId,
                position: c.position
            })).sort((a, b) => a.position - b.position);

            const categories = channels.filter(c => c.type === 4);
            const textChannels = channels.filter(c => c.type === 0 || c.type === 5);

            res.json({ channels, categories, textChannels });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 4. Get Guild Roles
    router.get('/:guildId/roles', requireAuth, async (req, res) => {
        const { guildId } = req.params;
        const guild = client.guilds.cache.get(guildId);
        if (!guild) return res.status(404).json({ error: 'Guild not found' });

        try {
            const roles = guild.roles.cache.map(r => ({
                id: r.id,
                name: r.name,
                color: r.hexColor,
                position: r.position,
                managed: r.managed,
                memberCount: r.members.size
            })).filter(r => r.name !== '@everyone').sort((a, b) => b.position - a.position);

            res.json({ roles });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 5. Bot Health & System Status
    router.get('/:guildId/bot-status', requireAuth, (req, res) => {
        res.json({
            status: client.isReady() ? 'ONLINE' : 'OFFLINE',
            ping: client.ws.ping,
            uptime: client.uptime,
            guildCount: client.guilds.cache.size,
            userCount: client.users.cache.size,
            version: '1.0.0'
        });
    });

    return router;
};
