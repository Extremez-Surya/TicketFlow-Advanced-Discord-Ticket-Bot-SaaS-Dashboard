const {
    ApplicationCommandType,
    ApplicationCommandOptionType,
    ChannelType,
    EmbedBuilder,
    PermissionFlagsBits
} = require('discord.js');
const GuildSettings = require('../database/models/GuildSettings.js');

module.exports = {
    name: 'settings',
    description: 'Configure bot settings for this server.',
    type: ApplicationCommandType.ChatInput,
    userPermissions: [PermissionFlagsBits.Administrator],
    botPermissions: [PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks],
    devOnly: false,

    options: [
        {
            name: 'view',
            description: 'View current ticket system settings for this server.',
            type: ApplicationCommandOptionType.Subcommand
        },
        {
            name: 'category',
            description: 'Set default ticket category.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'channel', description: 'Category channel', type: ApplicationCommandOptionType.Channel, channelTypes: [ChannelType.GuildCategory], required: true }
            ]
        },
        {
            name: 'logs',
            description: 'Set ticket audit log channel.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'channel', description: 'Text channel for ticket logs', type: ApplicationCommandOptionType.Channel, channelTypes: [ChannelType.GuildText], required: true }
            ]
        },
        {
            name: 'transcripts',
            description: 'Set channel for saving HTML/TXT transcripts.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'channel', description: 'Text channel for transcripts', type: ApplicationCommandOptionType.Channel, channelTypes: [ChannelType.GuildText], required: true }
            ]
        },
        {
            name: 'staff_role',
            description: 'Add or remove a global staff role.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'role', description: 'Staff role', type: ApplicationCommandOptionType.Role, required: true },
                {
                    name: 'action',
                    description: 'ADD or REMOVE',
                    type: ApplicationCommandOptionType.String,
                    required: true,
                    choices: [
                        { name: 'Add Role', value: 'ADD' },
                        { name: 'Remove Role', value: 'REMOVE' }
                    ]
                }
            ]
        },
        {
            name: 'limits',
            description: 'Configure max open tickets & cooldowns.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'global_limit', description: 'Max open tickets per user (default 3)', type: ApplicationCommandOptionType.Integer, required: false },
                { name: 'cooldown_minutes', description: 'Cooldown after closing a ticket (minutes)', type: ApplicationCommandOptionType.Integer, required: false }
            ]
        },
        {
            name: 'automation',
            description: 'Configure auto-close, auto-delete, and SLA reminders.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'inactivity_hours', description: 'Auto-close ticket after X hours of inactivity', type: ApplicationCommandOptionType.Integer, required: false },
                { name: 'auto_delete_minutes', description: 'Delete channel X minutes after closing (0 = never)', type: ApplicationCommandOptionType.Integer, required: false },
                { name: 'sla_minutes', description: 'Send SLA ping if no response after X minutes', type: ApplicationCommandOptionType.Integer, required: false },
                { name: 'enable_feedback', description: 'Prompt user for 1-5 star review on ticket close', type: ApplicationCommandOptionType.Boolean, required: false }
            ]
        }
    ],

    async execute(client, interaction) {
        const subcommand = interaction.options.getSubcommand();
        const guildId = interaction.guild.id;

        let settings = await GuildSettings.findOne({ guildId });
        if (!settings) {
            settings = await GuildSettings.create({ guildId });
        }

        // 1. VIEW SETTINGS
        if (subcommand === 'view') {
            const staffRolesList = settings.staffRoleIds.length > 0 ? settings.staffRoleIds.map(id => `<@&${id}>`).join(', ') : '*None set*';

            const embed = new EmbedBuilder()
                .setTitle(`⚙️ Ticket Settings: ${interaction.guild.name}`)
                .setColor('#5865F2')
                .addFields(
                    { name: '📁 Default Category', value: settings.ticketCategory ? `<#${settings.ticketCategory}>` : '*None*', inline: true },
                    { name: '📜 Log Channel', value: settings.logChannelId ? `<#${settings.logChannelId}>` : '*None*', inline: true },
                    { name: '📑 Transcript Channel', value: settings.transcriptChannelId ? `<#${settings.transcriptChannelId}>` : '*None*', inline: true },
                    { name: '👥 Staff Roles', value: staffRolesList, inline: false },
                    { name: '🔢 Ticket Limits', value: `Max Open: **${settings.globalTicketLimit}** | Cooldown: **${settings.cooldownMinutes}m**`, inline: true },
                    { name: '⏰ Automation', value: `Inactivity: **${settings.inactivityHours}h** | Auto-Delete: **${settings.autoDeleteMinutes}m** | SLA: **${settings.slaResponseMinutes}m**`, inline: true },
                    { name: '⭐ Feedback System', value: settings.enableFeedback ? 'Enabled' : 'Disabled', inline: true }
                )
                .setFooter({ text: 'Use /settings <option> to update any value' });

            return interaction.reply({ embeds: [embed], ephemeral: true });
        }

        // 2. CATEGORY
        if (subcommand === 'category') {
            const channel = interaction.options.getChannel('channel');
            settings.ticketCategory = channel.id;
            await settings.save();
            return interaction.reply({ content: `✅ Default ticket category set to **${channel.name}** (<#${channel.id}>).`, ephemeral: true });
        }

        // 3. LOGS
        if (subcommand === 'logs') {
            const channel = interaction.options.getChannel('channel');
            settings.logChannelId = channel.id;
            await settings.save();
            return interaction.reply({ content: `✅ Audit log channel set to <#${channel.id}>.`, ephemeral: true });
        }

        // 4. TRANSCRIPTS
        if (subcommand === 'transcripts') {
            const channel = interaction.options.getChannel('channel');
            settings.transcriptChannelId = channel.id;
            await settings.save();
            return interaction.reply({ content: `✅ Transcript channel set to <#${channel.id}>.`, ephemeral: true });
        }

        // 5. STAFF ROLE
        if (subcommand === 'staff_role') {
            const role = interaction.options.getRole('role');
            const action = interaction.options.getString('action');

            if (action === 'ADD') {
                if (!settings.staffRoleIds.includes(role.id)) {
                    settings.staffRoleIds.push(role.id);
                    await settings.save();
                }
                return interaction.reply({ content: `✅ Added <@&${role.id}> as a global support staff role.`, ephemeral: true });
            } else {
                settings.staffRoleIds = settings.staffRoleIds.filter(id => id !== role.id);
                await settings.save();
                return interaction.reply({ content: `✅ Removed <@&${role.id}> from staff roles.`, ephemeral: true });
            }
        }

        // 6. LIMITS
        if (subcommand === 'limits') {
            const globalLimit = interaction.options.getInteger('global_limit');
            const cooldown = interaction.options.getInteger('cooldown_minutes');

            if (globalLimit !== null) settings.globalTicketLimit = globalLimit;
            if (cooldown !== null) settings.cooldownMinutes = cooldown;
            await settings.save();

            return interaction.reply({ content: `✅ Ticket limits updated! (Max Open: ${settings.globalTicketLimit}, Cooldown: ${settings.cooldownMinutes}m)`, ephemeral: true });
        }

        // 7. AUTOMATION
        if (subcommand === 'automation') {
            const inactivity = interaction.options.getInteger('inactivity_hours');
            const autoDelete = interaction.options.getInteger('auto_delete_minutes');
            const sla = interaction.options.getInteger('sla_minutes');
            const feedback = interaction.options.getBoolean('enable_feedback');

            if (inactivity !== null) {
                settings.inactivityHours = inactivity;
                settings.warningHours = Math.max(1, inactivity - 1);
            }
            if (autoDelete !== null) settings.autoDeleteMinutes = autoDelete;
            if (sla !== null) settings.slaResponseMinutes = sla;
            if (feedback !== null) settings.enableFeedback = feedback;

            await settings.save();

            return interaction.reply({ content: '✅ Automation & Feedback settings saved!', ephemeral: true });
        }
    }
};
