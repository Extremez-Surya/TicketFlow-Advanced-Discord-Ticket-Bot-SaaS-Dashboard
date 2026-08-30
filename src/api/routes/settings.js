const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth.js');
const GuildSettings = require('../../database/models/GuildSettings.js');
const { broadcast } = require('../socket.js');

module.exports = () => {
    // 1. Get Guild Settings
    router.get('/guild/:guildId', requireAuth, async (req, res) => {
        const { guildId } = req.params;

        try {
            let settings = await GuildSettings.findOne({ guildId }).lean();
            if (!settings) {
                settings = await GuildSettings.create({ guildId });
            }

            res.json({ settings });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 2. Update Guild Settings
    router.put('/guild/:guildId', requireAuth, async (req, res) => {
        const { guildId } = req.params;
        const updates = req.body;

        try {
            const settings = await GuildSettings.findOneAndUpdate(
                { guildId },
                { $set: updates },
                { upsert: true, new: true }
            );

            broadcast(guildId, 'settings.updated', settings);
            res.json({ message: 'Settings updated successfully', settings });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    return router;
};
