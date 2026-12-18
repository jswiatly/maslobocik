const { SlashCommandBuilder } = require("discord.js");
const { buy } = require("#users");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("unmute")
    .setDescription("Odmutowuje co kurwa ma robić niby.")
    .addUserOption((option) =>
      option
        .setName("użytkownik")
        .setDescription("Użytkownik, któremu chcesz odskleić pizdę.")
        .setRequired(true),
    ),

  async execute(interaction) {
    try {
      const userId = interaction.user.id; // ID użytkownika, który używa komendy

      // Wprowadź ID użytkownika, którego chcesz odmutować
      const targetUser = interaction.options.getUser("użytkownik").id;

      // Pobierz członka serwera na podstawie ID
      const member = interaction.guild.members.cache.get(targetUser);

      // Sprawdzenie, czy użytkownik jest na serwerze
      if (!member) {
        return await interaction.reply(
          `❌ Nie znaleziono użytkownika o ID ${targetUser} na serwerze.`,
        );
      }

      // Sprawdzenie, czy użytkownik jest na kanale głosowym
      if (!member.voice.channel) {
        return await interaction.reply(
          `❌ Użytkownik nie jest na kanale głosowym.`,
        );
      }

      // Wyłączenie uprawnień do mówienia
      if (await buy(userId, 700)) {
        const reason = `Odmutowano.`; // Powód odmutowania
        await member.voice.setMute(false, reason);
        // Odpowiedź w czacie
        await interaction.reply(
          `🔊 Odmutowano użytkownika **${member.user.tag}**`,
        );
      } else {
        return await interaction.reply(`❌ Nie masz tyle Brzostkuw.`);
      }
    } catch (error) {
      console.error("Błąd odmutowania:", error);
      await interaction.reply(
        "❌ Wystąpił błąd podczas próby odmutowania użytkownika.",
      );
    }
  },
};
