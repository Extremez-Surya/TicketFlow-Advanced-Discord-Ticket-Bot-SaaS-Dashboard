const {
    ApplicationCommandType,
    ApplicationCommandOptionType,
    EmbedBuilder,
    ActionRowBuilder,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder,
    ButtonBuilder,
    ButtonStyle,
    PermissionFlagsBits
} = require('discord.js');

module.exports = {
    name: 'help',
    description: 'Explore all ticket bot commands, features, and setup guides.',
    type: ApplicationCommandType.ChatInput,
    botPermissions: [PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks],
    devOnly: false,

    options: [
        {
            name: 'category',
            description: 'Jump directly to a specific command category',
            type: ApplicationCommandOptionType.String,
            required: false,
            choices: [
                { name: '🎫 Ticket Management', value: 'ticket' },
                { name: '🎨 Panel Configuration', value: 'panel' },
                { name: '⚙️ Server & Automation Settings', value: 'settings' },
                { name: '📊 Analytics & Staff Metrics', value: 'analytics' },
                { name: '🏷️ Tags, FAQ & Blacklist', value: 'utilities' },
                { name: '🚀 Quick Setup Guide', value: 'setup' }
            ]
        }
    ],

    async execute(client, interaction) {
        const selectedCategory = interaction.options.getString('category');

        const pages = {
            main: {
                title: '🎫 Advanced Ticket System — Help Center',
                description: `Welcome to the **Advanced Discord Ticket Bot**! A complete helpdesk and customer support suite for your server.\n\n` +
                    `Select a category from the dropdown menu below to view detailed command usages, permissions, and features.\n\n` +
                    `### 📚 Categories:\n` +
                    `• **🎫 Ticket Management**: In-ticket actions (claim, close, transfer, priority, users)\n` +
                    `• **🎨 Panel Configuration**: Multi-panel setup, custom buttons, dropdowns, forms\n` +
                    `• **⚙️ Server Settings**: Logs, categories, transcripts, limits, auto-close timers\n` +
                    `• **📊 Analytics & Reports**: Server resolution time, response metrics, staff stats\n` +
                    `• **🏷️ Tags, FAQ & Blacklist**: Canned tags, self-help FAQs, user bans\n` +
                    `• **🚀 Quick Setup Guide**: Step-by-step tutorial to get your ticket system running`,
                color: '#5865F2'
            },
            ticket: {
                title: '🎫 Ticket Management Commands',
                description: `Commands used inside ticket channels to manage customer queries and support lifecycle.\n\n` +
                    `• \`/ticket close [reason]\` — Closes the ticket, generates transcript, and requests feedback.\n` +
                    `• \`/ticket reopen\` — Reopens a closed ticket and restores member permissions.\n` +
                    `• \`/ticket claim\` — Claims the ticket to assign yourself as the active staff handler.\n` +
                    `• \`/ticket unclaim\` — Releases the ticket back to the support pool.\n` +
                    `• \`/ticket priority <level>\` — Sets priority to \`Low\`, \`Medium\`, \`High\`, or \`Urgent\`.\n` +
                    `• \`/ticket transfer <option_id>\` — Moves ticket to another department/category.\n` +
                    `• \`/ticket add <user>\` — Adds an extra user/participant to the ticket.\n` +
                    `• \`/ticket remove <user>\` — Removes a participant from the ticket.\n` +
                    `• \`/ticket rename <name>\` — Renames the active ticket channel.\n` +
                    `• \`/ticket transcript\` — Generates and downloads an HTML transcript on demand.\n` +
                    `• \`/ticket delete\` — Permanently deletes the ticket channel.`,
                color: '#57F287'
            },
            panel: {
                title: '🎨 Panel Configuration Commands',
                description: `Admin commands to build and publish interactive ticket panels with custom forms.\n\n` +
                    `• \`/panel create <id> <name> [title] [desc] [color] [ui_type]\`\n` +
                    `  *Creates a panel (UI type: Buttons or Select Menu).* \n\n` +
                    `• \`/panel option_add <panel_id> <option_id> <label> [category] [emoji] [style]\`\n` +
                    `  *Adds a ticket category/option to the panel with category routing.*\n\n` +
                    `• \`/panel option_form <panel_id> <option_id> <key> <label> [style] [required]\`\n` +
                    `  *Adds a custom modal questionnaire before opening a ticket (up to 5 fields).*\n\n` +
                    `• \`/panel publish <panel_id> <#channel>\`\n` +
                    `  *Renders and posts the interactive panel to a Discord channel.*\n\n` +
                    `• \`/panel list\` — Displays all configured panels in this server.\n` +
                    `• \`/panel delete <panel_id>\` — Deletes a panel and its options.`,
                color: '#9B59B6'
            },
            settings: {
                title: '⚙️ Server & Automation Settings',
                description: `Configure server-wide defaults, channels, staff roles, and automation timers.\n\n` +
                    `• \`/settings view\` — Shows all active ticket configurations.\n` +
                    `• \`/settings category <#category>\` — Sets default category for new tickets.\n` +
                    `• \`/settings logs <#channel>\` — Sets audit log channel for ticket events.\n` +
                    `• \`/settings transcripts <#channel>\` — Sets channel where HTML transcripts are stored.\n` +
                    `• \`/settings staff_role <role> <ADD|REMOVE>\` — Configures global support staff roles.\n` +
                    `• \`/settings limits [global_limit] [cooldown_minutes]\` — Configures ticket limits per user.\n` +
                    `• \`/settings automation [inactivity_hours] [auto_delete_minutes] [sla_minutes] [enable_feedback]\`\n` +
                    `  *Configures inactivity warnings, auto-close timers, auto-delete, and SLA alerts.*`,
                color: '#E67E22'
            },
            analytics: {
                title: '📊 Analytics & Performance Metrics',
                description: `Track server resolution speeds, customer satisfaction ratings, and staff productivity.\n\n` +
                    `• \`/analytics server\`\n` +
                    `  *Displays total tickets, active tickets, average first response time, average resolution duration, and customer ratings.*\n\n` +
                    `• \`/analytics staff <user>\`\n` +
                    `  *Inspects performance of an individual staff member (claimed tickets, resolved count, rating).*`,
                color: '#3498DB'
            },
            utilities: {
                title: '🏷️ Tags, FAQ & Blacklist Utilities',
                description: `Helpful tools to speed up responses and safeguard support channels.\n\n` +
                    `### 🏷️ Canned Replies (Tags):\n` +
                    `• \`/tag create <name> <content> [embed]\` — Create reusable quick response.\n` +
                    `• \`/tag send <name>\` — Send a quick reply directly in chat.\n` +
                    `• \`/tag list\` — View all saved tags.\n` +
                    `• \`/tag delete <name>\` — Delete a tag.\n\n` +
                    `### 📖 Pre-Ticket FAQs:\n` +
                    `• \`/faq set <option_id> <title> <content> [link]\` — Show self-help guide before ticket creation.\n` +
                    `• \`/faq list\` — List all active FAQs.\n` +
                    `• \`/faq remove <option_id>\` — Remove FAQ from an option.\n\n` +
                    `### 🚫 Blacklist:\n` +
                    `• \`/blacklist add <user|role> [reason]\` — Block user/role from opening tickets.\n` +
                    `• \`/blacklist remove <user|role>\` — Unblock user/role.\n` +
                    `• \`/blacklist list\` — View blacklisted members.`,
                color: '#F1C40F'
            },
            setup: {
                title: '🚀 Quick 4-Step Setup Guide',
                description: `Get your support system ready in under 2 minutes:\n\n` +
                    `**Step 1: Setup Channels & Staff Roles**\n` +
                    `\`\`\`\n/settings logs channel:#ticket-logs\n/settings transcripts channel:#transcripts\n/settings staff_role role:@Support action:Add Role\n\`\`\`\n` +
                    `**Step 2: Create a Ticket Panel**\n` +
                    `\`\`\`\n/panel create id:support name:"Support Center" title:"🎫 Community Support" ui_type:Buttons\n\`\`\`\n` +
                    `**Step 3: Add Ticket Options**\n` +
                    `\`\`\`\n/panel option_add panel_id:support option_id:general label:"General Support" emoji:❓\n/panel option_add panel_id:support option_id:billing label:"Billing & Payments" emoji:💳\n\`\`\`\n` +
                    `*(Optional) Add a custom question modal:*\n` +
                    `\`\`\`\n/panel option_form panel_id:support option_id:billing question_id:invoice question_label:"Invoice or Order ID"\n\`\`\`\n` +
                    `**Step 4: Publish Panel to Channel**\n` +
                    `\`\`\`\n/panel publish panel_id:support channel:#open-ticket\n\`\`\`\n` +
                    `✅ **Done!** Users can now click buttons to open private ticket channels.`,
                color: '#5865F2'
            }
        };

        const activeCategory = selectedCategory || 'main';
        const initialPage = pages[activeCategory] || pages.main;

        const embed = new EmbedBuilder()
            .setTitle(initialPage.title)
            .setDescription(initialPage.description)
            .setColor(initialPage.color)
            .setFooter({ text: 'Use the dropdown below to navigate categories' })
            .setTimestamp();

        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('help:menu')
            .setPlaceholder('📂 Choose a help category...')
            .addOptions([
                new StringSelectMenuOptionBuilder().setLabel('🏠 Home / Overview').setValue('main').setDescription('General bot overview and categories').setEmoji('📌'),
                new StringSelectMenuOptionBuilder().setLabel('🎫 Ticket Management').setValue('ticket').setDescription('In-ticket commands (claim, close, transfer)').setEmoji('🎫'),
                new StringSelectMenuOptionBuilder().setLabel('🎨 Panel Configuration').setValue('panel').setDescription('Multi-panel creation, options, forms').setEmoji('🎨'),
                new StringSelectMenuOptionBuilder().setLabel('⚙️ Server Settings').setValue('settings').setDescription('Logs, transcripts, staff roles, automation').setEmoji('⚙️'),
                new StringSelectMenuOptionBuilder().setLabel('📊 Analytics & Staff').setValue('analytics').setDescription('Server resolution times & staff metrics').setEmoji('📊'),
                new StringSelectMenuOptionBuilder().setLabel('🏷️ Tags, FAQ & Blacklist').setValue('utilities').setDescription('Canned responses, self-help FAQs, bans').setEmoji('🏷️'),
                new StringSelectMenuOptionBuilder().setLabel('🚀 Quick Setup Guide').setValue('setup').setDescription('Step-by-step setup tutorial').setEmoji('🚀')
            ]);

        const row = new ActionRowBuilder().addComponents(selectMenu);

        const response = await interaction.reply({
            embeds: [embed],
            components: [row],
            ephemeral: true,
            fetchReply: true
        });

        // Interactive collector for the user session
        const collector = response.createMessageComponentCollector({
            filter: (i) => i.user.id === interaction.user.id,
            time: 5 * 60 * 1000 // 5 minutes
        });

        collector.on('collect', async (i) => {
            if (i.customId === 'help:menu') {
                const targetKey = i.values[0];
                const page = pages[targetKey] || pages.main;

                const newEmbed = new EmbedBuilder()
                    .setTitle(page.title)
                    .setDescription(page.description)
                    .setColor(page.color)
                    .setFooter({ text: 'Use the dropdown below to navigate categories' })
                    .setTimestamp();

                await i.update({ embeds: [newEmbed], components: [row] });
            }
        });

        collector.on('end', async () => {
            const disabledRow = new ActionRowBuilder().addComponents(selectMenu.setDisabled(true));
            await interaction.editReply({ components: [disabledRow] }).catch(() => null);
        });
    }
};
