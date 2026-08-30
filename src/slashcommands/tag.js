const {
    ApplicationCommandType,
    ApplicationCommandOptionType,
    EmbedBuilder,
    PermissionFlagsBits
} = require('discord.js');
const QuickReply = require('../database/models/QuickReply.js');

module.exports = {
    name: 'tag',
    description: 'Create and send canned responses / quick replies.',
    type: ApplicationCommandType.ChatInput,
    botPermissions: [PermissionFlagsBits.SendMessages],
    devOnly: false,

    options: [
        {
            name: 'send',
            description: 'Send a quick reply tag to the channel.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'name', description: 'Name of the tag', type: ApplicationCommandOptionType.String, required: true }
            ]
        },
        {
            name: 'create',
            description: 'Create a new canned quick reply.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'name', description: 'Tag trigger name (e.g. payment, refund)', type: ApplicationCommandOptionType.String, required: true },
                { name: 'content', description: 'Message content for the tag', type: ApplicationCommandOptionType.String, required: true },
                { name: 'embed', description: 'Send as an embed?', type: ApplicationCommandOptionType.Boolean, required: false }
            ]
        },
        {
            name: 'delete',
            description: 'Delete a quick reply tag.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'name', description: 'Tag name to delete', type: ApplicationCommandOptionType.String, required: true }
            ]
        },
        {
            name: 'list',
            description: 'List all available tags.',
            type: ApplicationCommandOptionType.Subcommand
        }
    ],

    async execute(client, interaction) {
        const subcommand = interaction.options.getSubcommand();
        const guildId = interaction.guild.id;

        // 1. SEND
        if (subcommand === 'send') {
            const name = interaction.options.getString('name').toLowerCase().trim();
            const tag = await QuickReply.findOne({ guildId, name });

            if (!tag) {
                return interaction.reply({ content: `❌ Tag \`${name}\` does not exist. Use \`/tag list\` to see available tags.`, ephemeral: true });
            }

            if (tag.embed) {
                const embed = new EmbedBuilder()
                    .setDescription(tag.content)
                    .setColor('#5865F2');
                return interaction.reply({ embeds: [embed] });
            }

            return interaction.reply({ content: tag.content });
        }

        // 2. CREATE
        if (subcommand === 'create') {
            if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
                return interaction.reply({ content: '🚫 You need `Manage Server` permissions to create tags.', ephemeral: true });
            }

            const name = interaction.options.getString('name').toLowerCase().trim();
            const content = interaction.options.getString('content');
            const embed = interaction.options.getBoolean('embed') ?? false;

            await QuickReply.findOneAndUpdate(
                { guildId, name },
                { guildId, name, content, embed, createdBy: interaction.user.id },
                { upsert: true, new: true }
            );

            return interaction.reply({ content: `✅ Tag **${name}** has been saved! Use \`/tag send name:${name}\` to use it.`, ephemeral: true });
        }

        // 3. DELETE
        if (subcommand === 'delete') {
            if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
                return interaction.reply({ content: '🚫 You need `Manage Server` permissions to delete tags.', ephemeral: true });
            }

            const name = interaction.options.getString('name').toLowerCase().trim();
            const deleted = await QuickReply.findOneAndDelete({ guildId, name });

            if (!deleted) {
                return interaction.reply({ content: `❌ Tag \`${name}\` not found.`, ephemeral: true });
            }

            return interaction.reply({ content: `✅ Tag **${name}** deleted.`, ephemeral: true });
        }

        // 4. LIST
        if (subcommand === 'list') {
            const tags = await QuickReply.find({ guildId });
            if (tags.length === 0) {
                return interaction.reply({ content: 'ℹ️ No quick reply tags created yet. Create one with `/tag create`.', ephemeral: true });
            }

            const embed = new EmbedBuilder()
                .setTitle('🏷️ Available Quick Reply Tags')
                .setColor('#5865F2')
                .setDescription(tags.map(t => `• **${t.name}** — ${t.content.slice(0, 60)}...`).join('\n'))
                .setFooter({ text: 'Use /tag send [name] in any channel' });

            return interaction.reply({ embeds: [embed], ephemeral: true });
        }
    }
};
