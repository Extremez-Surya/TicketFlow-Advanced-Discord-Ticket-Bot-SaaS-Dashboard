const {
    ApplicationCommandType,
    ApplicationCommandOptionType,
    EmbedBuilder,
    PermissionFlagsBits
} = require('discord.js');
const AnalyticsService = require('../services/AnalyticsService.js');

module.exports = {
    name: 'analytics',
    description: 'View server and staff support performance metrics.',
    type: ApplicationCommandType.ChatInput,
    userPermissions: [PermissionFlagsBits.ManageGuild],
    botPermissions: [PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks],
    devOnly: false,

    options: [
        {
            name: 'server',
            description: 'View server-wide ticket metrics.',
            type: ApplicationCommandOptionType.Subcommand
        },
        {
            name: 'staff',
            description: 'View performance analytics for a specific staff member.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'user', description: 'Staff member to inspect', type: ApplicationCommandOptionType.User, required: true }
            ]
        }
    ],

    async execute(client, interaction) {
        const subcommand = interaction.options.getSubcommand();
        const guildId = interaction.guild.id;

        await interaction.deferReply({ ephemeral: true });

        // 1. SERVER ANALYTICS
        if (subcommand === 'server') {
            const data = await AnalyticsService.getServerAnalytics(guildId);

            const embed = new EmbedBuilder()
                .setTitle(`📊 Ticket Analytics: ${interaction.guild.name}`)
                .setColor('#5865F2')
                .addFields(
                    { name: '🎫 Total Tickets', value: `${data.total}`, inline: true },
                    { name: '🟢 Open / Active', value: `${data.open + data.claimed}`, inline: true },
                    { name: '🔒 Closed / Resolved', value: `${data.closed + data.deleted}`, inline: true },
                    { name: '⚡ Avg First Response', value: data.avgResponseMinutes > 0 ? `${data.avgResponseMinutes} min(s)` : 'N/A', inline: true },
                    { name: '⏱️ Avg Resolution Time', value: data.avgResolutionMinutes > 0 ? `${data.avgResolutionMinutes} min(s)` : 'N/A', inline: true },
                    { name: '⭐ Customer Rating', value: `${data.avgRating} / 5 (${data.totalFeedbacks} reviews)`, inline: true }
                )
                .setFooter({ text: 'Support Analytics System' })
                .setTimestamp();

            return interaction.editReply({ embeds: [embed] });
        }

        // 2. STAFF ANALYTICS
        if (subcommand === 'staff') {
            const targetUser = interaction.options.getUser('user');
            const data = await AnalyticsService.getStaffAnalytics(guildId, targetUser.id);

            const embed = new EmbedBuilder()
                .setTitle(`👤 Staff Performance: ${targetUser.tag}`)
                .setColor('#2ECC71')
                .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
                .addFields(
                    { name: '🙋 Tickets Claimed', value: `${data.totalClaimed}`, inline: true },
                    { name: '✅ Tickets Resolved', value: `${data.resolved}`, inline: true },
                    { name: '🔥 Currently Active', value: `${data.active}`, inline: true },
                    { name: '⏱️ Avg Resolution Time', value: data.avgResolutionMinutes > 0 ? `${data.avgResolutionMinutes} min(s)` : 'N/A', inline: true },
                    { name: '⭐ Staff Rating', value: `${data.avgRating} / 5 (${data.totalFeedbacks} reviews)`, inline: true }
                )
                .setTimestamp();

            return interaction.editReply({ embeds: [embed] });
        }
    }
};
