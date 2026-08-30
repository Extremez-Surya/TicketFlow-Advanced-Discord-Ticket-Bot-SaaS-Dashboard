const { EmbedBuilder } = require('discord.js');
const GuildSettings = require('../database/models/GuildSettings.js');
const { logger } = require('../lib/functions/common.js');

class LogService {
    /**
     * Send log embed to configured log channel
     * @param {import('discord.js').Guild} guild 
     * @param {Object} options 
     */
    static async log(guild, { title, description, color = '#5865F2', fields = [], author, footer }) {
        try {
            if (!guild) return;
            const settings = await GuildSettings.findOne({ guildId: guild.id });
            if (!settings || !settings.logChannelId) return;

            const channel = guild.channels.cache.get(settings.logChannelId) || await guild.channels.fetch(settings.logChannelId).catch(() => null);
            if (!channel || !channel.isTextBased()) return;

            const embed = new EmbedBuilder()
                .setTitle(title)
                .setDescription(description || null)
                .setColor(color)
                .setTimestamp();

            if (fields.length > 0) embed.addFields(fields);
            if (author) embed.setAuthor(author);
            if (footer) embed.setFooter({ text: footer });

            await channel.send({ embeds: [embed] });
        } catch (error) {
            logger.Error('LogService', `Failed to send log: ${error.message}`);
        }
    }

    static async logTicketCreated(guild, ticket, user, option) {
        return this.log(guild, {
            title: '🎫 Ticket Created',
            color: '#57F287',
            fields: [
                { name: 'Ticket ID', value: `\`${ticket.ticketId}\``, inline: true },
                { name: 'User', value: `<@${user.id}> (\`${user.id}\`)`, inline: true },
                { name: 'Category / Option', value: option.label || ticket.optionId, inline: true },
                { name: 'Channel', value: `<#${ticket.channelId}>`, inline: true },
                { name: 'Priority', value: ticket.priority, inline: true }
            ]
        });
    }

    static async logTicketClaimed(guild, ticket, staffUser) {
        return this.log(guild, {
            title: '🙋 Ticket Claimed',
            color: '#FEE75C',
            fields: [
                { name: 'Ticket ID', value: `\`${ticket.ticketId}\``, inline: true },
                { name: 'Claimed By', value: `<@${staffUser.id}> (\`${staffUser.id}\`)`, inline: true },
                { name: 'Channel', value: `<#${ticket.channelId}>`, inline: true }
            ]
        });
    }

    static async logTicketClosed(guild, ticket, closedByUser, reason) {
        return this.log(guild, {
            title: '🔒 Ticket Closed',
            color: '#ED4245',
            fields: [
                { name: 'Ticket ID', value: `\`${ticket.ticketId}\``, inline: true },
                { name: 'Closed By', value: `<@${closedByUser.id}>`, inline: true },
                { name: 'Owner', value: `<@${ticket.userId}>`, inline: true },
                { name: 'Reason', value: reason || 'No reason provided', inline: false }
            ]
        });
    }

    static async logTicketReopened(guild, ticket, user) {
        return this.log(guild, {
            title: '♻️ Ticket Reopened',
            color: '#3BA55C',
            fields: [
                { name: 'Ticket ID', value: `\`${ticket.ticketId}\``, inline: true },
                { name: 'Reopened By', value: `<@${user.id}>`, inline: true },
                { name: 'Channel', value: `<#${ticket.channelId}>`, inline: true }
            ]
        });
    }

    static async logTicketDeleted(guild, ticket, user) {
        return this.log(guild, {
            title: '🗑️ Ticket Deleted',
            color: '#747F8D',
            fields: [
                { name: 'Ticket ID', value: `\`${ticket.ticketId}\``, inline: true },
                { name: 'Deleted By', value: `<@${user.id}>`, inline: true },
                { name: 'Owner', value: `<@${ticket.userId}>`, inline: true }
            ]
        });
    }

    static async logTicketPriority(guild, ticket, user, oldPriority, newPriority) {
        return this.log(guild, {
            title: '🚨 Priority Changed',
            color: '#E67E22',
            fields: [
                { name: 'Ticket ID', value: `\`${ticket.ticketId}\``, inline: true },
                { name: 'Changed By', value: `<@${user.id}>`, inline: true },
                { name: 'Priority', value: `${oldPriority} ➔ **${newPriority}**`, inline: true }
            ]
        });
    }

    static async logTicketTransfer(guild, ticket, user, oldOption, newOption) {
        return this.log(guild, {
            title: '🔄 Ticket Transferred',
            color: '#9B59B6',
            fields: [
                { name: 'Ticket ID', value: `\`${ticket.ticketId}\``, inline: true },
                { name: 'Transferred By', value: `<@${user.id}>`, inline: true },
                { name: 'Route', value: `${oldOption} ➔ **${newOption}**`, inline: false }
            ]
        });
    }

    static async logParticipant(guild, ticket, actor, targetUser, action) {
        return this.log(guild, {
            title: action === 'ADD' ? '👥 User Added' : '👤 User Removed',
            color: action === 'ADD' ? '#2ECC71' : '#E74C3C',
            fields: [
                { name: 'Ticket ID', value: `\`${ticket.ticketId}\``, inline: true },
                { name: 'Target User', value: `<@${targetUser.id}>`, inline: true },
                { name: 'Action By', value: `<@${actor.id}>`, inline: true }
            ]
        });
    }

    static async logFeedback(guild, ticket, rating, comment) {
        const stars = '⭐'.repeat(rating);
        return this.log(guild, {
            title: '🌟 Feedback Received',
            color: '#F1C40F',
            fields: [
                { name: 'Ticket ID', value: `\`${ticket.ticketId}\``, inline: true },
                { name: 'Rating', value: `${stars} (${rating}/5)`, inline: true },
                { name: 'Staff Assigned', value: ticket.claimedBy ? `<@${ticket.claimedBy}>` : 'None', inline: true },
                { name: 'Comment', value: comment || 'No comment', inline: false }
            ]
        });
    }
}

module.exports = LogService;
