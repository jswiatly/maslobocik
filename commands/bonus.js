const { SlashCommandBuilder } = require("discord.js");
const db = require("../db");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("bonus")
    .setDescription("Odbierz dzienny bonus 100 Brzostków!"),
  async execute(interaction) {
    await interaction.deferReply();

    const userID = interaction.user.id;
    const now = new Date();
    const cooldownSeconds = 90;
    const cutoff = new Date(now.getTime() - cooldownSeconds * 1000);
    const user = await db.claimBonus(userID, 100, now, cutoff);

    if (!user) {
      await interaction.editReply(
        `Musisz poczekać ${cooldownSeconds} sekund przed odebraniem kolejnego bonusu!`,
      );
      return;
    }

    await interaction.editReply("Odebrałeś dzienny bonus 100 waluty! 🎉");
  },
};
