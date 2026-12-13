const {
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} = require("discord.js");
const walletManager = require("#users");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("blackjack")
    .setDescription("Zagraj w blackjacka!")
    .addIntegerOption((option) =>
      option
        .setName("stawka")
        .setDescription("Ile waluty chcesz postawić?")
        .setRequired(true),
    ),
  async execute(interaction) {
    await interaction.deferReply();

    const userID = interaction.user.id;
    const betAmount = interaction.options.getInteger("stawka");

    // Sprawdzenie salda (bez zmian)
    const currentBalance = await walletManager.getBalance(userID);
    if (betAmount <= 0) {
      await interaction.editReply({ content: "Minimalna stawka to 1!" });
      return;
    }
    if (betAmount > currentBalance) {
      await interaction.editReply({
        content: `Nie masz wystarczającej ilości waluty! Masz ${currentBalance}.`,
      });
      return;
    }

    await walletManager.manageBalance(userID, -betAmount);

    // Funkcje pomocnicze (bez zmian)
    const karty = [
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "10",
      "J",
      "Q",
      "K",
      "A",
    ];
    const kolory = ["♠️", "♥️", "♦️", "♣️"];

    const losujKarte = () => {
      const karta = karty[Math.floor(Math.random() * karty.length)];
      const kolor = kolory[Math.floor(Math.random() * kolory.length)];
      return { karta, kolor };
    };

    const obliczWartosc = (reka) => {
      let wartosc = 0;
      let asy = 0;

      reka.forEach(({ karta }) => {
        if (karta === "A") {
          asy++;
        } else if (["K", "Q", "J"].includes(karta)) {
          wartosc += 10;
        } else {
          wartosc += parseInt(karta);
        }
      });

      for (let i = 0; i < asy; i++) {
        if (wartosc + 11 <= 21) {
          wartosc += 11;
        } else {
          wartosc += 1;
        }
      }

      return wartosc;
    };

    // Początkowe rozdanie
    const rekaGracza = [losujKarte(), losujKarte()];
    const rekaKrupiera = [losujKarte()]; // Krupier pokazuje tylko jedną kartę
    const ukrytaKartaKrupiera = losujKarte();

    const wartoscGracza = obliczWartosc(rekaGracza);

    // Przyciski
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("hit")
        .setLabel("Dobierz")
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId("stand")
        .setLabel("Pas")
        .setStyle(ButtonStyle.Danger),
    );

    let embed = new EmbedBuilder()
      .setAuthor({
        name: `${interaction.user.username} - BLACKJACK`,
      })
      .setTitle("Rozgrywka trwa...")
      .setDescription(" ")
      .addFields({
        name: `** Twoje karty: **`,
        value: ` `,
        inline: false,
      })
      .addFields({
        name: `${rekaGracza
          .map((k) => k.karta + k.kolor)
          .join(", ")} - (${wartoscGracza}) `,
        value: ` `,
        inline: false,
      })
      .addFields({
        name: `** Karta krupiera: **`,
        value: ` `,
        inline: false,
      })
      .addFields({
        name: `${rekaKrupiera[0].karta}${rekaKrupiera[0].kolor} [?]`,
        value: ` `,
        inline: false,
      })
      .setColor("#FAE41D")
      .setThumbnail("https://i.imgur.com/yWuKwsx.png")
      .addFields({
        name: `** Stawka: ${betAmount} **`,
        value: " ",
        inline: true,
      });

    const gameMessage = await interaction.editReply({
      embeds: [embed],
      components: [row],
    });

    // Kolektor przycisków
    const filter = (i) => i.user.id === interaction.user.id;
    const collector = gameMessage.createMessageComponentCollector({
      filter,
      time: 60000,
    });

    collector.on("collect", async (i) => {
      await i.deferUpdate();

      if (i.customId === "hit") {
        const nowaKarta = losujKarte();
        rekaGracza.push(nowaKarta);
        const nowaWartoscGracza = obliczWartosc(rekaGracza);

        if (nowaWartoscGracza > 21) {
          collector.stop("bust");
        } else {
          embed = new EmbedBuilder()
            .setAuthor({
              name: `${interaction.user.username} - BLACKJACK`,
            })
            .setTitle("Rozgrywka trwa...")
            .setDescription(" ")
            .addFields({
              name: `** Twoje karty: (${nowaWartoscGracza}) **`,
              value: ` `,
              inline: false,
            })
            .addFields({
              name: `${rekaGracza.map((k) => k.karta + k.kolor).join(", ")}`,
              value: ` `,
              inline: false,
            })
            .addFields({
              name: `** Karta krupiera: **`,
              value: ` `,
              inline: false,
            })
            .addFields({
              name: `${rekaKrupiera[0].karta}${rekaKrupiera[0].kolor} [?]`,
              value: ` `,
              inline: false,
            })
            .setColor("#FAE41D")
            .setThumbnail("https://i.imgur.com/yWuKwsx.png")
            .addFields({
              name: `** Stawka: ${betAmount} **`,
              value: " ",
              inline: false,
            });

          await i.editReply({
            embeds: [embed],
            components: [row],
          });
        }
      } else if (i.customId === "stand") {
        collector.stop("stand");
      }
    });

    collector.on("end", async (collected, reason) => {
      rekaKrupiera.push(ukrytaKartaKrupiera);
      let koncowawartoscKrupiera = obliczWartosc(rekaKrupiera);

      // Logika krupiera
      while (koncowawartoscKrupiera < 17) {
        const nowaKarta = losujKarte();
        rekaKrupiera.push(nowaKarta);
        koncowawartoscKrupiera = obliczWartosc(rekaKrupiera);
      }

      const finalnaWartoscGracza = obliczWartosc(rekaGracza);
      let wygrana = 0;
      let wiadomosc = "";

      if (reason === "bust" || finalnaWartoscGracza > 21) {
        wiadomosc = "😭 **Przegrywasz** - przekroczyłeś 21!";
      } else if (koncowawartoscKrupiera > 21) {
        wygrana = betAmount * 2;
        wiadomosc = "🃏 **Wygrywasz** - krupier przekroczył 21!";
      } else if (finalnaWartoscGracza > koncowawartoscKrupiera) {
        wygrana = betAmount * 2;
        wiadomosc = "🃏 **Wygrywasz** - masz więcej punktów!";
      } else if (finalnaWartoscGracza < koncowawartoscKrupiera) {
        wiadomosc = "😭 **Przegrywasz** - krupier ma więcej punktów!";
      } else {
        wygrana = betAmount;
        wiadomosc = "🟰 **Remis** - zwrot stawki!";
      }

      if (wygrana > 0) {
        await walletManager.manageBalance(userID, wygrana);
      }

      embed = new EmbedBuilder()
        .setAuthor({
          name: `${interaction.user.username} - BLACKJACK`,
        })
        .setTitle(`${wiadomosc}`)
        .setDescription(" ")
        .addFields({
          name: `** Twoje karty: (${finalnaWartoscGracza}) **`,
          value: ` `,
          inline: false,
        })
        .addFields({
          name: `${rekaGracza.map((k) => k.karta + k.kolor).join(", ")}`,
          value: ` `,
          inline: false,
        })
        .addFields({
          name: `** Karty krupiera: (${koncowawartoscKrupiera})**`,
          value: ` `,
          inline: false,
        })
        .addFields({
          name: `${rekaKrupiera.map((k) => k.karta + k.kolor).join(" ")}`,
          value: ` `,
          inline: false,
        })
        .addFields({
          name: `** Stawka: ${betAmount} **`,
          value: " ",
          inline: false,
        })
        .addFields({
          name: `Twoje nowe saldo: ** ${await walletManager.getBalance(
            userID,
          )} **`,
          value: " ",
          inline: false,
        })
        .setColor(wygrana > 0 ? "#09FD19" : "#FD0909")
        .setThumbnail("https://i.imgur.com/yWuKwsx.png");

      await interaction.editReply({
        embeds: [embed],
        components: [],
      });
    });
  },
};
