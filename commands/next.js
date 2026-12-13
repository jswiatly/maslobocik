const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("next")
    .setDescription(
      "Pomija aktualny utwór i przechodzi do następnego w kolejce.",
    ),
  async execute(interaction) {
    // Pobranie danych kolejki dla aktualnej gildii
    const queueData = interaction.client.musicQueues?.get(interaction.guild.id);

    if (!queueData || queueData.queue.length === 0) {
      return await interaction.reply("❌ Kolejka jest pusta!");
    }

    // Sprawdzenie, czy jest kolejny utwór w kolejce
    if (queueData.current >= queueData.queue.length - 1) {
      const { cleanupQueue } = require("#commands/play");
      cleanupQueue(interaction.guild.id, interaction.client);
      return await interaction.reply(
        "❌ Pominięto utwór. Kolejka się skończyła!",
      );
    }

    try {
      // Zatrzymujemy playera, co automatycznie wywoła `playNextInQueue`
      queueData.player.stop();

      // Informacja o pominięciu
      await interaction.reply("⏭️ Pominięto utwór. Odtwarzanie następnego...");
    } catch (error) {
      console.error("Błąd w komendzie /next:", error);
      await interaction.reply(
        "❌ Wystąpił błąd podczas przechodzenia do następnego utworu.",
      );
    }
  },
};
