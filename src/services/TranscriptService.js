const discordTranscripts = require('discord-html-transcripts');
const { AttachmentBuilder, EmbedBuilder } = require('discord.js');
const GuildSettings = require('../database/models/GuildSettings.js');
const { logger } = require('../lib/functions/common.js');

class TranscriptService {
    /**
     * Generate HTML and TXT transcript for a ticket channel
     * @param {import('discord.js').TextChannel} channel 
     * @param {Object} ticket 
     * @returns {Promise<{attachment: AttachmentBuilder, txtAttachment: AttachmentBuilder}|null>}
     */
    static async generateTranscript(channel, ticket) {
        try {
            // Generate HTML transcript
            const htmlAttachment = await discordTranscripts.createTranscript(channel, {
                limit: -1,
                fileName: `transcript-${ticket.ticketId}.html`,
                returnType: 'attachment',
                poweredBy: false,
                saveImages: true,
                footerText: `Ticket ${ticket.ticketId} • Generated via Support Bot`
            });

            return htmlAttachment;
        } catch (error) {
            logger.Error('TranscriptService', `HTML generation failed: ${error.message}. Generating TXT fallback.`);
            
            // Fallback TXT generation
            try {
                const messages = await channel.messages.fetch({ limit: 100 });
                const sorted = Array.from(messages.values()).reverse();
                
                let text = `========================================================\n`;
                text += `TRANSCRIPT FOR TICKET ${ticket.ticketId}\n`;
                text += `Guild ID: ${ticket.guildId}\n`;
                text += `Created by: ${ticket.userId}\n`;
                text += `Closed at: ${new Date().toISOString()}\n`;
                text += `========================================================\n\n`;

                for (const msg of sorted) {
                    const time = msg.createdAt.toISOString();
                    const author = `${msg.author.tag} (${msg.author.id})`;
                    text += `[${time}] ${author}: ${msg.content || ''}\n`;
                    if (msg.attachments.size > 0) {
                        msg.attachments.forEach(att => {
                            text += `  [Attachment: ${att.url}]\n`;
                        });
                    }
                }

                return new AttachmentBuilder(Buffer.from(text, 'utf-8'), { name: `transcript-${ticket.ticketId}.txt` });
            } catch (err2) {
                logger.Error('TranscriptService', `TXT Fallback failed: ${err2.message}`);
                return null;
            }
        }
    }

    /**
     * Send transcript to the guild's transcript channel and DM the user
     * @param {import('discord.js').Guild} guild 
     * @param {import('discord.js').TextChannel} channel 
     * @param {Object} ticket 
     * @param {import('discord.js').User} closedByUser 
     */
    static async sendTranscript(guild, channel, ticket, closedByUser) {
        try {
            const attachment = await this.generateTranscript(channel, ticket);
            if (!attachment) return;

            const settings = await GuildSettings.findOne({ guildId: guild.id });
            
            const transcriptEmbed = new EmbedBuilder()
                .setTitle(`📜 Ticket Transcript: ${ticket.ticketId}`)
                .setColor('#5865F2')
                .addFields(
                    { name: 'Ticket ID', value: `\`${ticket.ticketId}\``, inline: true },
                    { name: 'Ticket Owner', value: `<@${ticket.userId}>`, inline: true },
                    { name: 'Closed By', value: closedByUser ? `<@${closedByUser.id}>` : 'System', inline: true },
                    { name: 'Claimed By', value: ticket.claimedBy ? `<@${ticket.claimedBy}>` : 'None', inline: true },
                    { name: 'Close Reason', value: ticket.closeReason || 'Resolved', inline: false }
                )
                .setTimestamp();

            // Send to guild transcript channel if configured
            if (settings && settings.transcriptChannelId) {
                const targetChannel = guild.channels.cache.get(settings.transcriptChannelId) || await guild.channels.fetch(settings.transcriptChannelId).catch(() => null);
                if (targetChannel && targetChannel.isTextBased()) {
                    await targetChannel.send({ embeds: [transcriptEmbed], files: [attachment] }).catch(err => {
                        logger.Warn('TranscriptService', `Could not send to transcript channel: ${err.message}`);
                    });
                }
            }

            // DM user
            const ticketOwner = await guild.client.users.fetch(ticket.userId).catch(() => null);
            if (ticketOwner) {
                const dmEmbed = new EmbedBuilder()
                    .setTitle(`Your ticket transcript is ready!`)
                    .setDescription(`Your ticket **${ticket.ticketId}** in **${guild.name}** has been closed.\nYou can view the attached transcript of your conversation.`)
                    .setColor('#5865F2')
                    .setTimestamp();

                await ticketOwner.send({ embeds: [dmEmbed], files: [attachment] }).catch(() => {
                    // DMs might be closed, perfectly normal
                });
            }
        } catch (error) {
            logger.Error('TranscriptService', `Failed to send transcript: ${error.message}`);
        }
    }
}

module.exports = TranscriptService;
