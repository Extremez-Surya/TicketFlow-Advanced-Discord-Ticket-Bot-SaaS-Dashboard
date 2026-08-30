const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth.js');
const QuickReply = require('../../database/models/QuickReply.js');
const TicketOption = require('../../database/models/TicketOption.js');

module.exports = () => {
    // 1. Get FAQs (from Ticket Options) and Quick Replies
    router.get('/guild/:guildId', requireAuth, async (req, res) => {
        const { guildId } = req.params;

        try {
            const [quickReplies, optionsWithFaq] = await Promise.all([
                QuickReply.find({ guildId }).lean(),
                TicketOption.find({ guildId, faqTitle: { $ne: null } }).lean()
            ]);

            const faqs = optionsWithFaq.map(o => ({
                id: o._id,
                optionId: o.optionId,
                label: o.label,
                title: o.faqTitle,
                content: o.faqContent,
                link: o.faqLink
            }));

            res.json({ quickReplies, faqs });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 2. Create / Update Quick Reply
    router.post('/guild/:guildId/quick-replies', requireAuth, async (req, res) => {
        const { guildId } = req.params;
        const { name, content, category = 'General' } = req.body;

        try {
            const cleanName = name.toLowerCase().trim().replace(/[^a-z0-9_-]/g, '');
            const reply = await QuickReply.findOneAndUpdate(
                { guildId, name: cleanName },
                { $set: { guildId, name: cleanName, content, category } },
                { upsert: true, new: true }
            );

            res.json({ message: 'Quick reply saved', quickReply: reply });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 3. Delete Quick Reply
    router.delete('/guild/:guildId/quick-replies/:name', requireAuth, async (req, res) => {
        const { guildId, name } = req.params;

        try {
            await QuickReply.deleteOne({ guildId, name: name.toLowerCase() });
            res.json({ message: 'Quick reply deleted' });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    // 4. Update FAQ on Option
    router.put('/guild/:guildId/faq/:optionId', requireAuth, async (req, res) => {
        const { guildId, optionId } = req.params;
        const { title, content, link } = req.body;

        try {
            const option = await TicketOption.findOneAndUpdate(
                { guildId, optionId },
                { $set: { faqTitle: title, faqContent: content, faqLink: link } },
                { new: true }
            );

            if (!option) return res.status(404).json({ error: 'Option not found' });
            res.json({ message: 'FAQ updated successfully', option });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    });

    return router;
};
