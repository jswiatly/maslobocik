const { SlashCommandBuilder } = require("discord.js");
const {
  AudioPlayerStatus,
  VoiceConnectionStatus,
} = require("@discordjs/voice");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("stop")
    .setDescription(
      "Zatrzymuje muzykę, opuszcza kanał głosowy i czyści kolejkę.",
    ),
  async execute(interaction) {
    // Pobranie danych muzyki dla aktualnej gildii
    const queueData = interaction.client.musicQueues?.get(interaction.guild.id);

    if (!queueData) {
      return await interaction.reply(
        "❌ Bot nie jest połączony z kanałem głosowym ani nic nie gra!",
      );
    }

    const { connection, player } = queueData;

    try {
      // Zatrzymanie playera
      if (player && player.state.status === AudioPlayerStatus.Playing) {
        player.stop();
      }

      // Zniszczenie połączenia głosowego
      if (
        connection &&
        connection.state.status !== VoiceConnectionStatus.Destroyed
      ) {
        connection.destroy();
      }

      // Czyszczenie kolejki
      interaction.client.musicQueues.delete(interaction.guild.id);

      // Odpowiedź dla użytkownika
      await interaction.reply(
        "⏹️ Muzyka została zatrzymana, bot opuścił kanał głosowy, a kolejka została wyczyszczona.",
      );
    } catch (error) {
      console.error("Stop command error:", error);
      await interaction.reply("❌ Wystąpił błąd podczas zatrzymywania muzyki.");
    }
  },
};
