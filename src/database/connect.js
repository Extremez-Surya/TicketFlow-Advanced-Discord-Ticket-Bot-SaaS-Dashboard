const mongoose = require('mongoose');
const { logger } = require('../lib/functions/common.js');

async function connectDatabase() {
    const mongoUri = process.env.MONGODB_URI || process.env.DATABASE_URL || 'mongodb://127.0.0.1:27017/discord-ticketbot';

    try {
        mongoose.set('strictQuery', false);
        await mongoose.connect(mongoUri);
        logger.Info('MongoDB', 'Connected successfully.');
    } catch (error) {
        logger.Error('MongoDB', `Connection failed: ${error.message}`);
    }
}

module.exports = { connectDatabase };
