const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("dice")
    .setDescription("Rzuca kostką i zwraca liczbę od 1 do 6."),
  async execute(interaction) {
    await interaction.deferReply();
    const roll = Math.floor(Math.random() * 6) + 1;
    await interaction.editReply(`🎲 Wyrzuciłeś: **${roll}**`);
  },
};
