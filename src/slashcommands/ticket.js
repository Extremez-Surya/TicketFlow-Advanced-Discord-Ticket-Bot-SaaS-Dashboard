const {
    ApplicationCommandType,
    ApplicationCommandOptionType,
    PermissionFlagsBits
} = require('discord.js');
const Ticket = require('../database/models/Ticket.js');
const TicketService = require('../services/TicketService.js');
const TranscriptService = require('../services/TranscriptService.js');
const ComponentHandler = require('../interactions/ComponentHandler.js');

module.exports = {
    name: 'ticket',
    description: 'Manage the current ticket.',
    type: ApplicationCommandType.ChatInput,
    botPermissions: [PermissionFlagsBits.ManageChannels, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks],
    devOnly: false,

    options: [
        {
            name: 'close',
            description: 'Close this ticket.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'reason', description: 'Reason for closing the ticket', type: ApplicationCommandOptionType.String, required: false }
            ]
        },
        {
            name: 'reopen',
            description: 'Reopen this closed ticket.',
            type: ApplicationCommandOptionType.Subcommand
        },
        {
            name: 'claim',
            description: 'Claim this ticket.',
            type: ApplicationCommandOptionType.Subcommand
        },
        {
            name: 'unclaim',
            description: 'Unclaim this ticket.',
            type: ApplicationCommandOptionType.Subcommand
        },
        {
            name: 'priority',
            description: 'Change the priority of this ticket.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                {
                    name: 'level',
                    description: 'New priority level',
                    type: ApplicationCommandOptionType.String,
                    required: true,
                    choices: [
                        { name: '🟢 Low', value: 'LOW' },
                        { name: '🟡 Medium', value: 'MEDIUM' },
                        { name: '🟠 High', value: 'HIGH' },
                        { name: '🔴 Urgent', value: 'URGENT' }
                    ]
                }
            ]
        },
        {
            name: 'transfer',
            description: 'Transfer this ticket to another department / option.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'option_id', description: 'Target option ID to transfer to', type: ApplicationCommandOptionType.String, required: true }
            ]
        },
        {
            name: 'add',
            description: 'Add a user to this ticket.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'user', description: 'User to add', type: ApplicationCommandOptionType.User, required: true }
            ]
        },
        {
            name: 'remove',
            description: 'Remove a user from this ticket.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'user', description: 'User to remove', type: ApplicationCommandOptionType.User, required: true }
            ]
        },
        {
            name: 'rename',
            description: 'Rename this ticket channel.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'name', description: 'New channel name', type: ApplicationCommandOptionType.String, required: true }
            ]
        },
        {
            name: 'transcript',
            description: 'Generate an HTML/TXT transcript for this ticket.',
            type: ApplicationCommandOptionType.Subcommand
        },
        {
            name: 'delete',
            description: 'Permanently delete this ticket.',
            type: ApplicationCommandOptionType.Subcommand
        }
    ],

    async execute(client, interaction) {
        const subcommand = interaction.options.getSubcommand();
        const { channel, guild, member, user } = interaction;

        const ticket = await Ticket.findOne({ guildId: guild.id, channelId: channel.id });
        if (!ticket) {
            return interaction.reply({ content: '❌ This command can only be used inside an active ticket channel.', ephemeral: true });
        }

        const isStaff = await ComponentHandler.isStaff(member);

        // 1. CLOSE
        if (subcommand === 'close') {
            const isOwner = ticket.userId === user.id;
            if (!isStaff && !isOwner) {
                return interaction.reply({ content: '🚫 You do not have permission to close this ticket.', ephemeral: true });
            }

            const reason = interaction.options.getString('reason') || 'Resolved';
            await interaction.deferReply({ ephemeral: true });
            try {
                await TicketService.closeTicket(ticket, member, reason, channel);
                return interaction.editReply({ content: '✅ Ticket closed.' });
            } catch (err) {
                return interaction.editReply({ content: `❌ ${err.message}` });
            }
        }

        // 2. REOPEN
        if (subcommand === 'reopen') {
            if (!isStaff) return interaction.reply({ content: '🚫 Only staff can reopen tickets.', ephemeral: true });

            await interaction.deferReply({ ephemeral: true });
            try {
                await TicketService.reopenTicket(ticket, member, channel);
                return interaction.editReply({ content: '✅ Ticket reopened.' });
            } catch (err) {
                return interaction.editReply({ content: `❌ ${err.message}` });
            }
        }

        // 3. CLAIM
        if (subcommand === 'claim') {
            if (!isStaff) return interaction.reply({ content: '🚫 Only staff can claim tickets.', ephemeral: true });

            await interaction.deferReply({ ephemeral: true });
            try {
                await TicketService.claimTicket(ticket, member, channel);
                return interaction.editReply({ content: '✅ You have claimed this ticket.' });
            } catch (err) {
                return interaction.editReply({ content: `❌ ${err.message}` });
            }
        }

        // 4. UNCLAIM
        if (subcommand === 'unclaim') {
            if (!isStaff) return interaction.reply({ content: '🚫 Only staff can unclaim tickets.', ephemeral: true });
            if (ticket.claimedBy !== member.id && !member.permissions.has('Administrator')) {
                return interaction.reply({ content: '🚫 You are not the staff member who claimed this ticket.', ephemeral: true });
            }

            ticket.claimedBy = null;
            ticket.status = 'OPEN';
            ticket.history.push({
                action: 'TICKET_UNCLAIMED',
                userId: member.id,
                details: 'Unclaimed ticket'
            });
            await ticket.save();

            await channel.send({ content: `🔓 **Ticket unclaimed by <@${member.id}>.** Any available staff can now assist.` });
            await TicketService.updateWelcomeEmbed(ticket, channel, guild);
            return interaction.reply({ content: '✅ Ticket unclaimed.', ephemeral: true });
        }

        // 5. PRIORITY
        if (subcommand === 'priority') {
            if (!isStaff) return interaction.reply({ content: '🚫 Only staff can change ticket priority.', ephemeral: true });
            const level = interaction.options.getString('level');

            await interaction.deferReply({ ephemeral: true });
            try {
                await TicketService.setPriority(ticket, member, level, channel);
                return interaction.editReply({ content: `✅ Priority set to \`${level}\`.` });
            } catch (err) {
                return interaction.editReply({ content: `❌ ${err.message}` });
            }
        }

        // 6. TRANSFER
        if (subcommand === 'transfer') {
            if (!isStaff) return interaction.reply({ content: '🚫 Only staff can transfer tickets.', ephemeral: true });
            const optionId = interaction.options.getString('option_id').toLowerCase().trim();

            await interaction.deferReply({ ephemeral: true });
            try {
                await TicketService.transferTicket(ticket, member, optionId, channel);
                return interaction.editReply({ content: '✅ Ticket transferred.' });
            } catch (err) {
                return interaction.editReply({ content: `❌ ${err.message}` });
            }
        }

        // 7. ADD USER
        if (subcommand === 'add') {
            if (!isStaff) return interaction.reply({ content: '🚫 Only staff can add users to tickets.', ephemeral: true });
            const targetUser = interaction.options.getUser('user');

            await interaction.deferReply({ ephemeral: true });
            try {
                await TicketService.addParticipant(ticket, member, targetUser, channel);
                return interaction.editReply({ content: `✅ Added <@${targetUser.id}>.` });
            } catch (err) {
                return interaction.editReply({ content: `❌ ${err.message}` });
            }
        }

        // 8. REMOVE USER
        if (subcommand === 'remove') {
            if (!isStaff) return interaction.reply({ content: '🚫 Only staff can remove users from tickets.', ephemeral: true });
            const targetUser = interaction.options.getUser('user');

            await interaction.deferReply({ ephemeral: true });
            try {
                await TicketService.removeParticipant(ticket, member, targetUser, channel);
                return interaction.editReply({ content: `✅ Removed <@${targetUser.id}>.` });
            } catch (err) {
                return interaction.editReply({ content: `❌ ${err.message}` });
            }
        }

        // 9. RENAME
        if (subcommand === 'rename') {
            if (!isStaff) return interaction.reply({ content: '🚫 Only staff can rename ticket channels.', ephemeral: true });
            const newName = interaction.options.getString('name').toLowerCase().replace(/[^a-z0-9-_]/g, '-').slice(0, 100);

            await channel.setName(newName);
            ticket.history.push({
                action: 'CHANNEL_RENAMED',
                userId: member.id,
                details: `Renamed to ${newName}`
            });
            await ticket.save();

            return interaction.reply({ content: `✅ Channel renamed to **#${newName}**.` });
        }

        // 10. TRANSCRIPT
        if (subcommand === 'transcript') {
            await interaction.deferReply({ ephemeral: true });
            try {
                const attachment = await TranscriptService.generateTranscript(channel, ticket);
                if (attachment) {
                    return interaction.editReply({ content: '📜 Ticket transcript:', files: [attachment] });
                }
                return interaction.editReply({ content: '❌ Failed generating transcript.' });
            } catch (err) {
                return interaction.editReply({ content: `❌ ${err.message}` });
            }
        }

        // 11. DELETE
        if (subcommand === 'delete') {
            if (!isStaff) return interaction.reply({ content: '🚫 Only staff can delete ticket channels.', ephemeral: true });
            await interaction.reply({ content: '🗑️ Deleting ticket in 5 seconds...', ephemeral: true });
            await TicketService.deleteTicket(ticket, member, channel);
        }
    }
};
