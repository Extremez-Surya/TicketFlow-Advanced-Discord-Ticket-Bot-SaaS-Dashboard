const mongoose = require('mongoose');

const FormQuestionSchema = new mongoose.Schema({
    id: { type: String, required: true },
    label: { type: String, required: true },
    style: { type: String, enum: ['SHORT', 'PARAGRAPH'], default: 'SHORT' },
    placeholder: { type: String, default: '' },
    required: { type: Boolean, default: true },
    minLength: { type: Number, default: 0 },
    maxLength: { type: Number, default: 1000 }
}, { _id: false });

const TicketOptionSchema = new mongoose.Schema({
    guildId: { type: String, required: true, index: true },
    panelId: { type: String, required: true, index: true },
    optionId: { type: String, required: true, index: true },
    label: { type: String, required: true },
    description: { type: String, default: '' },
    emoji: { type: String, default: '🎫' },
    style: { type: String, enum: ['PRIMARY', 'SECONDARY', 'SUCCESS', 'DANGER'], default: 'PRIMARY' },
    categoryId: { type: String, default: null },
    namingTemplate: { type: String, default: 'ticket-{ticketId}' },
    staffRoleIds: { type: [String], default: [] },
    notificationRoleIds: { type: [String], default: [] },
    allowedRoleIds: { type: [String], default: [] },
    blockedRoleIds: { type: [String], default: [] },
    maxOpenTickets: { type: Number, default: 1 },
    cooldownMinutes: { type: Number, default: 0 },
    defaultPriority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'], default: 'MEDIUM' },
    welcomeMessage: { type: String, default: 'Thank you for contacting support! Staff will assist you shortly.' },
    formQuestions: { type: [FormQuestionSchema], default: [] },
    faqTitle: { type: String, default: null },
    faqContent: { type: String, default: null },
    faqLink: { type: String, default: null },
    enabled: { type: Boolean, default: true }
}, { timestamps: true });

TicketOptionSchema.index({ guildId: 1, optionId: 1 }, { unique: true });

module.exports = mongoose.model('TicketOption', TicketOptionSchema);
