const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth.js');
const Ticket = require('../../database/models/Ticket.js');
const Feedback = require('../../database/models/Feedback.js');
const GuildSettings = require('../../database/models/GuildSettings.js');

module.exports = (client) => {
    router.get('/guild/:guildId', requireAuth, async (req, res) => {
        const { guildId } = req.params;

        try {
            const guild = client.guilds.cache.get(guildId);
            const settings = await GuildSettings.findOne({ guildId }) || {};
            const staffRoleIds = settings.staffRoleIds || [];

            // Get staff members from roles
            const staffMembers = new Map();

            if (guild) {
                for (const roleId of staffRoleIds) {
                    const role = guild.roles.cache.get(roleId);
                    if (role) {
                        for (const [memberId, member] of role.members) {
                            if (!member.user.bot && !staffMembers.has(memberId)) {
                                staffMembers.set(memberId, {
                                    id: memberId,
                                    username: member.user.username,
                                    global_name: member.user.global_name,
                                    avatar: member.user.avatarURL({ dynamic: true }),
                                    roles: member.roles.cache.filter(r => r.name !== '@everyone').map(r => ({ id: r.id, name: r.name, color: r.hexColor }))
                                });
                            }
                        }
                    }
                }
            }

            // Also find all users who have claimed or closed tickets
            const tickets = await Ticket.find({ guildId });
            for (const t of tickets) {
                if (t.claimedBy && !staffMembers.has(t.claimedBy)) {
                    const user = client.users.cache.get(t.claimedBy) || await client.users.fetch(t.claimedBy).catch(() => null);
                    if (user) {
                        staffMembers.set(t.claimedBy, {
                            id: t.claimedBy,
                            username: user.username,
                            global_name: user.global_name,
                            avatar: user.avatarURL({ dynamic: true }),
                            roles: []
                        });
                    }
                }
            }

            // Aggregate metrics
            const feedbacks = await Feedback.find({ guildId });

            const staffList = Array.from(staffMembers.values()).map(staff => {
                const staffTickets = tickets.filter(t => t.claimedBy === staff.id);
                const openCount = staffTickets.filter(t => t.status === 'OPEN' || t.status === 'CLAIMED').length;
                const resolvedCount = staffTickets.filter(t => t.status === 'CLOSED').length;

                // Calculate average response time
                const responseTimes = staffTickets
                    .filter(t => t.firstResponseAt && t.createdAt)
                    .map(t => (new Date(t.firstResponseAt).getTime() - new Date(t.createdAt).getTime()) / (1000 * 60));
                
                const avgResponseMinutes = responseTimes.length > 0
                    ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
                    : 0;

                // Feedbacks
                const staffFeedbacks = feedbacks.filter(f => f.staffId === staff.id);
                const avgRating = staffFeedbacks.length > 0
                    ? (staffFeedbacks.reduce((a, b) => a + b.rating, 0) / staffFeedbacks.length).toFixed(1)
                    : '5.0';

                return {
                    ...staff,
                    openTickets: openCount,
                    resolvedTickets: resolvedCount,
                    avgResponseMinutes,
                    rating: parseFloat(avgRating),
                    ratingCount: staffFeedbacks.length
                };
            });

            res.json({ staff: staffList });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    return router;
};
