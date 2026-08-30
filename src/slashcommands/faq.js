const {
    ApplicationCommandType,
    ApplicationCommandOptionType,
    EmbedBuilder,
    PermissionFlagsBits
} = require('discord.js');
const TicketOption = require('../database/models/TicketOption.js');

module.exports = {
    name: 'faq',
    description: 'Configure self-service FAQ before ticket creation.',
    type: ApplicationCommandType.ChatInput,
    userPermissions: [PermissionFlagsBits.ManageGuild],
    botPermissions: [PermissionFlagsBits.SendMessages],
    devOnly: false,

    options: [
        {
            name: 'set',
            description: 'Attach an FAQ guide to a ticket option before user creates ticket.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'option_id', description: 'Option ID to attach FAQ to', type: ApplicationCommandOptionType.String, required: true },
                { name: 'title', description: 'FAQ Modal / Embed Title', type: ApplicationCommandOptionType.String, required: true },
                { name: 'content', description: 'FAQ content and troubleshooting steps', type: ApplicationCommandOptionType.String, required: true },
                { name: 'link', description: 'Documentation or external URL', type: ApplicationCommandOptionType.String, required: false }
            ]
        },
        {
            name: 'remove',
            description: 'Remove FAQ from a ticket option.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'option_id', description: 'Option ID to remove FAQ from', type: ApplicationCommandOptionType.String, required: true }
            ]
        },
        {
            name: 'list',
            description: 'List all ticket options with FAQ configured.',
            type: ApplicationCommandOptionType.Subcommand
        }
    ],

    async execute(client, interaction) {
        const subcommand = interaction.options.getSubcommand();
        const guildId = interaction.guild.id;

        // 1. SET
        if (subcommand === 'set') {
            const optionId = interaction.options.getString('option_id').toLowerCase().trim();
            const title = interaction.options.getString('title');
            const content = interaction.options.getString('content');
            const link = interaction.options.getString('link') || null;

            const option = await TicketOption.findOne({ guildId, optionId });
            if (!option) return interaction.reply({ content: `❌ Option \`${optionId}\` not found.`, ephemeral: true });

            option.faqTitle = title;
            option.faqContent = content;
            option.faqLink = link;
            await option.save();

            return interaction.reply({
                content: `✅ FAQ configured for option **${option.label}** (\`${optionId}\`)!\nWhen users click this option, they will see the FAQ before creating a ticket.`,
                ephemeral: true
            });
        }

        // 2. REMOVE
        if (subcommand === 'remove') {
            const optionId = interaction.options.getString('option_id').toLowerCase().trim();
            const option = await TicketOption.findOne({ guildId, optionId });
            if (!option) return interaction.reply({ content: `❌ Option \`${optionId}\` not found.`, ephemeral: true });

            option.faqTitle = null;
            option.faqContent = null;
            option.faqLink = null;
            await option.save();

            return interaction.reply({ content: `✅ Removed FAQ from option \`${optionId}\`.`, ephemeral: true });
        }

        // 3. LIST
        if (subcommand === 'list') {
            const options = await TicketOption.find({ guildId, faqTitle: { $ne: null } });
            if (options.length === 0) {
                return interaction.reply({ content: 'ℹ️ No FAQs currently configured. Use `/faq set` to add one.', ephemeral: true });
            }

            const embed = new EmbedBuilder()
                .setTitle('📖 Active Ticket Option FAQs')
                .setColor('#5865F2')
                .setDescription(options.map(o => `• **${o.label}** (\`${o.optionId}\`)\n  **Title:** ${o.faqTitle}\n  **Snippet:** ${o.faqContent.slice(0, 80)}...`).join('\n\n'));

            return interaction.reply({ embeds: [embed], ephemeral: true });
        }
    }
};
