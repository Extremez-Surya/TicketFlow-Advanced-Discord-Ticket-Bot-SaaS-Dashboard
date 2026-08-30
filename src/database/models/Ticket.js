const mongoose = require('mongoose');

const TicketActionSchema = new mongoose.Schema({
    action: { type: String, required: true },
    userId: { type: String, required: true },
    details: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now }
}, { _id: false });

const TicketSchema = new mongoose.Schema({
    guildId: { type: String, required: true, index: true },
    ticketId: { type: String, required: true, index: true },
    ticketNumber: { type: Number, required: true },
    channelId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    panelId: { type: String, required: true },
    optionId: { type: String, required: true },
    status: { type: String, enum: ['OPEN', 'CLAIMED', 'CLOSED', 'DELETED'], default: 'OPEN', index: true },
    priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'], default: 'MEDIUM' },
    claimedBy: { type: String, default: null },
    claimedAt: { type: Date, default: null },
    participants: { type: [String], default: [] },
    formAnswers: { type: Map, of: String, default: {} },
    firstResponseAt: { type: Date, default: null },
    lastStaffActivityAt: { type: Date, default: null },
    lastUserActivityAt: { type: Date, default: Date.now },
    warnedForInactivity: { type: Boolean, default: false },
    slaWarned: { type: Boolean, default: false },
    closedBy: { type: String, default: null },
    closedAt: { type: Date, default: null },
    closeReason: { type: String, default: 'Resolved' },
    reopenedAt: { type: Date, default: null },
    reopenedBy: { type: String, default: null },
    transcriptUrl: { type: String, default: null },
    welcomeMessageId: { type: String, default: null },
    history: { type: [TicketActionSchema], default: [] }
}, { timestamps: true });

TicketSchema.index({ guildId: 1, ticketId: 1 }, { unique: true });
TicketSchema.index({ guildId: 1, userId: 1, status: 1 });

module.exports = mongoose.model('Ticket', TicketSchema);
