const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("queue")
    .setDescription("Wyświetla aktualną kolejkę utworów."),
  async execute(interaction) {
    // Pobranie danych kolejki dla aktualnej gildii
    const queueData = interaction.client.musicQueues?.get(interaction.guild.id);

    if (!queueData || queueData.queue.length === 0) {
      return await interaction.reply("❌ Kolejka jest pusta!");
    }

    // Aktualnie odtwarzany utwór
    const currentSongIndex = queueData.current;
    const currentSong = queueData.queue[currentSongIndex];

    // Nadchodzące utwory
    const upcomingSongs = queueData.queue.slice(currentSongIndex + 1);

    // Tworzenie osadzonej wiadomości (Embed)
    const embed = new EmbedBuilder()
      .setTitle("🎶 Aktualna kolejka")
      .setColor(3447003)
      .addFields(
        {
          name: "Teraz odtwarzane",
          value: currentSong
            ? `▶️ **${currentSong.title}**`
            : "❌ Brak aktualnie odtwarzanego utworu.",
        },
        {
          name: "Następne utwory",
          value: upcomingSongs.length
            ? upcomingSongs
                .map((song, index) => `**${index + 1}.** ${song.title}`)
                .slice(0, 10) // Ograniczenie do maks. 10 utworów
                .join("\n")
            : "❌ Brak utworów w kolejce.",
        },
      )
      .setFooter({
        text: `Łącznie w kolejce: ${upcomingSongs.length} utworów.`,
      });

    // Odpowiedź z osadzonym komunikatem
    await interaction.reply({ embeds: [embed] });
  },
};
