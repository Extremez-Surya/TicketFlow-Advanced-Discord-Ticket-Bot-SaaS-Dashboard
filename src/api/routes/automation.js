const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth.js');
const GuildSettings = require('../../database/models/GuildSettings.js');
const { broadcast } = require('../socket.js');

module.exports = () => {
    // 1. Get Automation Configuration
    router.get('/guild/:guildId', requireAuth, async (req, res) => {
        const { guildId } = req.params;

        try {
            const settings = await GuildSettings.findOne({ guildId }) || {};

            res.json({
                autoClose: {
                    enabled: (settings.inactivityHours || 24) > 0,
                    inactivityHours: settings.inactivityHours || 24,
                    warningHours: settings.warningHours || 23
                },
                autoDelete: {
                    enabled: (settings.autoDeleteMinutes || 5) > 0,
                    autoDeleteMinutes: settings.autoDeleteMinutes || 5
                },
                sla: {
                    enabled: (settings.slaResponseMinutes || 30) > 0,
                    slaResponseMinutes: settings.slaResponseMinutes || 30
                }
            });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 2. Update Automation Configuration
    router.put('/guild/:guildId', requireAuth, async (req, res) => {
        const { guildId } = req.params;
        const { autoClose, autoDelete, sla } = req.body;

        try {
            const updateFields = {};

            if (autoClose) {
                updateFields.inactivityHours = autoClose.enabled ? (parseInt(autoClose.inactivityHours, 10) || 24) : 0;
                updateFields.warningHours = autoClose.enabled ? (parseInt(autoClose.warningHours, 10) || 23) : 0;
            }

            if (autoDelete) {
                updateFields.autoDeleteMinutes = autoDelete.enabled ? (parseInt(autoDelete.autoDeleteMinutes, 10) || 5) : 0;
            }

            if (sla) {
                updateFields.slaResponseMinutes = sla.enabled ? (parseInt(sla.slaResponseMinutes, 10) || 30) : 0;
            }

            const settings = await GuildSettings.findOneAndUpdate(
                { guildId },
                { $set: updateFields },
                { upsert: true, new: true }
            );

            broadcast(guildId, 'settings.updated', settings);
            res.json({ message: 'Automation settings updated successfully', settings });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    return router;
};
