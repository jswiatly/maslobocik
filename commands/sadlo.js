const { SlashCommandBuilder } = require("discord.js");
const { getBalance } = require("#users");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("sadlo")
    .setDescription("Sprawdź swoje Brzostki."),
  async execute(interaction) {
    await getBalance(interaction.user.id).then((balance) => {
      interaction.reply(`Twoje sadło wynosi: **${balance}** Brzostków.`);
    });
  },
};
