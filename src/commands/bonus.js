const { SlashCommandBuilder } = require("discord.js");
const { claimBonus } = require("#users");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("bonus")
    .setDescription("Odbierz dzienny bonus 100 Brzostków!"),
  async execute(interaction) {
    await interaction.deferReply();

    const userID = interaction.user.id;
    const cooldownSeconds = 90;
    const user = await claimBonus(userID, 100, cooldownSeconds);

    if (!user) {
      await interaction.editReply(
        `Musisz poczekać ${cooldownSeconds} sekund przed odebraniem kolejnego bonusu!`,
      );
      return;
    }

    await interaction.editReply("Odebrałeś dzienny bonus 100 waluty! 🎉");
  },
};
