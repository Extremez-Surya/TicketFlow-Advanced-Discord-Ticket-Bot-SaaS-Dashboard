const { Events, EmbedBuilder } = require("discord.js");
const ComponentHandler = require("../interactions/ComponentHandler.js");
const { logger } = require("../lib/functions/common.js");
/** @type {import('../lib/types/index.ts').Event} */

module.exports = {
  name: "onInteraction",
  event: Events.InteractionCreate,
  once: false,

  async execute(client, interaction) {
    try {
      // Handle Buttons
      if (interaction.isButton()) {
        return await ComponentHandler.handleButton(client, interaction);
      }

      // Handle Select Menus (String, User, Role, Channel, Mentionable)
      if (interaction.isStringSelectMenu()) {
        return await ComponentHandler.handleSelectMenu(client, interaction);
      }

      // Handle Modals
      if (interaction.isModalSubmit()) {
        return await ComponentHandler.handleModal(client, interaction);
      }

      // Autocomplete handling
      if (interaction.isAutocomplete()) {
        const command = client.slashCommands.get(interaction.commandName);
        if (command && typeof command.autocomplete === "function") {
          return await command.autocomplete(client, interaction);
        }
        return;
      }

      // Slash Commands & Context Menus
      if (
        !interaction.isChatInputCommand() &&
        !interaction.isContextMenuCommand()
      )
        return;
      if (!interaction.guild) return;

      const Command = client.slashCommands.get(interaction.commandName);
      if (!Command) return;

      const embed = new EmbedBuilder().setColor("Red");

      if (Command.devOnly && !client.developer.includes(interaction.user.id)) {
        return interaction.reply({
          embeds: [
            embed.setDescription(
              "Warning! Access Restricted Developer Command Detected.",
            ),
          ],
          ephemeral: true,
        });
      }

      if (Command.userPermissions && Command.userPermissions.length !== 0) {
        if (!interaction.member.permissions.has(Command.userPermissions)) {
          return interaction.reply({
            embeds: [
              embed.setDescription(
                `You need \`${Array.isArray(Command.userPermissions) ? Command.userPermissions.join(", ") : Command.userPermissions}\` permission(s) to execute this command!`,
              ),
            ],
            ephemeral: true,
          });
        }
      }

      if (Command.botPermissions && Command.botPermissions.length !== 0) {
        if (
          !interaction.guild.members.me.permissions.has(Command.botPermissions)
        ) {
          return interaction.reply({
            embeds: [
              embed.setDescription(
                `I need \`${Array.isArray(Command.botPermissions) ? Command.botPermissions.join(", ") : Command.botPermissions}\` permission(s) to execute this command!`,
              ),
            ],
            ephemeral: true,
          });
        }
      }

      await Command.execute(client, interaction);
    } catch (error) {
      logger.Error("InteractionHandler", error.message);
      if (
        interaction.isRepliable() &&
        !interaction.replied &&
        !interaction.deferred
      ) {
        await interaction
          .reply({
            content:
              "An unexpected error occurred while executing this interaction.",
            ephemeral: true,
          })
          .catch(() => null);
      }
    }
  },
};
