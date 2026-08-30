const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth.js');
const Panel = require('../../database/models/Panel.js');
const TicketOption = require('../../database/models/TicketOption.js');
const PanelService = require('../../services/PanelService.js');
const { broadcast } = require('../socket.js');

module.exports = (client) => {
    // 1. Get All Panels and their Options for a Guild
    router.get('/guild/:guildId', requireAuth, async (req, res) => {
        const { guildId } = req.params;

        try {
            const panels = await Panel.find({ guildId }).lean();
            const options = await TicketOption.find({ guildId }).lean();

            const enrichedPanels = panels.map(p => ({
                ...p,
                options: options.filter(o => o.panelId === p.panelId)
            }));

            res.json({ panels: enrichedPanels, allOptions: options });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 2. Create Panel
    router.post('/guild/:guildId', requireAuth, async (req, res) => {
        const { guildId } = req.params;
        const {
            panelId,
            name,
            title,
            description,
            color = '#1A73E8',
            uiType = 'BUTTONS',
            thumbnailUrl,
            bannerUrl,
            footerText
        } = req.body;

        try {
            const rawId = panelId || name || title || ('panel_' + Date.now());
            let cleanPanelId = String(rawId).toLowerCase().replace(/[^a-z0-9_-]/g, '');
            if (!cleanPanelId) cleanPanelId = 'panel_' + Date.now();

            // Check if already exists, make unique if needed
            let finalPanelId = cleanPanelId;
            const existing = await Panel.findOne({ guildId, panelId: finalPanelId });
            if (existing) {
                finalPanelId = `${cleanPanelId}_${Date.now().toString().slice(-4)}`;
            }

            const panel = await Panel.create({
                guildId,
                panelId: finalPanelId,
                name: name || title || finalPanelId,
                title: title || name || 'Support Tickets',
                description: description || 'Select an option below to create a support ticket.',
                color,
                uiType,
                thumbnailUrl: thumbnailUrl || null,
                bannerUrl: bannerUrl || null,
                footerText: footerText || null
            });

            broadcast(guildId, 'panel.created', panel);
            res.json({ message: 'Panel created successfully', panel });
        } catch (err) {
            console.error('Error creating panel:', err);
            res.status(500).json({ error: err.message });
        }
    });

    // 3. Update Panel
    router.put('/guild/:guildId/:panelId', requireAuth, async (req, res) => {
        const { guildId, panelId } = req.params;
        const updateData = req.body;

        try {
            const query = {
                guildId,
                $or: [
                    { panelId },
                    ...(panelId.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: panelId }] : [])
                ]
            };

            const panel = await Panel.findOneAndUpdate(
                query,
                { $set: updateData },
                { new: true }
            );

            if (!panel) return res.status(404).json({ error: 'Panel not found' });

            broadcast(guildId, 'panel.updated', panel);
            res.json({ message: 'Panel updated', panel });
        } catch (err) {
            console.error('Error updating panel:', err);
            res.status(500).json({ error: err.message });
        }
    });

    // 4. Delete Panel
    router.delete('/guild/:guildId/:panelId', requireAuth, async (req, res) => {
        const { guildId, panelId } = req.params;

        try {
            const query = {
                guildId,
                $or: [
                    { panelId },
                    ...(panelId.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: panelId }] : [])
                ]
            };

            const panel = await Panel.findOne(query);
            if (panel) {
                await Panel.deleteOne({ _id: panel._id });
                await TicketOption.deleteMany({ guildId, panelId: panel.panelId });
                broadcast(guildId, 'panel.deleted', { panelId: panel.panelId });
            }

            res.json({ message: 'Panel and associated options deleted' });
        } catch (err) {
            console.error('Error deleting panel:', err);
            res.status(500).json({ error: err.message });
        }
    });

    // 5. Add / Update Ticket Option for a Panel
    router.post('/guild/:guildId/:panelId/options', requireAuth, async (req, res) => {
        const { guildId, panelId } = req.params;
        const optionData = req.body;

        try {
            const query = {
                guildId,
                $or: [
                    { panelId },
                    ...(panelId.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: panelId }] : [])
                ]
            };

            const panel = await Panel.findOne(query);
            const actualPanelId = panel ? panel.panelId : panelId;

            const rawOptionId = optionData.optionId || optionData.label || ('opt_' + Date.now());
            let cleanOptionId = String(rawOptionId).toLowerCase().replace(/[^a-z0-9_-]/g, '');
            if (!cleanOptionId) cleanOptionId = 'opt_' + Date.now();

            const option = await TicketOption.findOneAndUpdate(
                { guildId, panelId: actualPanelId, optionId: cleanOptionId },
                {
                    $set: {
                        guildId,
                        panelId: actualPanelId,
                        optionId: cleanOptionId,
                        label: optionData.label || 'Support',
                        description: optionData.description || '',
                        emoji: optionData.emoji || '🎫',
                        style: optionData.style || 'PRIMARY',
                        categoryId: optionData.categoryId || null,
                        namingTemplate: optionData.namingTemplate || 'ticket-{ticketId}',
                        staffRoleIds: optionData.staffRoleIds || [],
                        notificationRoleIds: optionData.notificationRoleIds || [],
                        allowedRoleIds: optionData.allowedRoleIds || [],
                        blockedRoleIds: optionData.blockedRoleIds || [],
                        maxOpenTickets: optionData.maxOpenTickets || 1,
                        cooldownMinutes: optionData.cooldownMinutes || 0,
                        defaultPriority: optionData.defaultPriority || 'MEDIUM',
                        welcomeMessage: optionData.welcomeMessage || 'Thank you for contacting support! Staff will assist you shortly.',
                        faqTitle: optionData.faqTitle || null,
                        faqContent: optionData.faqContent || null,
                        faqLink: optionData.faqLink || null,
                        enabled: optionData.enabled !== false,
                        formQuestions: optionData.formQuestions || []
                    }
                },
                { upsert: true, new: true }
            );

            broadcast(guildId, 'option.saved', option);
            res.json({ message: 'Option saved successfully', option });
        } catch (err) {
            console.error('Error saving option:', err);
            res.status(500).json({ error: err.message });
        }
    });

    // 6. Delete Ticket Option
    router.delete('/guild/:guildId/:panelId/options/:optionId', requireAuth, async (req, res) => {
        const { guildId, panelId, optionId } = req.params;

        try {
            const query = {
                guildId,
                $or: [
                    { panelId },
                    ...(panelId.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: panelId }] : [])
                ]
            };

            const panel = await Panel.findOne(query);
            const actualPanelId = panel ? panel.panelId : panelId;

            await TicketOption.deleteOne({ guildId, panelId: actualPanelId, optionId });
            broadcast(guildId, 'option.deleted', { panelId: actualPanelId, optionId });
            res.json({ message: 'Option deleted' });
        } catch (err) {
            console.error('Error deleting option:', err);
            res.status(500).json({ error: err.message });
        }
    });

    // 7. Publish Panel to Discord Channel
    router.post('/guild/:guildId/:panelId/publish', requireAuth, async (req, res) => {
        const { guildId, panelId } = req.params;
        const { channelId } = req.body;

        try {
            const guild = client.guilds.cache.get(guildId);
            if (!guild) return res.status(404).json({ error: 'Discord server not found or bot is not in the server' });

            const targetChannel = guild.channels.cache.get(channelId);
            if (!targetChannel) return res.status(404).json({ error: 'Target Discord channel not found' });

            const query = {
                guildId,
                $or: [
                    { panelId },
                    ...(panelId.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: panelId }] : [])
                ]
            };

            const panel = await Panel.findOne(query);
            if (!panel) return res.status(404).json({ error: 'Panel not found' });

            const options = await TicketOption.find({ guildId, panelId: panel.panelId, enabled: true });
            if (options.length === 0) {
                return res.status(400).json({ error: 'Cannot publish a panel with 0 enabled options. Add options first!' });
            }

            const embed = PanelService.buildPanelEmbed(panel);
            const components = PanelService.buildPanelComponents(panel, options);

            const msg = await targetChannel.send({ embeds: [embed], components });

            panel.channelId = channelId;
            panel.messageId = msg.id;
            await panel.save();

            broadcast(guildId, 'panel.published', { panelId: panel.panelId, channelId, messageId: msg.id });
            res.json({ message: `Panel published successfully to #${targetChannel.name}!`, messageId: msg.id });
        } catch (err) {
            console.error('Error publishing panel:', err);
            res.status(500).json({ error: err.message });
        }
    });

    return router;
};
