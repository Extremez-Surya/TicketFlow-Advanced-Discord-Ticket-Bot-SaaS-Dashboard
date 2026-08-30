const mongoose = require('mongoose');

const QuickReplySchema = new mongoose.Schema({
    guildId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    content: { type: String, required: true },
    embed: { type: Boolean, default: false },
    createdBy: { type: String, required: true }
}, { timestamps: true });

QuickReplySchema.index({ guildId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('QuickReply', QuickReplySchema);
