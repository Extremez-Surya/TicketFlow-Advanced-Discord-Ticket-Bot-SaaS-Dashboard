const Ticket = require('../database/models/Ticket.js');
const Feedback = require('../database/models/Feedback.js');

class AnalyticsService {
    /**
     * Get Server-wide ticket statistics
     * @param {String} guildId 
     */
    static async getServerAnalytics(guildId) {
        const tickets = await Ticket.find({ guildId });
        const feedbacks = await Feedback.find({ guildId });

        const total = tickets.length;
        const open = tickets.filter(t => t.status === 'OPEN').length;
        const claimed = tickets.filter(t => t.status === 'CLAIMED').length;
        const closed = tickets.filter(t => t.status === 'CLOSED').length;
        const deleted = tickets.filter(t => t.status === 'DELETED').length;

        // Resolution times
        const closedWithTimes = tickets.filter(t => t.closedAt && t.createdAt);
        let totalResolutionMinutes = 0;
        closedWithTimes.forEach(t => {
            totalResolutionMinutes += (new Date(t.closedAt).getTime() - new Date(t.createdAt).getTime()) / (1000 * 60);
        });
        const avgResolutionMinutes = closedWithTimes.length > 0 ? Math.round(totalResolutionMinutes / closedWithTimes.length) : 0;

        // Response times
        const respondedWithTimes = tickets.filter(t => t.firstResponseAt && t.createdAt);
        let totalResponseMinutes = 0;
        respondedWithTimes.forEach(t => {
            totalResponseMinutes += (new Date(t.firstResponseAt).getTime() - new Date(t.createdAt).getTime()) / (1000 * 60);
        });
        const avgResponseMinutes = respondedWithTimes.length > 0 ? Math.round(totalResponseMinutes / respondedWithTimes.length) : 0;

        // Average feedback
        let totalRating = 0;
        feedbacks.forEach(f => { totalRating += f.rating; });
        const avgRating = feedbacks.length > 0 ? (totalRating / feedbacks.length).toFixed(1) : 'N/A';

        // Options breakdown
        const optionCounts = {};
        tickets.forEach(t => {
            optionCounts[t.optionId] = (optionCounts[t.optionId] || 0) + 1;
        });

        // Priority breakdown
        const priorityCounts = { LOW: 0, MEDIUM: 0, HIGH: 0, URGENT: 0 };
        tickets.forEach(t => {
            if (priorityCounts[t.priority] !== undefined) {
                priorityCounts[t.priority]++;
            }
        });

        return {
            total,
            open,
            claimed,
            closed,
            deleted,
            avgResolutionMinutes,
            avgResponseMinutes,
            avgRating,
            totalFeedbacks: feedbacks.length,
            optionCounts,
            priorityCounts
        };
    }

    /**
     * Get individual Staff performance
     * @param {String} guildId 
     * @param {String} staffUserId 
     */
    static async getStaffAnalytics(guildId, staffUserId) {
        const tickets = await Ticket.find({ guildId, claimedBy: staffUserId });
        const feedbacks = await Feedback.find({ guildId, staffId: staffUserId });

        const totalClaimed = tickets.length;
        const resolved = tickets.filter(t => t.status === 'CLOSED' || t.status === 'DELETED').length;
        const active = tickets.filter(t => t.status === 'CLAIMED').length;

        // Resolution time for this staff
        const closedWithTimes = tickets.filter(t => t.closedAt && t.claimedAt);
        let totalResolutionMinutes = 0;
        closedWithTimes.forEach(t => {
            totalResolutionMinutes += (new Date(t.closedAt).getTime() - new Date(t.claimedAt).getTime()) / (1000 * 60);
        });
        const avgResolutionMinutes = closedWithTimes.length > 0 ? Math.round(totalResolutionMinutes / closedWithTimes.length) : 0;

        // Average rating
        let totalRating = 0;
        feedbacks.forEach(f => { totalRating += f.rating; });
        const avgRating = feedbacks.length > 0 ? (totalRating / feedbacks.length).toFixed(1) : 'N/A';

        return {
            staffUserId,
            totalClaimed,
            resolved,
            active,
            avgResolutionMinutes,
            avgRating,
            totalFeedbacks: feedbacks.length
        };
    }
}

module.exports = AnalyticsService;
