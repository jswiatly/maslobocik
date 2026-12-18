const {
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("history")
    .setDescription("Wyświetla historię ostatnich 10 utworów."),
  async execute(interaction) {
    const queueData = interaction.client.musicQueues?.get(interaction.guild.id);

    if (!queueData || !queueData.history || queueData.history.length === 0) {
      return await interaction.reply("❌ Historia odtwarzania jest pusta!");
    }

    // Pobieranie aktualnie odtwarzanego utworu
    const currentSong = queueData.queue[queueData.current];

    // Pobranie ostatnich 10 utworów, pomijając aktualnie odtwarzany
    const filteredHistory = queueData.history
      .filter((song) => song !== currentSong)
      .slice(-10);

    if (filteredHistory.length === 0) {
      return await interaction.reply("❌ Brak historii do wyświetlenia!");
    }

    // Tworzenie rzędów z maksymalnie 5 przyciskami na rząd
    const rows = [];
    let row = new ActionRowBuilder();

    queueData.historySelections ??= new Map();
    for (let i = 0; i < filteredHistory.length; i++) {
      const song = filteredHistory[i];
      const selectionId = `${interaction.id}_${i}`;
      queueData.historySelections.set(selectionId, song);

      const button = new ButtonBuilder()
        .setCustomId(`history_${selectionId}`)
        .setLabel(
          song.title.length > 80 ? `${song.title.slice(0, 77)}...` : song.title,
        )
        .setStyle(ButtonStyle.Primary);

      row.addComponents(button);

      // Jeśli rząd osiągnie maksymalną liczbę przycisków (5), dodaj go do `rows` i zacznij nowy rząd
      if ((i + 1) % 5 === 0 || i === filteredHistory.length - 1) {
        rows.push(row);
        row = new ActionRowBuilder();
      }
    }

    // Wysyłanie wiadomości z przyciskami
    await interaction.reply({
      content:
        "🕒 Historia ostatnich 10 utworów (kliknij aby dodać ponownie do kolejki):",
      components: rows,
      ephemeral: true, // Wiadomość widoczna tylko dla użytkownika
    });
  },
};
