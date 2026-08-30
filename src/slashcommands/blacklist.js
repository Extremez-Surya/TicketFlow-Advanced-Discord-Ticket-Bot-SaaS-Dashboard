const {
    ApplicationCommandType,
    ApplicationCommandOptionType,
    EmbedBuilder,
    PermissionFlagsBits
} = require('discord.js');
const Blacklist = require('../database/models/Blacklist.js');

module.exports = {
    name: 'blacklist',
    description: 'Blacklist users or roles from opening tickets.',
    type: ApplicationCommandType.ChatInput,
    userPermissions: [PermissionFlagsBits.ManageGuild],
    botPermissions: [PermissionFlagsBits.SendMessages],
    devOnly: false,

    options: [
        {
            name: 'add',
            description: 'Blacklist a user or role from creating tickets.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'user', description: 'Target user to blacklist', type: ApplicationCommandOptionType.User, required: false },
                { name: 'role', description: 'Target role to blacklist', type: ApplicationCommandOptionType.Role, required: false },
                { name: 'reason', description: 'Reason for blacklist', type: ApplicationCommandOptionType.String, required: false }
            ]
        },
        {
            name: 'remove',
            description: 'Remove a user or role from blacklist.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'user', description: 'Target user to unblacklist', type: ApplicationCommandOptionType.User, required: false },
                { name: 'role', description: 'Target role to unblacklist', type: ApplicationCommandOptionType.Role, required: false }
            ]
        },
        {
            name: 'list',
            description: 'List all blacklisted entities in this server.',
            type: ApplicationCommandOptionType.Subcommand
        }
    ],

    async execute(client, interaction) {
        const subcommand = interaction.options.getSubcommand();
        const guildId = interaction.guild.id;

        // 1. ADD
        if (subcommand === 'add') {
            const user = interaction.options.getUser('user');
            const role = interaction.options.getRole('role');
            const reason = interaction.options.getString('reason') || 'Violation of ticket guidelines';

            if (!user && !role) {
                return interaction.reply({ content: '❌ Please specify either a user or a role to blacklist.', ephemeral: true });
            }

            const targetId = user ? user.id : role.id;
            const targetType = user ? 'USER' : 'ROLE';

            await Blacklist.findOneAndUpdate(
                { guildId, targetId },
                { guildId, targetId, targetType, reason, addedBy: interaction.user.id },
                { upsert: true, new: true }
            );

            return interaction.reply({
                content: `🚫 Successfully blacklisted ${targetType === 'USER' ? `<@${targetId}>` : `<@&${targetId}>`}.\n**Reason:** ${reason}`,
                ephemeral: true
            });
        }

        // 2. REMOVE
        if (subcommand === 'remove') {
            const user = interaction.options.getUser('user');
            const role = interaction.options.getRole('role');

            if (!user && !role) {
                return interaction.reply({ content: '❌ Please specify either a user or a role to remove.', ephemeral: true });
            }

            const targetId = user ? user.id : role.id;
            const deleted = await Blacklist.findOneAndDelete({ guildId, targetId });

            if (!deleted) {
                return interaction.reply({ content: '❌ That user/role is not currently blacklisted.', ephemeral: true });
            }

            return interaction.reply({ content: `✅ Removed blacklist for <@${targetId}> / <@&${targetId}>.`, ephemeral: true });
        }

        // 3. LIST
        if (subcommand === 'list') {
            const list = await Blacklist.find({ guildId });
            if (list.length === 0) {
                return interaction.reply({ content: 'ℹ️ No users or roles are currently blacklisted in this server.', ephemeral: true });
            }

            const embed = new EmbedBuilder()
                .setTitle('🚫 Blacklisted Users & Roles')
                .setColor('#ED4245')
                .setDescription(list.map(b => `• ${b.targetType === 'USER' ? `<@${b.targetId}>` : `<@&${b.targetId}>`} — Reason: *${b.reason}* (By <@${b.addedBy}>)`).join('\n'))
                .setTimestamp();

            return interaction.reply({ embeds: [embed], ephemeral: true });
        }
    }
};
