const { SlashCommandBuilder } = require("discord.js");
module.exports = {
  data: new SlashCommandBuilder()
    .setName("pause")
    .setDescription("Pauzuje aktualny utwór."),
  async execute(interaction) {
    const queueData = interaction.client.musicQueues?.get(interaction.guild.id);

    if (!queueData) {
      return await interaction.reply("❌ Bot nie odtwarza muzyki!");
    }

    queueData.player.pause();
    await interaction.reply("⏸️ Muzyka została wstrzymana.");
  },
};
