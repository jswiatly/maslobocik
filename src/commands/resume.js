const { SlashCommandBuilder } = require("discord.js");
module.exports = {
  data: new SlashCommandBuilder()
    .setName("resume")
    .setDescription("Wznawia aktualny utwór."),
  async execute(interaction) {
    const queueData = interaction.client.musicQueues?.get(interaction.guild.id);

    if (!queueData) {
      return await interaction.reply("❌ Bot nie odtwarza muzyki!");
    }

    queueData.player.unpause();
    await interaction.reply("▶️ Muzyka została wznowiona.");
  },
};
