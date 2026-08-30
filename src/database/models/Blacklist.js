const mongoose = require('mongoose');

const BlacklistSchema = new mongoose.Schema({
    guildId: { type: String, required: true, index: true },
    targetId: { type: String, required: true },
    targetType: { type: String, enum: ['USER', 'ROLE'], default: 'USER' },
    reason: { type: String, default: 'No reason provided' },
    addedBy: { type: String, required: true },
    scope: { type: String, default: 'GLOBAL' } // GLOBAL or panelId / optionId
}, { timestamps: true });

BlacklistSchema.index({ guildId: 1, targetId: 1 }, { unique: true });

module.exports = mongoose.model('Blacklist', BlacklistSchema);
