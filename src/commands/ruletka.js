const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const walletManager = require("#users");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ruletka")
    .setDescription("Zagraj w klasyczną ruletkę!")
    .addStringOption((option) =>
      option
        .setName("typ")
        .setDescription("Typ zakładu (kolor/liczba).")
        .setRequired(true)
        .addChoices(
          { name: "Czerwony", value: "czerwony" },
          { name: "Czarny", value: "czarny" },
          { name: "Liczba", value: "liczba" },
        ),
    )
    .addIntegerOption((option) =>
      option
        .setName("stawka")
        .setDescription("Ile waluty chcesz postawić?")
        .setRequired(true),
    )
    .addIntegerOption((option) =>
      option
        .setName("liczba")
        .setDescription("Liczba (0-36), jeśli obstawiasz liczby.")
        .setRequired(false),
    ),
  async execute(interaction) {
    await interaction.deferReply();

    const userID = interaction.user.id;
    const betType = interaction.options.getString("typ"); // Typ zakładu
    const betAmount = interaction.options.getInteger("stawka"); // Stawka
    const betNumber = interaction.options.getInteger("liczba"); // Obstawiona liczba (jeśli dotyczy)

    // Sprawdzenie salda
    const currentBalance = await walletManager.getBalance(userID);
    if (betAmount <= 0) {
      await interaction.editReply({
        content: "Minimalna stawka to 1!",
      });
      return;
    }
    if (betAmount > currentBalance) {
      await interaction.editReply({
        content: `Nie masz wystarczającej ilości waluty! Masz ${currentBalance}.`,
      });
      return;
    }

    if (betType == "liczba") {
      if (
        betNumber == undefined ||
        betNumber < 0 ||
        betNumber > 36 ||
        betNumber == null
      ) {
        await interaction.editReply({
          content: "Liczba musi być z zakresu od 0 do 36.",
        });
        return;
      }
    }

    // Odejmowanie stawki
    await walletManager.manageBalance(userID, -betAmount);

    // Losowanie wyniku ruletki
    const rollNumber = Math.floor(Math.random() * 37); // Liczby od 0 do 36

    // Funkcja ustalająca kolor na podstawie reguł
    const getColor = (number) => {
      if (number === 0) return "zielony";
      return number % 2 === 0 ? "czarny" : "czerwony";
    };

    const rollColor = getColor(rollNumber);

    // Obliczanie wyniku
    let winnings = 0;
    if (betType === "liczba") {
      if (betNumber === rollNumber) {
        winnings = betAmount * 36; // Wygrana 35:1 + zwrot stawki
      }
    } else if (betType === rollColor) {
      winnings = betAmount * 2; // Wygrana 1:1 + zwrot stawki
    }

    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    let embed = new EmbedBuilder()
      .setAuthor({
        name: `${interaction.user.username} - RULETKA`,
      })
      .setTitle("LOSOWANIE...")
      .setDescription(
        `Obstawiłeś: **${betType}** ${
          betType === "liczba" ? ":" + betNumber : ""
        }`,
      )
      .setThumbnail("https://i.imgur.com/5d3qnca.gif")
      .setColor("#80db8a");

    await interaction.editReply({
      embeds: [embed],
    });

    await delay(3200);

    // Dodawanie wygranej do salda
    if (winnings > 0) {
      await walletManager.manageBalance(userID, winnings);
    }

    embed = new EmbedBuilder()
      .setAuthor({
        name: `${interaction.user.username} - RULETKA`,
      })
      .setTitle(winnings > 0 ? "WYGRANA!" : "PRZEGRAŁEŚ!")
      .setDescription(
        `Obstawiłeś: ** ${betType} ** ${
          betType === "liczba" ? ":" + betNumber : ""
        } \n` +
          `Wylosowano: ** ${rollNumber} (${rollColor}) **` +
          `\n` +
          `** ${winnings > 0 ? "Wygrana: " + winnings : ""} **` +
          `\n` +
          `Twoje nowe sadło: ** ${await walletManager.getBalance(userID)} **.`,
      )
      .setColor(winnings > 0 ? "#80db8a" : "#E91D1D")
      .setThumbnail(
        winnings > 0
          ? "https://i.imgur.com/0qoeLHf.png"
          : "https://i.imgur.com/wpLTlXE.png",
      );
    await interaction.editReply({
      embeds: [embed],
    });
  },
};
