const {
    ChannelType,
    PermissionFlagsBits,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} = require('discord.js');
const Ticket = require('../database/models/Ticket.js');
const Panel = require('../database/models/Panel.js');
const TicketOption = require('../database/models/TicketOption.js');
const GuildSettings = require('../database/models/GuildSettings.js');
const Blacklist = require('../database/models/Blacklist.js');
const LogService = require('./LogService.js');
const TranscriptService = require('./TranscriptService.js');
const { logger } = require('../lib/functions/common.js');

class TicketService {
    /**
     * Validate whether a member can create a ticket under the given option
     */
    static async validateCreation(guild, member, panel, option) {
        // 1. Blacklist check
        const blacklists = await Blacklist.find({ guildId: guild.id });
        for (const item of blacklists) {
            if (item.targetType === 'USER' && item.targetId === member.id) {
                return { allowed: false, reason: `🚫 You are blacklisted from opening tickets: **${item.reason}**` };
            }
            if (item.targetType === 'ROLE' && member.roles.cache.has(item.targetId)) {
                return { allowed: false, reason: `🚫 A role you hold is blacklisted from opening tickets: **${item.reason}**` };
            }
        }

        // 2. Role restrictions
        if (option.allowedRoleIds && option.allowedRoleIds.length > 0) {
            const hasAllowedRole = option.allowedRoleIds.some(rId => member.roles.cache.has(rId));
            if (!hasAllowedRole) {
                return { allowed: false, reason: '🚫 You do not have the required role to create this type of ticket.' };
            }
        }
        if (option.blockedRoleIds && option.blockedRoleIds.length > 0) {
            const hasBlockedRole = option.blockedRoleIds.some(rId => member.roles.cache.has(rId));
            if (hasBlockedRole) {
                return { allowed: false, reason: '🚫 One of your roles is prohibited from creating this ticket.' };
            }
        }

        const settings = await GuildSettings.findOne({ guildId: guild.id }) || { globalTicketLimit: 3, cooldownMinutes: 5 };

        // 3. Open ticket limits
        const userOpenTickets = await Ticket.find({
            guildId: guild.id,
            userId: member.id,
            status: { $in: ['OPEN', 'CLAIMED'] }
        });

        if (userOpenTickets.length >= (settings.globalTicketLimit || 3)) {
            return { allowed: false, reason: `🚫 You have reached the server ticket limit of **${settings.globalTicketLimit || 3}** open ticket(s). Please close your active tickets first.` };
        }

        const optionOpenTickets = userOpenTickets.filter(t => t.optionId === option.optionId);
        const maxOptionLimit = option.maxOpenTickets || 1;
        if (optionOpenTickets.length >= maxOptionLimit) {
            return { allowed: false, reason: `🚫 You already have **${optionOpenTickets.length}** open ticket(s) under **${option.label}**. Limit is **${maxOptionLimit}**.` };
        }

        // 4. Cooldown check
        const effectiveCooldown = (option.cooldownMinutes && option.cooldownMinutes > 0) ? option.cooldownMinutes : (settings.cooldownMinutes || 0);
        if (effectiveCooldown > 0) {
            const lastClosedTicket = await Ticket.findOne({
                guildId: guild.id,
                userId: member.id,
                status: 'CLOSED'
            }).sort({ closedAt: -1 });

            if (lastClosedTicket && lastClosedTicket.closedAt) {
                const elapsedMinutes = (Date.now() - new Date(lastClosedTicket.closedAt).getTime()) / (1000 * 60);
                if (elapsedMinutes < effectiveCooldown) {
                    const remaining = Math.ceil(effectiveCooldown - elapsedMinutes);
                    return { allowed: false, reason: `⏳ You are on cooldown. Please wait **${remaining} minute(s)** before opening another ticket.` };
                }
            }
        }

        return { allowed: true };
    }

    /**
     * Generate unique ticket ID and channel name
     */
    static async getNextTicketId(guildId) {
        let settings = await GuildSettings.findOne({ guildId });
        if (!settings) {
            settings = await GuildSettings.create({ guildId, ticketCount: 0 });
        }

        settings.ticketCount += 1;
        await settings.save();

        const formattedNumber = String(settings.ticketCount).padStart(6, '0');
        return { ticketNumber: settings.ticketCount, ticketId: `TICKET-${formattedNumber}` };
    }

    /**
     * Build ticket channel controls
     */
    static buildTicketControlRows(ticketId) {
        const row1 = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`ticket:ctrl:claim:${ticketId}`)
                .setLabel('Claim')
                .setEmoji('🙋')
                .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
                .setCustomId(`ticket:ctrl:priority:${ticketId}`)
                .setLabel('Priority')
                .setEmoji('🚨')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId(`ticket:ctrl:transfer:${ticketId}`)
                .setLabel('Transfer')
                .setEmoji('🔄')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId(`ticket:ctrl:user:${ticketId}`)
                .setLabel('Manage Users')
                .setEmoji('👥')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId(`ticket:ctrl:close:${ticketId}`)
                .setLabel('Close')
                .setEmoji('🔒')
                .setStyle(ButtonStyle.Danger)
        );

        return [row1];
    }

    /**
     * Create ticket channel and save to database
     */
    static async createTicket(guild, user, panel, option, formAnswers = new Map()) {
        const settings = await GuildSettings.findOne({ guildId: guild.id }) || {};
        const { ticketNumber, ticketId } = await this.getNextTicketId(guild.id);

        // Sanitize username for Discord channel name
        const sanitizedUsername = user.username.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 15) || 'user';
        let channelName = option.namingTemplate || 'ticket-{ticketId}';
        channelName = channelName
            .replace('{username}', sanitizedUsername)
            .replace('{ticketId}', String(ticketNumber).padStart(4, '0'))
            .replace('{option}', option.optionId)
            .toLowerCase();

        // Build channel permissions
        const permissionOverwrites = [
            {
                id: guild.roles.everyone.id,
                deny: [PermissionFlagsBits.ViewChannel]
            },
            {
                id: user.id,
                allow: [
                    PermissionFlagsBits.ViewChannel,
                    PermissionFlagsBits.SendMessages,
                    PermissionFlagsBits.AttachFiles,
                    PermissionFlagsBits.EmbedLinks,
                    PermissionFlagsBits.ReadMessageHistory
                ]
            },
            {
                id: guild.members?.me?.id || guild.client?.user?.id,
                allow: [
                    PermissionFlagsBits.ViewChannel,
                    PermissionFlagsBits.SendMessages,
                    PermissionFlagsBits.ManageChannels,
                    PermissionFlagsBits.ManageMessages,
                    PermissionFlagsBits.EmbedLinks,
                    PermissionFlagsBits.AttachFiles,
                    PermissionFlagsBits.ReadMessageHistory
                ]
            }
        ];

        // Add staff roles
        const combinedStaffRoles = new Set([
            ...(settings.staffRoleIds || []),
            ...(option.staffRoleIds || [])
        ]);

        for (const roleId of combinedStaffRoles) {
            const role = guild.roles.cache.get(roleId);
            if (role) {
                permissionOverwrites.push({
                    id: role.id,
                    allow: [
                        PermissionFlagsBits.ViewChannel,
                        PermissionFlagsBits.SendMessages,
                        PermissionFlagsBits.AttachFiles,
                        PermissionFlagsBits.EmbedLinks,
                        PermissionFlagsBits.ReadMessageHistory
                    ]
                });
            }
        }

        // Determine category (make sure it's a category channel)
        const targetCategoryId = option.categoryId || settings.ticketCategory || null;
        let parentCategory = null;
        if (targetCategoryId) {
            try {
                parentCategory = guild.channels.cache.get(targetCategoryId) || await guild.channels.fetch(targetCategoryId).catch(() => null);
            } catch (err) {}
        }

        // Create channel with parent only if valid
        let channel;
        try {
            channel = await guild.channels.create({
                name: channelName,
                type: ChannelType.GuildText,
                parent: (parentCategory && parentCategory.type === ChannelType.GuildCategory) ? parentCategory.id : null,
                topic: `Ticket: ${ticketId} | Owner: ${user.username} (${user.id}) | Type: ${option.label || 'Support'}`,
                permissionOverwrites
            });
        } catch (createErr) {
            // Fallback without parent/custom overwrites if permission issue
            channel = await guild.channels.create({
                name: channelName,
                type: ChannelType.GuildText,
                permissionOverwrites
            });
        }

        // Convert Map to plain object for Mongoose
        const formAnswersObj = {};
        if (formAnswers instanceof Map) {
            for (const [key, value] of formAnswers.entries()) {
                formAnswersObj[key] = value;
            }
        } else if (typeof formAnswers === 'object' && formAnswers !== null) {
            Object.assign(formAnswersObj, formAnswers);
        }

        // Save ticket record to MongoDB
        const ticket = await Ticket.create({
            guildId: guild.id,
            ticketId,
            ticketNumber,
            channelId: channel.id,
            userId: user.id,
            panelId: panel.panelId,
            optionId: option.optionId,
            status: 'OPEN',
            priority: option.defaultPriority || 'MEDIUM',
            formAnswers: formAnswersObj,
            history: [{
                action: 'TICKET_CREATED',
                userId: user.id,
                details: `Ticket created under option ${option.label}`
            }]
        });

        // Build welcome embed
        const welcomeEmbed = new EmbedBuilder()
            .setTitle(`${option.emoji ? option.emoji + ' ' : ''}${option.label} Support`)
            .setDescription(option.welcomeMessage || 'Thank you for opening a ticket! Our team will assist you shortly.')
            .setColor(panel.color || '#5865F2')
            .addFields(
                { name: 'Ticket ID', value: `\`${ticketId}\``, inline: true },
                { name: 'Opened By', value: `<@${user.id}>`, inline: true },
                { name: 'Priority', value: `**${ticket.priority}**`, inline: true }
            )
            .setThumbnail(user.displayAvatarURL({ dynamic: true }))
            .setFooter({ text: 'Use the buttons below to manage this ticket' })
            .setTimestamp();

        // Add form responses to embed if provided
        if (Object.keys(formAnswersObj).length > 0) {
            const formFields = Object.entries(formAnswersObj).map(([q, a]) => ({
                name: `📋 ${q}`,
                value: String(a).slice(0, 1024),
                inline: false
            }));
            welcomeEmbed.addFields(formFields);
        }

        const controlRows = this.buildTicketControlRows(ticketId);

        // Ping notification roles if configured
        let pingContent = `<@${user.id}>`;
        if (option.notificationRoleIds && option.notificationRoleIds.length > 0) {
            const rolePings = option.notificationRoleIds.map(rId => `<@&${rId}>`).join(' ');
            pingContent += ` ${rolePings}`;
        }

        const sentWelcomeMsg = await channel.send({
            content: pingContent,
            embeds: [welcomeEmbed],
            components: controlRows
        });

        ticket.welcomeMessageId = sentWelcomeMsg.id;
        await ticket.save();

        // Log ticket creation
        await LogService.logTicketCreated(guild, ticket, user, option);

        return { ticket, channel };
    }

    /**
     * Update the initial pinned/welcome message embed to reflect current state (Priority, Staff, Department)
     */
    static async updateWelcomeEmbed(ticket, channel, guild) {
        try {
            if (!channel) return;

            let message = null;
            if (ticket.welcomeMessageId) {
                message = await channel.messages.fetch(ticket.welcomeMessageId).catch(() => null);
            }

            // Fallback: find first bot message with embeds
            if (!message) {
                const messages = await channel.messages.fetch({ limit: 10 }).catch(() => null);
                if (messages) {
                    message = messages.find(m => m.author.id === channel.client.user.id && m.embeds.length > 0 && m.components.length > 0);
                    if (message) {
                        ticket.welcomeMessageId = message.id;
                        await ticket.save();
                    }
                }
            }

            if (!message || !message.embeds || message.embeds.length === 0) return;

            const option = await TicketOption.findOne({ guildId: guild.id, optionId: ticket.optionId }) || {};
            const panel = await Panel.findOne({ guildId: guild.id, panelId: ticket.panelId }) || {};

            const priorityEmojis = {
                LOW: '🟢',
                MEDIUM: '🟡',
                HIGH: '🟠',
                URGENT: '🔴'
            };

            const oldEmbed = message.embeds[0];
            const updatedEmbed = EmbedBuilder.from(oldEmbed)
                .setTitle(`${option.emoji ? option.emoji + ' ' : ''}${option.label || 'Support'} Ticket`)
                .setColor(panel.color || '#5865F2');

            // Build fresh fields
            const fields = [
                { name: 'Ticket ID', value: `\`${ticket.ticketId}\``, inline: true },
                { name: 'Opened By', value: `<@${ticket.userId}>`, inline: true },
                { name: 'Priority', value: `${priorityEmojis[ticket.priority] || '🟡'} **${ticket.priority}**`, inline: true },
                { name: 'Status', value: ticket.claimedBy ? `🙋 Claimed by <@${ticket.claimedBy}>` : '🟢 Open', inline: true }
            ];

            // Re-append form responses if any
            if (ticket.formAnswers && (ticket.formAnswers instanceof Map ? ticket.formAnswers.size > 0 : Object.keys(ticket.formAnswers).length > 0)) {
                const answers = ticket.formAnswers instanceof Map ? Object.fromEntries(ticket.formAnswers) : ticket.formAnswers;
                for (const [q, a] of Object.entries(answers)) {
                    fields.push({ name: `📋 ${q}`, value: String(a).slice(0, 1024), inline: false });
                }
            }

            updatedEmbed.setFields(fields);

            const controlRows = this.buildTicketControlRows(ticket.ticketId);
            await message.edit({ embeds: [updatedEmbed], components: controlRows });

            // Update channel topic as well
            await channel.setTopic(`Ticket: ${ticket.ticketId} | Owner: <@${ticket.userId}> | Priority: ${ticket.priority} | Claimed: ${ticket.claimedBy ? `<@${ticket.claimedBy}>` : 'None'}`).catch(() => null);
        } catch (error) {
            logger.Warn('TicketService', `Failed updating welcome embed: ${error.message}`);
        }
    }

    /**
     * Claim a ticket
     */
    static async claimTicket(ticket, member, channel) {
        if (ticket.status === 'CLOSED') {
            throw new Error('This ticket is already closed.');
        }

        const oldClaimed = ticket.claimedBy;
        ticket.claimedBy = member.id;
        ticket.claimedAt = new Date();
        ticket.status = 'CLAIMED';
        ticket.lastStaffActivityAt = new Date();
        if (!ticket.firstResponseAt) ticket.firstResponseAt = new Date();

        ticket.history.push({
            action: 'TICKET_CLAIMED',
            userId: member.id,
            details: oldClaimed ? `Claim transferred from <@${oldClaimed}>` : 'Claimed ticket'
        });
        await ticket.save();

        const claimEmbed = new EmbedBuilder()
            .setColor('#57F287')
            .setDescription(`🙋 **Ticket claimed by <@${member.id}>!**\nThey will be assisting you with this ticket.`)
            .setTimestamp();

        await channel.send({ embeds: [claimEmbed] });
        await this.updateWelcomeEmbed(ticket, channel, member.guild);
        await LogService.logTicketClaimed(member.guild, ticket, member.user);

        return ticket;
    }

    /**
     * Set ticket priority
     */
    static async setPriority(ticket, member, newPriority, channel) {
        const oldPriority = ticket.priority;
        ticket.priority = newPriority;
        ticket.history.push({
            action: 'PRIORITY_CHANGED',
            userId: member.id,
            details: `${oldPriority} -> ${newPriority}`
        });
        await ticket.save();

        const priorityColors = {
            LOW: '#57F287',
            MEDIUM: '#FEE75C',
            HIGH: '#E67E22',
            URGENT: '#ED4245'
        };

        const embed = new EmbedBuilder()
            .setColor(priorityColors[newPriority] || '#5865F2')
            .setDescription(`🚨 **Priority updated to \`${newPriority}\` by <@${member.id}>.**`)
            .setTimestamp();

        await channel.send({ embeds: [embed] });
        await this.updateWelcomeEmbed(ticket, channel, member.guild);
        await LogService.logTicketPriority(member.guild, ticket, member.user, oldPriority, newPriority);
        return ticket;
    }

    /**
     * Transfer ticket to another option/category
     */
    static async transferTicket(ticket, member, newOptionId, channel) {
        const option = await TicketOption.findOne({ guildId: member.guild.id, optionId: newOptionId });
        if (!option) throw new Error('Selected ticket option not found.');

        const oldOption = ticket.optionId;
        ticket.optionId = option.optionId;
        ticket.history.push({
            action: 'TICKET_TRANSFERRED',
            userId: member.id,
            details: `${oldOption} -> ${option.label}`
        });
        await ticket.save();

        // Move to new category if option has a specific category
        if (option.categoryId) {
            const category = member.guild.channels.cache.get(option.categoryId) || await member.guild.channels.fetch(option.categoryId).catch(() => null);
            if (category) {
                await channel.setParent(category.id, { lockPermissions: false }).catch(() => null);
            }
        }

        // Update permissions for new option staff roles
        if (option.staffRoleIds && option.staffRoleIds.length > 0) {
            for (const rId of option.staffRoleIds) {
                await channel.permissionOverwrites.edit(rId, {
                    ViewChannel: true,
                    SendMessages: true,
                    AttachFiles: true,
                    EmbedLinks: true,
                    ReadMessageHistory: true
                }).catch(() => null);
            }
        }

        const embed = new EmbedBuilder()
            .setColor('#9B59B6')
            .setDescription(`🔄 **Ticket transferred to ${option.emoji ? option.emoji + ' ' : ''}\`${option.label}\` by <@${member.id}>.**`)
            .setTimestamp();

        await channel.send({ embeds: [embed] });
        await this.updateWelcomeEmbed(ticket, channel, member.guild);
        await LogService.logTicketTransfer(member.guild, ticket, member.user, oldOption, option.label);
        return ticket;
    }

    /**
     * Add participant user to ticket
     */
    static async addParticipant(ticket, member, targetUser, channel) {
        if (ticket.participants.includes(targetUser.id) || ticket.userId === targetUser.id) {
            throw new Error('User is already a participant in this ticket.');
        }

        ticket.participants.push(targetUser.id);
        ticket.history.push({
            action: 'PARTICIPANT_ADDED',
            userId: member.id,
            details: `Added <@${targetUser.id}>`
        });
        await ticket.save();

        await channel.permissionOverwrites.edit(targetUser.id, {
            ViewChannel: true,
            SendMessages: true,
            AttachFiles: true,
            EmbedLinks: true,
            ReadMessageHistory: true
        });

        const embed = new EmbedBuilder()
            .setColor('#2ECC71')
            .setDescription(`➕ **<@${targetUser.id}> has been added to this ticket by <@${member.id}>.**`);

        await channel.send({ embeds: [embed] });
        await LogService.logParticipant(member.guild, ticket, member.user, targetUser, 'ADD');
        return ticket;
    }

    /**
     * Remove participant user from ticket
     */
    static async removeParticipant(ticket, member, targetUser, channel) {
        if (!ticket.participants.includes(targetUser.id)) {
            throw new Error('User is not a participant in this ticket.');
        }

        ticket.participants = ticket.participants.filter(id => id !== targetUser.id);
        ticket.history.push({
            action: 'PARTICIPANT_REMOVED',
            userId: member.id,
            details: `Removed <@${targetUser.id}>`
        });
        await ticket.save();

        await channel.permissionOverwrites.delete(targetUser.id).catch(() => null);

        const embed = new EmbedBuilder()
            .setColor('#ED4245')
            .setDescription(`➖ **<@${targetUser.id}> has been removed from this ticket by <@${member.id}>.**`);

        await channel.send({ embeds: [embed] });
        await LogService.logParticipant(member.guild, ticket, member.user, targetUser, 'REMOVE');
        return ticket;
    }

    /**
     * Close ticket
     */
    static async closeTicket(ticket, member, reason = 'Resolved', channel) {
        if (ticket.status === 'CLOSED') {
            throw new Error('This ticket is already closed.');
        }

        ticket.status = 'CLOSED';
        ticket.closedBy = member.id;
        ticket.closedAt = new Date();
        ticket.closeReason = reason;
        ticket.history.push({
            action: 'TICKET_CLOSED',
            userId: member.id,
            details: `Closed ticket. Reason: ${reason}`
        });
        await ticket.save();

        // Lock user from sending messages in channel
        await channel.permissionOverwrites.edit(ticket.userId, {
            SendMessages: false,
            ViewChannel: true
        }).catch(() => null);

        const closeEmbed = new EmbedBuilder()
            .setTitle('🔒 Ticket Closed')
            .setColor('#ED4245')
            .setDescription(`Ticket has been closed by <@${member.id}>.\n**Reason:** ${reason}`)
            .setFooter({ text: 'Use the buttons below to reopen or permanently delete this ticket' })
            .setTimestamp();

        const actionRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`ticket:ctrl:reopen:${ticket.ticketId}`)
                .setLabel('Reopen')
                .setEmoji('♻️')
                .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
                .setCustomId(`ticket:ctrl:transcript:${ticket.ticketId}`)
                .setLabel('Transcript')
                .setEmoji('📜')
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId(`ticket:ctrl:delete:${ticket.ticketId}`)
                .setLabel('Delete')
                .setEmoji('🗑️')
                .setStyle(ButtonStyle.Danger)
        );

        await channel.send({ embeds: [closeEmbed], components: [actionRow] });

        // Generate transcript and send to logs & DM
        await TranscriptService.sendTranscript(member.guild, channel, ticket, member.user);
        await LogService.logTicketClosed(member.guild, ticket, member.user, reason);

        // Send feedback prompt to ticket owner in DMs
        const settings = await GuildSettings.findOne({ guildId: member.guild.id });
        if (settings?.enableFeedback !== false) {
            const ticketOwner = await member.guild.client.users.fetch(ticket.userId).catch(() => null);
            if (ticketOwner) {
                const feedbackEmbed = new EmbedBuilder()
                    .setTitle('⭐ Rate Your Support Experience')
                    .setDescription(`Your ticket **${ticket.ticketId}** in **${member.guild.name}** was recently closed.\nHow would you rate the support you received?`)
                    .setColor('#F1C40F')
                    .setFooter({ text: 'Click a star rating below' });

                const ratingRow = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId(`ticket:feedback:${ticket.ticketId}:1`).setEmoji('⭐').setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder().setCustomId(`ticket:feedback:${ticket.ticketId}:2`).setEmoji('⭐').setLabel('2').setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder().setCustomId(`ticket:feedback:${ticket.ticketId}:3`).setEmoji('⭐').setLabel('3').setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder().setCustomId(`ticket:feedback:${ticket.ticketId}:4`).setEmoji('⭐').setLabel('4').setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder().setCustomId(`ticket:feedback:${ticket.ticketId}:5`).setEmoji('⭐').setLabel('5').setStyle(ButtonStyle.Success)
                );

                await ticketOwner.send({ embeds: [feedbackEmbed], components: [ratingRow] }).catch(() => null);
            }
        }

        return ticket;
    }

    /**
     * Reopen ticket
     */
    static async reopenTicket(ticket, member, channel) {
        if (ticket.status !== 'CLOSED') {
            throw new Error('This ticket is not closed.');
        }

        ticket.status = ticket.claimedBy ? 'CLAIMED' : 'OPEN';
        ticket.reopenedAt = new Date();
        ticket.reopenedBy = member.id;
        ticket.history.push({
            action: 'TICKET_REOPENED',
            userId: member.id,
            details: 'Reopened ticket'
        });
        await ticket.save();

        // Restore user permissions
        await channel.permissionOverwrites.edit(ticket.userId, {
            SendMessages: true,
            ViewChannel: true,
            AttachFiles: true,
            EmbedLinks: true,
            ReadMessageHistory: true
        }).catch(() => null);

        const embed = new EmbedBuilder()
            .setColor('#3BA55C')
            .setDescription(`♻️ **Ticket reopened by <@${member.id}>.**`)
            .setTimestamp();

        await channel.send({ embeds: [embed] });
        await LogService.logTicketReopened(member.guild, ticket, member.user);
        return ticket;
    }

    /**
     * Delete ticket channel
     */
    static async deleteTicket(ticket, member, channel) {
        ticket.status = 'DELETED';
        ticket.history.push({
            action: 'TICKET_DELETED',
            userId: member.id,
            details: 'Ticket deleted'
        });
        await ticket.save();

        await LogService.logTicketDeleted(member.guild, ticket, member.user);

        const embed = new EmbedBuilder()
            .setColor('#ED4245')
            .setDescription('🗑️ **Ticket will be deleted in 5 seconds...**');

        await channel.send({ embeds: [embed] }).catch(() => null);

        setTimeout(async () => {
            await channel.delete('Ticket deleted by staff').catch(() => null);
        }, 5000);
    }
}

module.exports = TicketService;
