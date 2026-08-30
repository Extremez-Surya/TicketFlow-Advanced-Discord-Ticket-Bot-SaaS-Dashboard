const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth.js');
const Blacklist = require('../../database/models/Blacklist.js');

module.exports = (client) => {
    // 1. Get Blacklist Entries
    router.get('/guild/:guildId', requireAuth, async (req, res) => {
        const { guildId } = req.params;

        try {
            const list = await Blacklist.find({ guildId }).sort('-createdAt').lean();

            const enriched = list.map(item => {
                let targetName = item.targetId;
                if (item.targetType === 'USER') {
                    const user = client.users.cache.get(item.targetId);
                    if (user) targetName = user.tag || user.username;
                } else if (item.targetType === 'ROLE') {
                    const guild = client.guilds.cache.get(guildId);
                    const role = guild?.roles.cache.get(item.targetId);
                    if (role) targetName = `@${role.name}`;
                }

                return {
                    ...item,
                    targetName
                };
            });

            res.json({ blacklist: enriched });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 2. Add Blacklist Entry
    router.post('/guild/:guildId', requireAuth, async (req, res) => {
        const { guildId } = req.params;
        const { targetType, targetId, reason = 'No reason provided' } = req.body;

        try {
            const cleanTargetId = targetId.replace(/[<@!&>]/g, '').trim();

            const existing = await Blacklist.findOne({ guildId, targetId: cleanTargetId });
            if (existing) {
                return res.status(400).json({ error: 'This user/role is already blacklisted.' });
            }

            const item = await Blacklist.create({
                guildId,
                targetType: targetType.toUpperCase(),
                targetId: cleanTargetId,
                reason,
                addedBy: req.user.id
            });

            res.json({ message: 'Added to blacklist', item });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 3. Remove Blacklist Entry
    router.delete('/guild/:guildId/:id', requireAuth, async (req, res) => {
        const { guildId, id } = req.params;

        try {
            await Blacklist.deleteOne({ guildId, _id: id });
            res.json({ message: 'Removed from blacklist' });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    return router;
};
