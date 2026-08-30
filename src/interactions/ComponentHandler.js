const {
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder,
    EmbedBuilder
} = require('discord.js');
const Panel = require('../database/models/Panel.js');
const TicketOption = require('../database/models/TicketOption.js');
const Ticket = require('../database/models/Ticket.js');
const Feedback = require('../database/models/Feedback.js');
const GuildSettings = require('../database/models/GuildSettings.js');
const TicketService = require('../services/TicketService.js');
const FormService = require('../services/FormService.js');
const TranscriptService = require('../services/TranscriptService.js');
const LogService = require('../services/LogService.js');
const { logger } = require('../lib/functions/common.js');

class ComponentHandler {
    /**
     * Check if member is authorized staff
     */
    static async isStaff(member) {
        if (member.permissions.has('Administrator') || member.permissions.has('ManageGuild')) return true;
        const settings = await GuildSettings.findOne({ guildId: member.guild.id });
        if (!settings || !settings.staffRoleIds || settings.staffRoleIds.length === 0) return false;
        return settings.staffRoleIds.some(rId => member.roles.cache.has(rId));
    }

    /**
     * Handle Button Interactions
     * @param {import('discord.js').ButtonInteraction} interaction 
     */
    static async handleButton(client, interaction) {
        const { customId, guild, member, user } = interaction;
        if (!customId.startsWith('ticket:')) return;

        const parts = customId.split(':');
        const actionType = parts[1];

        // 1. Panel Ticket Creation Button: ticket:create:{panelId}:{optionId}
        if (actionType === 'create') {
            const panelId = parts[2];
            const optionId = parts[3];

            const panel = await Panel.findOne({ guildId: guild.id, panelId });
            const option = await TicketOption.findOne({ guildId: guild.id, optionId });

            if (!panel || !option) {
                return interaction.reply({ content: '❌ Ticket configuration not found.', ephemeral: true });
            }

            const validation = await TicketService.validateCreation(guild, member, panel, option);
            if (!validation.allowed) {
                return interaction.reply({ content: validation.reason, ephemeral: true });
            }

            // Check if option has FAQ configured
            if (option.faqTitle && option.faqContent) {
                const faqEmbed = new EmbedBuilder()
                    .setTitle(`📖 ${option.faqTitle}`)
                    .setDescription(`${option.faqContent}${option.faqLink ? `\n\n[More Information](${option.faqLink})` : ''}`)
                    .setColor('#5865F2')
                    .setFooter({ text: 'Did this answer your question? If not, click Create Ticket below.' });

                const faqRow = new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId(`ticket:create_direct:${panelId}:${optionId}`)
                        .setLabel('Proceed with Ticket')
                        .setEmoji('🎫')
                        .setStyle(1)
                );

                return interaction.reply({ embeds: [faqEmbed], components: [faqRow], ephemeral: true });
            }

            // Check if custom form is required
            if (option.formQuestions && option.formQuestions.length > 0) {
                const modal = FormService.buildFormModal(panelId, option);
                if (modal) return interaction.showModal(modal);
            }

            // Direct creation
            await interaction.deferReply({ ephemeral: true });
            try {
                const { ticket, channel } = await TicketService.createTicket(guild, user, panel, option);
                return interaction.editReply({ content: `✅ Your ticket has been created: <#${channel.id}>` });
            } catch (error) {
                logger.Error('TicketCreate', error.message);
                return interaction.editReply({ content: `❌ Error creating ticket: ${error.message}` });
            }
        }

        // 2. Direct Ticket Create after FAQ: ticket:create_direct:{panelId}:{optionId}
        if (actionType === 'create_direct') {
            const panelId = parts[2];
            const optionId = parts[3];

            const panel = await Panel.findOne({ guildId: guild.id, panelId });
            const option = await TicketOption.findOne({ guildId: guild.id, optionId });
            if (!panel || !option) return interaction.reply({ content: '❌ Configuration not found.', ephemeral: true });

            if (option.formQuestions && option.formQuestions.length > 0) {
                const modal = FormService.buildFormModal(panelId, option);
                if (modal) return interaction.showModal(modal);
            }

            await interaction.deferReply({ ephemeral: true });
            try {
                const { channel } = await TicketService.createTicket(guild, user, panel, option);
                return interaction.editReply({ content: `✅ Your ticket has been created: <#${channel.id}>` });
            } catch (error) {
                return interaction.editReply({ content: `❌ Error creating ticket: ${error.message}` });
            }
        }

        // 3. Ticket Controls: ticket:ctrl:{action}:{ticketId}
        if (actionType === 'ctrl') {
            const ctrlAction = parts[2];
            const ticketId = parts[3];

            const ticket = await Ticket.findOne({ guildId: guild.id, ticketId });
            if (!ticket) return interaction.reply({ content: '❌ Ticket record not found in database.', ephemeral: true });

            const isStaffMember = await this.isStaff(member);

            // A. Claim
            if (ctrlAction === 'claim') {
                if (!isStaffMember) {
                    return interaction.reply({ content: '🚫 Only authorized staff can claim tickets.', ephemeral: true });
                }
                await interaction.deferReply({ ephemeral: true });
                try {
                    await TicketService.claimTicket(ticket, member, interaction.channel);
                    return interaction.editReply({ content: '✅ You claimed this ticket!' });
                } catch (err) {
                    return interaction.editReply({ content: `❌ ${err.message}` });
                }
            }

            // B. Priority Selector
            if (ctrlAction === 'priority') {
                if (!isStaffMember) {
                    return interaction.reply({ content: '🚫 Only authorized staff can change ticket priority.', ephemeral: true });
                }

                const selectRow = new ActionRowBuilder().addComponents(
                    new StringSelectMenuBuilder()
                        .setCustomId(`ticket:setpriority:${ticketId}`)
                        .setPlaceholder('Select new priority level...')
                        .addOptions([
                            { label: 'Low', value: 'LOW', emoji: '🟢', description: 'General non-urgent inquiry' },
                            { label: 'Medium', value: 'MEDIUM', emoji: '🟡', description: 'Normal response speed' },
                            { label: 'High', value: 'HIGH', emoji: '🟠', description: 'Urgent attention required' },
                            { label: 'Urgent', value: 'URGENT', emoji: '🔴', description: 'Critical issue' }
                        ])
                );

                return interaction.reply({ content: 'Select ticket priority:', components: [selectRow], ephemeral: true });
            }

            // C. Transfer Selector
            if (ctrlAction === 'transfer') {
                if (!isStaffMember) {
                    return interaction.reply({ content: '🚫 Only authorized staff can transfer tickets.', ephemeral: true });
                }

                const options = await TicketOption.find({ guildId: guild.id, enabled: true });
                if (options.length === 0) return interaction.reply({ content: 'No other options available.', ephemeral: true });

                const selectOptions = options.map(opt => ({
                    label: opt.label,
                    value: opt.optionId,
                    description: opt.description?.slice(0, 100) || 'Transfer to ' + opt.label,
                    emoji: opt.emoji || '🎫'
                }));

                const selectRow = new ActionRowBuilder().addComponents(
                    new StringSelectMenuBuilder()
                        .setCustomId(`ticket:settransfer:${ticketId}`)
                        .setPlaceholder('Select target option...')
                        .addOptions(selectOptions.slice(0, 25))
                );

                return interaction.reply({ content: 'Select new department / option for transfer:', components: [selectRow], ephemeral: true });
            }

            // D. Manage Users
            if (ctrlAction === 'user') {
                if (!isStaffMember) {
                    return interaction.reply({ content: '🚫 Only authorized staff can manage ticket participants.', ephemeral: true });
                }

                const modal = new ModalBuilder()
                    .setCustomId(`ticket:usermodal:${ticketId}`)
                    .setTitle('Add / Remove Participant')
                    .addComponents(
                        new ActionRowBuilder().addComponents(
                            new TextInputBuilder()
                                .setCustomId('action_type')
                                .setLabel('Action (ADD or REMOVE)')
                                .setStyle(TextInputStyle.Short)
                                .setPlaceholder('ADD')
                                .setRequired(true)
                        ),
                        new ActionRowBuilder().addComponents(
                            new TextInputBuilder()
                                .setCustomId('user_id')
                                .setLabel('User ID or Mention')
                                .setStyle(TextInputStyle.Short)
                                .setPlaceholder('123456789012345678')
                                .setRequired(true)
                        )
                    );

                return interaction.showModal(modal);
            }

            // E. Close
            if (ctrlAction === 'close') {
                const isOwner = ticket.userId === user.id;
                if (!isStaffMember && !isOwner) {
                    return interaction.reply({ content: '🚫 You do not have permission to close this ticket.', ephemeral: true });
                }

                const modal = new ModalBuilder()
                    .setCustomId(`ticket:closemodal:${ticketId}`)
                    .setTitle('Close Ticket')
                    .addComponents(
                        new ActionRowBuilder().addComponents(
                            new TextInputBuilder()
                                .setCustomId('reason')
                                .setLabel('Close Reason')
                                .setStyle(TextInputStyle.Short)
                                .setPlaceholder('Issue resolved')
                                .setRequired(false)
                        )
                    );

                return interaction.showModal(modal);
            }

            // F. Reopen
            if (ctrlAction === 'reopen') {
                if (!isStaffMember) {
                    return interaction.reply({ content: '🚫 Only staff can reopen closed tickets.', ephemeral: true });
                }
                await interaction.deferReply({ ephemeral: true });
                try {
                    await TicketService.reopenTicket(ticket, member, interaction.channel);
                    return interaction.editReply({ content: '✅ Ticket has been reopened.' });
                } catch (err) {
                    return interaction.editReply({ content: `❌ ${err.message}` });
                }
            }

            // G. Transcript
            if (ctrlAction === 'transcript') {
                await interaction.deferReply({ ephemeral: true });
                try {
                    const attachment = await TranscriptService.generateTranscript(interaction.channel, ticket);
                    if (attachment) {
                        return interaction.editReply({ content: '📜 Transcript generated successfully:', files: [attachment] });
                    }
                    return interaction.editReply({ content: '❌ Failed generating transcript.' });
                } catch (err) {
                    return interaction.editReply({ content: `❌ ${err.message}` });
                }
            }

            // H. Delete
            if (ctrlAction === 'delete') {
                if (!isStaffMember) {
                    return interaction.reply({ content: '🚫 Only staff can delete ticket channels.', ephemeral: true });
                }
                await interaction.reply({ content: '🗑️ Deleting ticket...', ephemeral: true });
                await TicketService.deleteTicket(ticket, member, interaction.channel);
                return;
            }
        }

        // 4. Feedback Rating: ticket:feedback:{ticketId}:{rating}
        if (actionType === 'feedback') {
            const ticketId = parts[2];
            const rating = parseInt(parts[3], 10);

            const ticket = await Ticket.findOne({ ticketId });
            if (!ticket) return interaction.reply({ content: '❌ Ticket record not found.', ephemeral: true });

            const existing = await Feedback.findOne({ ticketId });
            if (existing) {
                return interaction.reply({ content: '⭐ You have already submitted feedback for this ticket. Thank you!', ephemeral: true });
            }

            await Feedback.create({
                guildId: ticket.guildId,
                ticketId,
                userId: user.id,
                staffId: ticket.claimedBy,
                rating,
                comment: 'Submitted via star button'
            });

            await interaction.reply({ content: `⭐ Thank you for your **${rating}/5 star** feedback!`, ephemeral: true });
            const guildObj = client.guilds.cache.get(ticket.guildId);
            if (guildObj) {
                await LogService.logFeedback(guildObj, ticket, rating, 'Rating submitted via button');
            }
        }
    }

    /**
     * Handle Select Menu Interactions
     * @param {import('discord.js').StringSelectMenuInteraction} interaction 
     */
    static async handleSelectMenu(client, interaction) {
        const { customId, guild, member, user, values } = interaction;
        if (!customId.startsWith('ticket:')) return;

        const parts = customId.split(':');
        const actionType = parts[1];

        // 1. Panel Dropdown: ticket:select:{panelId}
        if (actionType === 'select') {
            const panelId = parts[2];
            const optionId = values[0];

            const panel = await Panel.findOne({ guildId: guild.id, panelId });
            const option = await TicketOption.findOne({ guildId: guild.id, optionId });

            if (!panel || !option) {
                return interaction.reply({ content: '❌ Configuration not found.', ephemeral: true });
            }

            const validation = await TicketService.validateCreation(guild, member, panel, option);
            if (!validation.allowed) {
                return interaction.reply({ content: validation.reason, ephemeral: true });
            }

            if (option.faqTitle && option.faqContent) {
                const faqEmbed = new EmbedBuilder()
                    .setTitle(`📖 ${option.faqTitle}`)
                    .setDescription(`${option.faqContent}${option.faqLink ? `\n\n[More Information](${option.faqLink})` : ''}`)
                    .setColor('#5865F2')
                    .setFooter({ text: 'Did this answer your question? If not, click Create Ticket below.' });

                const faqRow = new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId(`ticket:create_direct:${panelId}:${optionId}`)
                        .setLabel('Proceed with Ticket')
                        .setEmoji('🎫')
                        .setStyle(1)
                );

                return interaction.reply({ embeds: [faqEmbed], components: [faqRow], ephemeral: true });
            }

            if (option.formQuestions && option.formQuestions.length > 0) {
                const modal = FormService.buildFormModal(panelId, option);
                if (modal) return interaction.showModal(modal);
            }

            await interaction.deferReply({ ephemeral: true });
            try {
                const { channel } = await TicketService.createTicket(guild, user, panel, option);
                return interaction.editReply({ content: `✅ Your ticket has been created: <#${channel.id}>` });
            } catch (error) {
                return interaction.editReply({ content: `❌ Error creating ticket: ${error.message}` });
            }
        }

        // 2. Priority Select: ticket:setpriority:{ticketId}
        if (actionType === 'setpriority') {
            const ticketId = parts[2];
            const newPriority = values[0];

            const ticket = await Ticket.findOne({ guildId: guild.id, ticketId });
            if (!ticket) return interaction.reply({ content: '❌ Ticket not found.', ephemeral: true });

            await interaction.deferReply({ ephemeral: true });
            try {
                await TicketService.setPriority(ticket, member, newPriority, interaction.channel);
                return interaction.editReply({ content: `✅ Priority set to \`${newPriority}\`.` });
            } catch (err) {
                return interaction.editReply({ content: `❌ ${err.message}` });
            }
        }

        // 3. Transfer Select: ticket:settransfer:{ticketId}
        if (actionType === 'settransfer') {
            const ticketId = parts[2];
            const targetOptionId = values[0];

            const ticket = await Ticket.findOne({ guildId: guild.id, ticketId });
            if (!ticket) return interaction.reply({ content: '❌ Ticket not found.', ephemeral: true });

            await interaction.deferReply({ ephemeral: true });
            try {
                await TicketService.transferTicket(ticket, member, targetOptionId, interaction.channel);
                return interaction.editReply({ content: '✅ Ticket transferred successfully.' });
            } catch (err) {
                return interaction.editReply({ content: `❌ ${err.message}` });
            }
        }
    }

    /**
     * Handle Modal Submissions
     * @param {import('discord.js').ModalSubmitInteraction} interaction 
     */
    static async handleModal(client, interaction) {
        const { customId, guild, member, user } = interaction;
        if (!customId.startsWith('ticket:')) return;

        const parts = customId.split(':');
        const modalType = parts[1];

        // 1. Custom Ticket Form Modal: ticket:form:{panelId}:{optionId}
        if (modalType === 'form') {
            await interaction.deferReply({ ephemeral: true }).catch(() => {});

            const panelId = parts[2];
            const optionId = parts[3];

            try {
                const queryPanel = {
                    guildId: guild.id,
                    $or: [
                        { panelId },
                        ...(panelId.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: panelId }] : [])
                    ]
                };

                const queryOption = {
                    guildId: guild.id,
                    $or: [
                        { optionId },
                        ...(optionId.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: optionId }] : [])
                    ]
                };

                const panel = await Panel.findOne(queryPanel);
                const option = await TicketOption.findOne(queryOption);

                if (!panel || !option) {
                    return interaction.editReply({ content: '❌ Ticket configuration not found.' });
                }

                const answers = FormService.extractFormAnswers(interaction, option);
                const { channel } = await TicketService.createTicket(guild, user, panel, option, answers);
                return interaction.editReply({ content: `✅ Your ticket has been created: <#${channel.id}>` });
            } catch (error) {
                logger.Error('ModalSubmit', error.message);
                return interaction.editReply({ content: `❌ Error creating ticket: ${error.message}` });
            }
        }

        // 2. Close Modal: ticket:closemodal:{ticketId}
        if (modalType === 'closemodal') {
            const ticketId = parts[2];
            const reason = interaction.fields.getTextInputValue('reason') || 'Resolved';

            const ticket = await Ticket.findOne({ guildId: guild.id, ticketId });
            if (!ticket) return interaction.reply({ content: '❌ Ticket not found.', ephemeral: true });

            await interaction.deferReply({ ephemeral: true });
            try {
                await TicketService.closeTicket(ticket, member, reason, interaction.channel);
                return interaction.editReply({ content: '✅ Ticket closed.' });
            } catch (err) {
                return interaction.editReply({ content: `❌ ${err.message}` });
            }
        }

        // 3. User Manage Modal: ticket:usermodal:{ticketId}
        if (modalType === 'usermodal') {
            const ticketId = parts[2];
            const actionType = interaction.fields.getTextInputValue('action_type').toUpperCase().trim();
            const rawUserId = interaction.fields.getTextInputValue('user_id').replace(/[<@!>]/g, '').trim();

            const targetUser = await client.users.fetch(rawUserId).catch(() => null);
            if (!targetUser) {
                return interaction.reply({ content: '❌ Invalid User ID or user not found.', ephemeral: true });
            }

            const ticket = await Ticket.findOne({ guildId: guild.id, ticketId });
            if (!ticket) return interaction.reply({ content: '❌ Ticket not found.', ephemeral: true });

            await interaction.deferReply({ ephemeral: true });
            try {
                if (actionType === 'ADD') {
                    await TicketService.addParticipant(ticket, member, targetUser, interaction.channel);
                    return interaction.editReply({ content: `✅ Added <@${targetUser.id}> to this ticket.` });
                } else if (actionType === 'REMOVE') {
                    await TicketService.removeParticipant(ticket, member, targetUser, interaction.channel);
                    return interaction.editReply({ content: `✅ Removed <@${targetUser.id}> from this ticket.` });
                } else {
                    return interaction.editReply({ content: '❌ Invalid action! Please specify either `ADD` or `REMOVE`.' });
                }
            } catch (err) {
                return interaction.editReply({ content: `❌ ${err.message}` });
            }
        }
    }
}

module.exports = ComponentHandler;
