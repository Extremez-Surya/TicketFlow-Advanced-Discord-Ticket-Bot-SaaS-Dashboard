const config = require('../config.json');
const { Client, Collection, version } = require('discord.js');

module.exports.CustomClient = class CustomClient extends Client {
    messageCommands = new Collection();
    slashCommands = new Collection();
    developer = process.env.DEVELOPER_IDS ? process.env.DEVELOPER_IDS.split(',') : (config.developerIds || []);

    start() {
        console.log(`◌ discord.js ${version} | ◌ NodeJs ${process.versions.node}`);
        const token = process.env.DISCORD_TOKEN || config.clientToken;

        if (!token || token.trim() === '') {
            console.error('\n❌ ERROR: DISCORD_TOKEN is missing!');
            console.error('Please configure your DISCORD_TOKEN in .env before starting the bot.');
            console.error('Refer to .env.example for required configuration.\n');
            process.exit(1);
        }

        this.login(token).catch(err => {
            console.error('\n❌ ERROR: Failed to login to Discord: ' + err.message);
            console.error('Please verify that your DISCORD_TOKEN in .env is valid and intents are enabled.\n');
        });
    }
}