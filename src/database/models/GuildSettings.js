const mongoose = require('mongoose');

const GuildSettingsSchema = new mongoose.Schema({
    guildId: { type: String, required: true, unique: true, index: true },
    ticketCategory: { type: String, default: null },
    logChannelId: { type: String, default: null },
    transcriptChannelId: { type: String, default: null },
    staffRoleIds: { type: [String], default: [] },
    adminRoleIds: { type: [String], default: [] },
    globalTicketLimit: { type: Number, default: 3 },
    cooldownMinutes: { type: Number, default: 5 },
    inactivityHours: { type: Number, default: 24 },
    warningHours: { type: Number, default: 23 },
    autoDeleteMinutes: { type: Number, default: 5 },
    slaResponseMinutes: { type: Number, default: 30 },
    enableFeedback: { type: Boolean, default: true },
    ticketCount: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('GuildSettings', GuildSettingsSchema);
