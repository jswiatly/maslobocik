const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { getRank } = require("#users");
const { getDiscordUser } = require("#helpers");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("top")
    .setDescription("Kto ma najwięcej Brzostków?"),
  async execute(interaction) {
    await interaction.deferReply();
    try {
      let users = await getRank(10);
      const embed = new EmbedBuilder()
        .setTitle("Ranking Brzostków")
        .setThumbnail("https://i.imgur.com/xMhD3hE.png")
        .setColor("#ffc400");

      // Pobierz wszystkie dane użytkowników najpierw
      const usersData = await Promise.all(
        users.map(async (user) => {
          const duser = await getDiscordUser(user.id);
          return {
            username: duser.username,
            balance: user.balance,
          };
        }),
      );

      // Dodaj pola do embedu w odpowiedniej kolejności
      const puchary = ["🥇", "🥈", "🥉"];
      usersData.forEach((userData, index) => {
        embed.addFields([
          {
            name: `${index < 3 ? puchary[index] : ""} **${
              userData.username
            }** - ${userData.balance} Brzostki/ów`,
            value: ` `,
            inline: false,
          },
        ]);
      });

      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error("Błąd w komendzie /top:", error);
      await interaction.editReply(
        "Błąd podczas ładowania rankingu. Spróbuj ponownie później.",
      );
    }
  },
};
