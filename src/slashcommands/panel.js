const {
    ApplicationCommandType,
    ApplicationCommandOptionType,
    EmbedBuilder,
    ChannelType,
    PermissionFlagsBits
} = require('discord.js');
const Panel = require('../database/models/Panel.js');
const TicketOption = require('../database/models/TicketOption.js');
const PanelService = require('../services/PanelService.js');

module.exports = {
    name: 'panel',
    description: 'Configure and publish multi-ticket panels.',
    type: ApplicationCommandType.ChatInput,
    userPermissions: [PermissionFlagsBits.ManageGuild],
    botPermissions: [PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.ManageChannels],
    devOnly: false,

    options: [
        {
            name: 'create',
            description: 'Create a new ticket panel.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'id', description: 'Unique panel ID (e.g. support, billing)', type: ApplicationCommandOptionType.String, required: true },
                { name: 'name', description: 'Internal name for the panel', type: ApplicationCommandOptionType.String, required: true },
                { name: 'title', description: 'Embed title', type: ApplicationCommandOptionType.String, required: false },
                { name: 'description', description: 'Embed description', type: ApplicationCommandOptionType.String, required: false },
                { name: 'color', description: 'HEX color code (e.g. #5865F2)', type: ApplicationCommandOptionType.String, required: false },
                {
                    name: 'ui_type',
                    description: 'UI layout style',
                    type: ApplicationCommandOptionType.String,
                    choices: [
                        { name: 'Buttons', value: 'BUTTONS' },
                        { name: 'Select Menu (Dropdown)', value: 'SELECT_MENU' }
                    ],
                    required: false
                }
            ]
        },
        {
            name: 'option_add',
            description: 'Add a ticket option/category to a panel.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'panel_id', description: 'Panel ID to attach to', type: ApplicationCommandOptionType.String, required: true },
                { name: 'option_id', description: 'Unique option ID (e.g. tech, billing)', type: ApplicationCommandOptionType.String, required: true },
                { name: 'label', description: 'Button/Dropdown label (e.g. Technical Support)', type: ApplicationCommandOptionType.String, required: true },
                { name: 'category', description: 'Category to create tickets inside', type: ApplicationCommandOptionType.Channel, channelTypes: [ChannelType.GuildCategory], required: false },
                { name: 'emoji', description: 'Emoji for button/select option (e.g. 🔧)', type: ApplicationCommandOptionType.String, required: false },
                {
                    name: 'style',
                    description: 'Button color style',
                    type: ApplicationCommandOptionType.String,
                    choices: [
                        { name: 'Primary (Blue)', value: 'PRIMARY' },
                        { name: 'Secondary (Gray)', value: 'SECONDARY' },
                        { name: 'Success (Green)', value: 'SUCCESS' },
                        { name: 'Danger (Red)', value: 'DANGER' }
                    ],
                    required: false
                },
                { name: 'description', description: 'Short description for select menus', type: ApplicationCommandOptionType.String, required: false },
                { name: 'welcome_message', description: 'Custom welcome greeting in ticket', type: ApplicationCommandOptionType.String, required: false }
            ]
        },
        {
            name: 'option_form',
            description: 'Add a custom modal question to a ticket option.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'panel_id', description: 'Panel ID', type: ApplicationCommandOptionType.String, required: true },
                { name: 'option_id', description: 'Option ID', type: ApplicationCommandOptionType.String, required: true },
                { name: 'question_id', description: 'Unique question field key (e.g. bug_desc)', type: ApplicationCommandOptionType.String, required: true },
                { name: 'question_label', description: 'Question text displayed in modal', type: ApplicationCommandOptionType.String, required: true },
                {
                    name: 'style',
                    description: 'Single line vs Paragraph',
                    type: ApplicationCommandOptionType.String,
                    choices: [
                        { name: 'Short text', value: 'SHORT' },
                        { name: 'Paragraph / Multi-line', value: 'PARAGRAPH' }
                    ],
                    required: false
                },
                { name: 'placeholder', description: 'Placeholder hint', type: ApplicationCommandOptionType.String, required: false },
                { name: 'required', description: 'Is this field mandatory?', type: ApplicationCommandOptionType.Boolean, required: false }
            ]
        },
        {
            name: 'publish',
            description: 'Publish a panel to a channel.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'panel_id', description: 'Panel ID to publish', type: ApplicationCommandOptionType.String, required: true },
                { name: 'channel', description: 'Target channel', type: ApplicationCommandOptionType.Channel, channelTypes: [ChannelType.GuildText], required: true }
            ]
        },
        {
            name: 'list',
            description: 'List all configured ticket panels in this server.',
            type: ApplicationCommandOptionType.Subcommand
        },
        {
            name: 'delete',
            description: 'Delete a ticket panel.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                { name: 'panel_id', description: 'Panel ID to delete', type: ApplicationCommandOptionType.String, required: true }
            ]
        }
    ],

    async execute(client, interaction) {
        const subcommand = interaction.options.getSubcommand();
        const guildId = interaction.guild.id;

        // 1. CREATE PANEL
        if (subcommand === 'create') {
            const id = interaction.options.getString('id').toLowerCase().trim();
            const name = interaction.options.getString('name');
            const title = interaction.options.getString('title') || `🎫 ${name}`;
            const description = interaction.options.getString('description') || 'Please select an option below to open a ticket.';
            const color = interaction.options.getString('color') || '#5865F2';
            const uiType = interaction.options.getString('ui_type') || 'BUTTONS';

            const existing = await Panel.findOne({ guildId, panelId: id });
            if (existing) {
                return interaction.reply({ content: `❌ Panel with ID \`${id}\` already exists.`, ephemeral: true });
            }

            await Panel.create({
                guildId,
                panelId: id,
                name,
                title,
                description,
                color,
                uiType
            });

            return interaction.reply({
                content: `✅ Panel **${name}** (\`${id}\`) created!\nNow use \`/panel option_add\` to add ticket options, then \`/panel publish\` to post it.`,
                ephemeral: true
            });
        }

        // 2. ADD OPTION
        if (subcommand === 'option_add') {
            const panelId = interaction.options.getString('panel_id').toLowerCase().trim();
            const optionId = interaction.options.getString('option_id').toLowerCase().trim();
            const label = interaction.options.getString('label');
            const category = interaction.options.getChannel('category');
            const emoji = interaction.options.getString('emoji') || '🎫';
            const style = interaction.options.getString('style') || 'PRIMARY';
            const description = interaction.options.getString('description') || '';
            const welcomeMessage = interaction.options.getString('welcome_message') || undefined;

            const panel = await Panel.findOne({ guildId, panelId });
            if (!panel) return interaction.reply({ content: `❌ Panel \`${panelId}\` not found.`, ephemeral: true });

            let option = await TicketOption.findOne({ guildId, optionId });
            if (option) {
                option.panelId = panelId;
                option.label = label;
                option.categoryId = category ? category.id : null;
                option.emoji = emoji;
                option.style = style;
                option.description = description;
                if (welcomeMessage) option.welcomeMessage = welcomeMessage;
                await option.save();
            } else {
                option = await TicketOption.create({
                    guildId,
                    panelId,
                    optionId,
                    label,
                    categoryId: category ? category.id : null,
                    emoji,
                    style,
                    description,
                    welcomeMessage
                });
            }

            if (!panel.optionIds.includes(optionId)) {
                panel.optionIds.push(optionId);
                await panel.save();
            }

            await PanelService.syncPanelMessage(interaction.guild, panelId);

            return interaction.reply({
                content: `✅ Added option **${emoji} ${label}** (\`${optionId}\`) to panel \`${panelId}\`!`,
                ephemeral: true
            });
        }

        // 3. ADD FORM QUESTION
        if (subcommand === 'option_form') {
            const panelId = interaction.options.getString('panel_id').toLowerCase().trim();
            const optionId = interaction.options.getString('option_id').toLowerCase().trim();
            const questionId = interaction.options.getString('question_id').toLowerCase().trim();
            const questionLabel = interaction.options.getString('question_label');
            const style = interaction.options.getString('style') || 'SHORT';
            const placeholder = interaction.options.getString('placeholder') || '';
            const required = interaction.options.getBoolean('required') ?? true;

            const option = await TicketOption.findOne({ guildId, panelId, optionId });
            if (!option) return interaction.reply({ content: `❌ Option \`${optionId}\` not found in panel \`${panelId}\`.`, ephemeral: true });

            if (option.formQuestions.length >= 5) {
                return interaction.reply({ content: '❌ Maximum 5 questions per modal allowed by Discord.', ephemeral: true });
            }

            option.formQuestions.push({
                id: questionId,
                label: questionLabel,
                style,
                placeholder,
                required
            });
            await option.save();

            return interaction.reply({
                content: `✅ Form question **"${questionLabel}"** added to option \`${optionId}\`! Users clicking this option will fill this form modal.`,
                ephemeral: true
            });
        }

        // 4. PUBLISH PANEL
        if (subcommand === 'publish') {
            const panelId = interaction.options.getString('panel_id').toLowerCase().trim();
            const channel = interaction.options.getChannel('channel');

            await interaction.deferReply({ ephemeral: true });
            try {
                const message = await PanelService.publishPanel(interaction.guild, panelId, channel);
                return interaction.editReply({
                    content: `🎉 Panel \`${panelId}\` successfully published to <#${channel.id}>! [Jump to Message](${message.url})`
                });
            } catch (err) {
                return interaction.editReply({ content: `❌ Failed to publish panel: ${err.message}` });
            }
        }

        // 5. LIST PANELS
        if (subcommand === 'list') {
            const panels = await Panel.find({ guildId });
            if (panels.length === 0) {
                return interaction.reply({ content: 'ℹ️ No ticket panels configured yet in this server. Use `/panel create` to start.', ephemeral: true });
            }

            const embed = new EmbedBuilder()
                .setTitle('📋 Configured Ticket Panels')
                .setColor('#5865F2')
                .setDescription(panels.map(p => `• **${p.name}** (\`${p.panelId}\`) — UI: \`${p.uiType}\` | Options: **${p.optionIds.length}** | Channel: ${p.channelId ? `<#${p.channelId}>` : '*Not published*'}`).join('\n\n'))
                .setFooter({ text: 'Use /panel option_add or /panel publish to manage' });

            return interaction.reply({ embeds: [embed], ephemeral: true });
        }

        // 6. DELETE PANEL
        if (subcommand === 'delete') {
            const panelId = interaction.options.getString('panel_id').toLowerCase().trim();
            const panel = await Panel.findOneAndDelete({ guildId, panelId });
            if (!panel) return interaction.reply({ content: `❌ Panel \`${panelId}\` not found.`, ephemeral: true });

            await TicketOption.deleteMany({ guildId, panelId });
            return interaction.reply({ content: `✅ Panel \`${panelId}\` and associated options have been deleted.`, ephemeral: true });
        }
    }
};
