const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ankieta")
    .setDescription(
      "Stwórz ankietę! Nie podawaj opcji jak chcesz ankietę tak/nie",
    )
    .addStringOption((option) =>
      option
        .setName("pytanie")
        .setDescription("Treść pytania ankietowego")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("opcje")
        .setDescription("Opcje odpowiedzi (oddzielone przecinkami)")
        .setRequired(false),
    ),
  async execute(interaction) {
    await interaction.deferReply();

    const question = interaction.options.getString("pytanie");
    const options = interaction.options.getString("opcje");

    const embed = new EmbedBuilder()
      .setColor("#80db8a")
      .setAuthor({
        name: `Ankieta od ${interaction.user.username}`,
      })
      .setTitle(question);

    let reactions = [];

    if (!options) {
      // Ankieta Tak/Nie
      embed.setDescription("👍 Tak / 👎 Nie");
      reactions = ["👍", "👎"];
    } else {
      // Ankieta z własnymi opcjami
      const optionsArray = options.split(",").map((opt) => opt.trim());
      const numberEmojis = [
        "1️⃣",
        "2️⃣",
        "3️⃣",
        "4️⃣",
        "5️⃣",
        "6️⃣",
        "7️⃣",
        "8️⃣",
        "9️⃣",
        "🔟",
      ];

      if (optionsArray.length > 10) {
        await interaction.editReply("Maksymalna liczba opcji to 10!");
        return;
      }

      const description = optionsArray
        .map((opt, index) => `${numberEmojis[index]} ${opt}`)
        .join("\n");

      embed.setDescription(description);
      reactions = numberEmojis.slice(0, optionsArray.length);
    }

    const message = await interaction.editReply({ embeds: [embed] });

    // Dodawanie reakcji
    for (const reaction of reactions) {
      await message.react(reaction);
    }
  },
};

