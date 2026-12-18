const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { getBalance, transfer } = require("#users");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("blik")
    .setDescription("Wyślij Brzostki innemu użytkownikowi.")
    .addUserOption((option) =>
      option
        .setName("użytkownik")
        .setDescription("Użytkownik, któremu chcesz wysłać Brzostki.")
        .setRequired(true),
    )
    .addIntegerOption((option) =>
      option
        .setName("kwota")
        .setDescription("Liczba Brzostków do wysłania.")
        .setRequired(true),
    ),
  async execute(interaction) {
    const sender = interaction.user;
    const recipient = interaction.options.getUser("użytkownik");
    const amount = interaction.options.getInteger("kwota");

    if (sender.id === recipient.id) {
      return await interaction.reply({
        content: "❌ Nie możesz wysłać Brzostków samemu sobie!",
        ephemeral: true,
      });
    }

    if (amount <= 0) {
      return await interaction.reply({
        content: "❌ Kwota musi być większa od 0!",
        ephemeral: true,
      });
    }

    const result = await transfer(sender.id, recipient.id, amount);
    if (!result) {
      return await interaction.reply({
        content: `❌ Nie masz wystarczającej liczby Brzostków! Twoje saldo: ${await getBalance(sender.id)}`,
        ephemeral: true,
      });
    }

    const embed = new EmbedBuilder()
      .setAuthor({
        name: "Przelew BLIK (Brzostki lecą innemu kumplowi)",
      })
      .setTitle(`Wykonano przelew **${sender.tag}** > **${recipient.tag}**`)
      .setDescription(`Kwota przelewu: ${amount} Brzostków`)
      .addFields(
        {
          name: `💰 Twoje nowe sadło: ${result.senderBalance}`,
          value: " ",
          inline: false,
        },
        {
          name: `💰 Nowe sadło odbiorcy: ${result.recipientBalance}`,
          value: " ",
          inline: false,
        },
      )
      .setThumbnail("https://i.imgur.com/xMhD3hE.png")
      .setColor("#2dcd6a");

    await interaction.reply({ embeds: [embed] });
  },
};
