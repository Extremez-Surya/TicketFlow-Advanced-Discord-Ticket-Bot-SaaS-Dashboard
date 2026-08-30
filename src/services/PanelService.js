const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder
} = require('discord.js');
const Panel = require('../database/models/Panel.js');
const TicketOption = require('../database/models/TicketOption.js');
const { logger } = require('../lib/functions/common.js');

class PanelService {
    /**
     * Map string style to ButtonStyle
     */
    static getButtonStyle(styleName) {
        switch (styleName?.toUpperCase()) {
            case 'PRIMARY': return ButtonStyle.Primary;
            case 'SECONDARY': return ButtonStyle.Secondary;
            case 'SUCCESS': return ButtonStyle.Success;
            case 'DANGER': return ButtonStyle.Danger;
            default: return ButtonStyle.Primary;
        }
    }

    /**
     * Build panel Discord Embed
     * @param {Object} panel 
     * @param {Array} options 
     */
    static buildPanelEmbed(panel, options = []) {
        const embed = new EmbedBuilder()
            .setTitle(panel.title || '🎫 Support Center')
            .setDescription(panel.description || 'Please select an option below to create a ticket.')
            .setColor(panel.color || '#5865F2');

        if (panel.bannerUrl) embed.setImage(panel.bannerUrl);
        if (panel.thumbnailUrl) embed.setThumbnail(panel.thumbnailUrl);
        if (panel.footerText) embed.setFooter({ text: panel.footerText });

        // If select menu and options exist, we can optionally list options in fields if description is default
        if (panel.uiType === 'SELECT_MENU' && options.length > 0 && panel.description === 'Please select an option below to create a ticket.') {
            const list = options.map(opt => `${opt.emoji ? opt.emoji + ' ' : ''}**${opt.label}**\n${opt.description || 'Click dropdown below'}`).join('\n\n');
            embed.setDescription(`${panel.description}\n\n${list}`);
        }

        return embed;
    }

    /**
     * Build panel Discord Components (Buttons or Select Menu)
     * @param {Object} panel 
     * @param {Array} options 
     */
    static buildPanelComponents(panel, options = []) {
        const activeOptions = options.filter(opt => opt.enabled !== false);
        if (activeOptions.length === 0) return [];

        const rows = [];

        if (panel.uiType === 'SELECT_MENU' || activeOptions.length > 5) {
            // Select menu representation
            const selectMenu = new StringSelectMenuBuilder()
                .setCustomId(`ticket:select:${panel.panelId}`)
                .setPlaceholder(panel.placeholder || 'Select a ticket category...')
                .setMinValues(1)
                .setMaxValues(1);

            const selectOptions = activeOptions.slice(0, 25).map(opt => {
                const item = new StringSelectMenuOptionBuilder()
                    .setLabel(opt.label.slice(0, 100))
                    .setValue(opt.optionId)
                    .setDescription((opt.description || 'Open a ticket for ' + opt.label).slice(0, 100));

                if (opt.emoji) item.setEmoji(opt.emoji);
                return item;
            });

            selectMenu.addOptions(selectOptions);
            rows.push(new ActionRowBuilder().addComponents(selectMenu));
        } else {
            // Buttons representation (Max 5 buttons per row, max 25 total)
            let currentRow = new ActionRowBuilder();
            activeOptions.forEach((opt, index) => {
                if (index > 0 && index % 5 === 0) {
                    rows.push(currentRow);
                    currentRow = new ActionRowBuilder();
                }

                const button = new ButtonBuilder()
                    .setCustomId(`ticket:create:${panel.panelId}:${opt.optionId}`)
                    .setLabel(opt.label.slice(0, 80))
                    .setStyle(this.getButtonStyle(opt.style));

                if (opt.emoji) button.setEmoji(opt.emoji);
                currentRow.addComponents(button);
            });

            if (currentRow.components.length > 0) {
                rows.push(currentRow);
            }
        }

        return rows;
    }

    /**
     * Publish or re-publish a panel to a Discord channel
     * @param {import('discord.js').Guild} guild 
     * @param {String} panelId 
     * @param {import('discord.js').TextChannel} targetChannel 
     */
    static async publishPanel(guild, panelId, targetChannel) {
        const panel = await Panel.findOne({ guildId: guild.id, panelId });
        if (!panel) throw new Error(`Panel with ID "${panelId}" not found.`);

        const options = await TicketOption.find({ guildId: guild.id, panelId });
        const embed = this.buildPanelEmbed(panel, options);
        const components = this.buildPanelComponents(panel, options);

        let message;
        if (panel.channelId && panel.messageId && panel.channelId === targetChannel.id) {
            // Try to edit existing message
            try {
                const existingMessage = await targetChannel.messages.fetch(panel.messageId);
                if (existingMessage) {
                    message = await existingMessage.edit({ embeds: [embed], components });
                }
            } catch (err) {
                // message not found, will send new
            }
        }

        if (!message) {
            message = await targetChannel.send({ embeds: [embed], components });
        }

        panel.channelId = targetChannel.id;
        panel.messageId = message.id;
        panel.enabled = true;
        await panel.save();

        return message;
    }

    /**
     * Sync and update published panels if options or config changed
     */
    static async syncPanelMessage(guild, panelId) {
        try {
            const panel = await Panel.findOne({ guildId: guild.id, panelId });
            if (!panel || !panel.channelId || !panel.messageId) return;

            const channel = guild.channels.cache.get(panel.channelId) || await guild.channels.fetch(panel.channelId).catch(() => null);
            if (!channel) return;

            const message = await channel.messages.fetch(panel.messageId).catch(() => null);
            if (!message) return;

            const options = await TicketOption.find({ guildId: guild.id, panelId });
            const embed = this.buildPanelEmbed(panel, options);
            const components = this.buildPanelComponents(panel, options);

            await message.edit({ embeds: [embed], components });
        } catch (error) {
            logger.Warn('PanelService', `Failed to sync panel ${panelId}: ${error.message}`);
        }
    }
}

module.exports = PanelService;
