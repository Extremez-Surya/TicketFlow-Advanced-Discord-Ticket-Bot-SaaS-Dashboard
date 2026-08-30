const mongoose = require('mongoose');

const PanelSchema = new mongoose.Schema({
    guildId: { type: String, required: true, index: true },
    panelId: { type: String, required: true, index: true },
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
    name: { type: String, required: true },
    title: { type: String, default: '🎫 Support Center' },
    description: { type: String, default: 'Please select an option below to create a ticket.' },
    color: { type: String, default: '#5865F2' },
    bannerUrl: { type: String, default: null },
    thumbnailUrl: { type: String, default: null },
    footerText: { type: String, default: 'Ticket Support System' },
    uiType: { type: String, enum: ['BUTTONS', 'SELECT_MENU'], default: 'BUTTONS' },
    placeholder: { type: String, default: 'Select a ticket category...' },
    optionIds: { type: [String], default: [] },
    enabled: { type: Boolean, default: true }
}, { timestamps: true });

PanelSchema.index({ guildId: 1, panelId: 1 }, { unique: true });

module.exports = mongoose.model('Panel', PanelSchema);
