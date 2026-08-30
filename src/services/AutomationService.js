const { EmbedBuilder } = require('discord.js');
const Ticket = require('../database/models/Ticket.js');
const GuildSettings = require('../database/models/GuildSettings.js');
const TicketService = require('./TicketService.js');
const { logger } = require('../lib/functions/common.js');

class AutomationService {
    static interval = null;

    /**
     * Start background automation runner
     * @param {import('discord.js').Client} client 
     */
    static start(client) {
        if (this.interval) clearInterval(this.interval);

        // Run every 2 minutes
        this.interval = setInterval(() => {
            this.runAutomation(client).catch(err => {
                logger.Error('AutomationService', `Error in cycle: ${err.message}`);
            });
        }, 2 * 60 * 1000);

        logger.Info('Automation', 'Heartbeat service started (2m interval).');
    }

    /**
     * Process inactivity, auto-deletion, and SLA reminders
     * @param {import('discord.js').Client} client 
     */
    static async runAutomation(client) {
        const now = Date.now();

        // 1. Process Open/Claimed Tickets for Inactivity & SLA
        const activeTickets = await Ticket.find({ status: { $in: ['OPEN', 'CLAIMED'] } });

        for (const ticket of activeTickets) {
            try {
                const guild = client.guilds.cache.get(ticket.guildId);
                if (!guild) continue;

                const channel = guild.channels.cache.get(ticket.channelId);
                if (!channel) continue;

                const settings = await GuildSettings.findOne({ guildId: ticket.guildId }) || {};
                const inactivityHours = settings.inactivityHours || 24;
                const warningHours = settings.warningHours || Math.max(1, inactivityHours - 1);
                const slaMinutes = settings.slaResponseMinutes || 30;

                const lastActivity = new Date(ticket.lastUserActivityAt || ticket.createdAt).getTime();
                const hoursSinceActivity = (now - lastActivity) / (1000 * 60 * 60);

                // Auto-close if exceeded inactivity duration
                if (hoursSinceActivity >= inactivityHours) {
                    const botMember = guild.members.me;
                    await TicketService.closeTicket(ticket, botMember, 'Auto-closed due to inactivity', channel);
                    continue;
                }

                // Inactivity Warning
                if (hoursSinceActivity >= warningHours && !ticket.warnedForInactivity) {
                    ticket.warnedForInactivity = true;
                    await ticket.save();

                    const warnEmbed = new EmbedBuilder()
                        .setTitle('⚠️ Inactivity Warning')
                        .setDescription(`This ticket has had no activity for **${Math.floor(hoursSinceActivity)} hour(s)**.\nIt will be automatically closed soon if no response is received.`)
                        .setColor('#FEE75C');

                    await channel.send({ content: `<@${ticket.userId}>`, embeds: [warnEmbed] }).catch(() => null);
                }

                // SLA Reminder for unresponded tickets
                const minutesSinceCreated = (now - new Date(ticket.createdAt).getTime()) / (1000 * 60);
                if (!ticket.firstResponseAt && !ticket.claimedBy && minutesSinceCreated >= slaMinutes && !ticket.slaWarned) {
                    ticket.slaWarned = true;
                    await ticket.save();

                    const slaEmbed = new EmbedBuilder()
                        .setTitle('🚨 SLA Response Reminder')
                        .setDescription(`This ticket has been waiting for staff response for over **${Math.floor(minutesSinceCreated)} minute(s)**!`)
                        .setColor('#ED4245')
                        .setTimestamp();

                    let staffPings = '';
                    if (settings.staffRoleIds && settings.staffRoleIds.length > 0) {
                        staffPings = settings.staffRoleIds.map(rId => `<@&${rId}>`).join(' ');
                    }

                    await channel.send({ content: staffPings || null, embeds: [slaEmbed] }).catch(() => null);
                }
            } catch (err) {
                logger.Warn('AutomationService', `Failed processing ticket ${ticket.ticketId}: ${err.message}`);
            }
        }

        // 2. Process Auto-delete for Closed Tickets
        const closedTickets = await Ticket.find({ status: 'CLOSED' });

        for (const ticket of closedTickets) {
            try {
                const guild = client.guilds.cache.get(ticket.guildId);
                if (!guild) continue;

                const settings = await GuildSettings.findOne({ guildId: ticket.guildId }) || {};
                const autoDeleteMinutes = settings.autoDeleteMinutes || 5;

                if (autoDeleteMinutes <= 0) continue; // Never delete

                const closedAt = new Date(ticket.closedAt).getTime();
                const minutesSinceClose = (now - closedAt) / (1000 * 60);

                if (minutesSinceClose >= autoDeleteMinutes) {
                    const channel = guild.channels.cache.get(ticket.channelId);
                    if (channel) {
                        await TicketService.deleteTicket(ticket, guild.members.me, channel);
                    }
                }
            } catch (err) {
                logger.Warn('AutomationService', `Failed auto-deleting ticket ${ticket.ticketId}: ${err.message}`);
            }
        }
    }
}

module.exports = AutomationService;
