const { SlashCommandBuilder } = require("discord.js");
const { manageBalance } = require("#users");

const admins = ["214118406109003776", "361498754089484291"];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("odejmij")
    .setDescription("Odejmij Brzostki od konta użytkownika.")
    .addUserOption((option) =>
      option
        .setName("użytkownik")
        .setDescription("Użytkownik, któremu chcesz odjąć Brzostki.")
        .setRequired(true),
    )
    .addIntegerOption((option) =>
      option
        .setName("kwota")
        .setDescription("Liczba Brzostków do zabrania.")
        .setRequired(true),
    ),
  async execute(interaction) {
    // Sprawdzanie, czy użytkownik ma uprawnienia
    if (!admins.includes(interaction.user.id)) {
      return await interaction.reply({
        content: "❌ Nie masz uprawnień do użycia tej komendy!",
        ephemeral: true,
      });
    }

    // Pobranie użytkownika i kwoty
    const targetUser = interaction.options.getUser("użytkownik");
    const amount = interaction.options.getInteger("kwota");

    // Walidacja kwoty
    if (amount <= 0) {
      return await interaction.reply("Kwota musi być większa od 0.");
    }

    // Aktualizacja salda użytkownika
    manageBalance(targetUser.id, -amount).then((newBalance) => {
      interaction.reply(
        `Zabrano **${amount}** Brzostków użytkownikowi **${targetUser.tag}**! Nowe saldo: **${newBalance}** Brzostków.`,
      );
    });
  },
};
