const { SlashCommandBuilder } = require("discord.js");
const { buy } = require("#users");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("mute")
    .setDescription("Rzuca D6 i mutuje wybranego usera.")
    .addUserOption((option) =>
      option
        .setName("użytkownik")
        .setDescription("Użytkownik, któremu chcesz skleić pizdę.")
        .setRequired(true),
    ),

  async execute(interaction) {
    try {
      const userId = interaction.user.id; // ID użytkownika, który używa komendy

      // Wprowadź ID użytkownika, którego chcesz zmutować
      const targetUser = interaction.options.getUser("użytkownik").id;
      // Rzut D6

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
      if (await buy(userId, 500)) {
        const roll = Math.floor(Math.random() * 6) + 1; // Wynik od 1 do 6
        const muteDuration = roll * 60 * 1000; // Czas mutowania w milisekundach
        const muteMinutes = roll; // Wynik w minutach

        const reason = `Zmutowano na ${muteMinutes} minut(y) po rzucie D6.`; // Powód mutowania
        await member.voice.setMute(true, reason);
        // Odpowiedź w czacie
        await interaction.reply(
          `🎲 Rzut D6: **${roll}**. 🔇 Zmutowano użytkownika **${member.user.tag}** na ${muteMinutes} minut(y).`,
        );
        setTimeout(async () => {
          try {
            await member.voice.setMute(false, "Czas mutowania minął.");
            console.log(
              `✅ Automatycznie odmutowano użytkownika ${member.user.tag}.`,
            );
          } catch (error) {
            console.error(
              `❌ Błąd przy odmutowaniu użytkownika ${member.user.tag}:`,
              error,
            );
          }
        }, muteDuration);
      } else {
        return await interaction.reply(`❌ Nie masz tyle Brzostkuw.`);
      }

      // Automatyczne odmutowanie po czasie
    } catch (error) {
      console.error("Błąd mutowania:", error);
      await interaction.reply(
        "❌ Wystąpił błąd podczas próby zmutowania użytkownika.",
      );
    }
  },
};
