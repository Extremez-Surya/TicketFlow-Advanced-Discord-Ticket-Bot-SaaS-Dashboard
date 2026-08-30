require('dotenv').config();
const mongoose = require('mongoose');

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/discord-ticketbot';

async function resetDatabase() {
  try {
    console.log(`Connecting to MongoDB at: ${uri}...`);
    await mongoose.connect(uri);
    console.log('Connected to MongoDB.');

    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    console.log(`Found ${collections.length} collections.`);

    for (const col of collections) {
      console.log(`Dropping collection: ${col.name}...`);
      await db.collection(col.name).drop();
    }

    console.log('\n🎉 ALL COLLECTIONS DROPPED! Database is 100% FRESH and clean.');
  } catch (error) {
    console.error('❌ Error resetting database:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

resetDatabase();
