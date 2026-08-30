const { print, logger } = require("../../lib/functions/common.js");
const { Events } = require("discord.js");
const {
  AppMessages,
  AppSlashCommands,
} = require("../../lib/functions/application-ecs-loader.js");
const { connectDatabase } = require("../../database/connect.js");
const AutomationService = require("../../services/AutomationService.js");
const { startApiServer } = require("../../api/server.js");
const { setTimeout: sleep } = require("node:timers/promises");
/** @type {import('../../lib/types/index.ts').Event} */

module.exports = {
  name: "onReady",
  event: Events.ClientReady,
  once: true,

  async execute(client) {
    // 1. Connect MongoDB
    await connectDatabase();

    // 2. Load commands & register with Discord
    await AppMessages(client);
    await sleep(2000);
    await AppSlashCommands(client);

    // 3. Start background automation (Inactivity, Auto-delete, SLA)
    AutomationService.start(client);

    // 4. Start Dashboard Backend API Server
    startApiServer(client);

    console.log(
      `✦ ${print.green(`${print.underline(client.user.username)}`)} online ✓`,
    );
  },
};
