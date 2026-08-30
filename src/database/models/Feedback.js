const mongoose = require('mongoose');

const FeedbackSchema = new mongoose.Schema({
    guildId: { type: String, required: true, index: true },
    ticketId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    staffId: { type: String, default: null },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '' }
}, { timestamps: true });

FeedbackSchema.index({ guildId: 1, ticketId: 1 }, { unique: true });

module.exports = mongoose.model('Feedback', FeedbackSchema);
