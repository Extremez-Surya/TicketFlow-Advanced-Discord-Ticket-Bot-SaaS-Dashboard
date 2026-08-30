const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth.js');
const Ticket = require('../../database/models/Ticket.js');
const TicketService = require('../../services/TicketService.js');
const TranscriptService = require('../../services/TranscriptService.js');
const { broadcast } = require('../socket.js');

module.exports = (client) => {
    // 1. List Tickets (Search, Filter, Paginate)
    router.get('/guild/:guildId', requireAuth, async (req, res) => {
        const { guildId } = req.params;
        const {
            status,
            priority,
            optionId,
            claimedBy,
            search,
            page = 1,
            limit = 20,
            sort = '-createdAt'
        } = req.query;

        try {
            const query = { guildId };

            if (status && status !== 'ALL') {
                if (status === 'ACTIVE') {
                    query.status = { $in: ['OPEN', 'CLAIMED'] };
                } else {
                    query.status = status;
                }
            }

            if (priority && priority !== 'ALL') {
                query.priority = priority;
            }

            if (optionId && optionId !== 'ALL') {
                query.optionId = optionId;
            }

            if (claimedBy && claimedBy !== 'ALL') {
                query.claimedBy = claimedBy === 'UNASSIGNED' ? null : claimedBy;
            }

            if (search) {
                const searchRegex = new RegExp(search, 'i');
                query.$or = [
                    { ticketId: searchRegex },
                    { userId: searchRegex },
                    { optionId: searchRegex }
                ];
            }

            const pageNum = parseInt(page, 10) || 1;
            const limitNum = Math.min(parseInt(limit, 10) || 20, 100);
            const skip = (pageNum - 1) * limitNum;

            const [tickets, total] = await Promise.all([
                Ticket.find(query).sort(sort).skip(skip).limit(limitNum).lean(),
                Ticket.countDocuments(query)
            ]);

            // Enrich with Discord user data from cache
            const enriched = tickets.map(t => {
                const discordUser = client.users.cache.get(t.userId);
                const staffUser = t.claimedBy ? client.users.cache.get(t.claimedBy) : null;

                return {
                    ...t,
                    user: discordUser ? {
                        id: discordUser.id,
                        username: discordUser.username,
                        global_name: discordUser.global_name,
                        avatar: discordUser.avatarURL({ dynamic: true })
                    } : { id: t.userId, username: 'Unknown User', avatar: null },
                    assignedStaff: staffUser ? {
                        id: staffUser.id,
                        username: staffUser.username,
                        global_name: staffUser.global_name,
                        avatar: staffUser.avatarURL({ dynamic: true })
                    } : null
                };
            });

            res.json({
                tickets: enriched,
                pagination: {
                    total,
                    page: pageNum,
                    limit: limitNum,
                    pages: Math.ceil(total / limitNum)
                }
            });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 2. Get Single Ticket Details
    router.get('/guild/:guildId/:ticketId', requireAuth, async (req, res) => {
        const { guildId, ticketId } = req.params;

        try {
            const ticket = await Ticket.findOne({ guildId, ticketId }).lean();
            if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

            const discordUser = client.users.cache.get(ticket.userId) || await client.users.fetch(ticket.userId).catch(() => null);
            const staffUser = ticket.claimedBy ? (client.users.cache.get(ticket.claimedBy) || await client.users.fetch(ticket.claimedBy).catch(() => null)) : null;

            const enriched = {
                ...ticket,
                user: discordUser ? {
                    id: discordUser.id,
                    username: discordUser.username,
                    global_name: discordUser.global_name,
                    avatar: discordUser.avatarURL({ dynamic: true })
                } : { id: ticket.userId, username: 'Unknown User', avatar: null },
                assignedStaff: staffUser ? {
                    id: staffUser.id,
                    username: staffUser.username,
                    global_name: staffUser.global_name,
                    avatar: staffUser.avatarURL({ dynamic: true })
                } : null
            };

            res.json(enriched);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 3. Claim Ticket
    router.post('/guild/:guildId/:ticketId/claim', requireAuth, async (req, res) => {
        const { guildId, ticketId } = req.params;
        const staffId = req.user.id;

        try {
            const ticket = await Ticket.findOne({ guildId, ticketId });
            if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

            const guild = client.guilds.cache.get(guildId);
            const member = guild ? await guild.members.fetch(staffId).catch(() => null) : null;
            const channel = guild ? guild.channels.cache.get(ticket.channelId) : null;

            await TicketService.claimTicket(ticket, member || { id: staffId, user: { tag: req.user.username } }, channel);

            broadcast(guildId, 'ticket.claimed', { ticketId, staffId, staffName: req.user.username });
            broadcast(guildId, 'activity.new', {
                text: `${req.user.username} claimed ticket ${ticket.ticketId}`,
                type: 'CLAIM',
                time: new Date()
            });

            res.json({ message: 'Ticket claimed successfully', ticket });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 4. Unclaim Ticket
    router.post('/guild/:guildId/:ticketId/unclaim', requireAuth, async (req, res) => {
        const { guildId, ticketId } = req.params;

        try {
            const ticket = await Ticket.findOne({ guildId, ticketId });
            if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

            ticket.claimedBy = null;
            ticket.status = 'OPEN';
            ticket.history.push({
                action: 'TICKET_UNCLAIMED',
                userId: req.user.id,
                details: `Unclaimed via dashboard by ${req.user.username}`
            });
            await ticket.save();

            const guild = client.guilds.cache.get(guildId);
            const channel = guild ? guild.channels.cache.get(ticket.channelId) : null;
            if (channel) {
                await TicketService.updateWelcomeEmbed(ticket, channel, guild);
            }

            broadcast(guildId, 'ticket.unclaimed', { ticketId });
            res.json({ message: 'Ticket unclaimed', ticket });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 5. Close Ticket
    router.post('/guild/:guildId/:ticketId/close', requireAuth, async (req, res) => {
        const { guildId, ticketId } = req.params;
        const { reason = 'Closed via dashboard' } = req.body;

        try {
            const ticket = await Ticket.findOne({ guildId, ticketId });
            if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

            const guild = client.guilds.cache.get(guildId);
            const member = guild ? await guild.members.fetch(req.user.id).catch(() => null) : null;
            const channel = guild ? guild.channels.cache.get(ticket.channelId) : null;

            await TicketService.closeTicket(ticket, member || { id: req.user.id, user: { tag: req.user.username } }, reason, channel);

            broadcast(guildId, 'ticket.closed', { ticketId, reason });
            broadcast(guildId, 'activity.new', {
                text: `${req.user.username} closed ticket ${ticket.ticketId}`,
                type: 'CLOSE',
                time: new Date()
            });

            res.json({ message: 'Ticket closed', ticket });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 6. Reopen Ticket
    router.post('/guild/:guildId/:ticketId/reopen', requireAuth, async (req, res) => {
        const { guildId, ticketId } = req.params;

        try {
            const ticket = await Ticket.findOne({ guildId, ticketId });
            if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

            const guild = client.guilds.cache.get(guildId);
            const member = guild ? await guild.members.fetch(req.user.id).catch(() => null) : null;
            const channel = guild ? guild.channels.cache.get(ticket.channelId) : null;

            await TicketService.reopenTicket(ticket, member || { id: req.user.id, user: { tag: req.user.username } }, channel);

            broadcast(guildId, 'ticket.reopened', { ticketId });
            res.json({ message: 'Ticket reopened', ticket });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 7. Update Priority
    router.patch('/guild/:guildId/:ticketId/priority', requireAuth, async (req, res) => {
        const { guildId, ticketId } = req.params;
        const { priority } = req.body;

        try {
            const ticket = await Ticket.findOne({ guildId, ticketId });
            if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

            const guild = client.guilds.cache.get(guildId);
            const member = guild ? await guild.members.fetch(req.user.id).catch(() => null) : null;
            const channel = guild ? guild.channels.cache.get(ticket.channelId) : null;

            await TicketService.setPriority(ticket, member || { id: req.user.id, user: { tag: req.user.username } }, priority, channel);

            broadcast(guildId, 'ticket.priorityChanged', { ticketId, priority });
            res.json({ message: 'Priority updated', priority, ticket });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 8. Delete Ticket Channel
    router.delete('/guild/:guildId/:ticketId', requireAuth, async (req, res) => {
        const { guildId, ticketId } = req.params;

        try {
            const ticket = await Ticket.findOne({ guildId, ticketId });
            if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

            const guild = client.guilds.cache.get(guildId);
            const member = guild ? await guild.members.fetch(req.user.id).catch(() => null) : null;
            const channel = guild ? guild.channels.cache.get(ticket.channelId) : null;

            await TicketService.deleteTicket(ticket, member || { id: req.user.id, user: { tag: req.user.username } }, channel);

            broadcast(guildId, 'ticket.deleted', { ticketId });
            res.json({ message: 'Ticket deleted' });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    return router;
};
