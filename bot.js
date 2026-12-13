const { Collection, Events, EmbedBuilder } = require("discord.js");
const fs = require("fs");
const path = require("path");
const { client } = require("./client");
const { getUser, addUser } = require("./db");
const cron = require("node-cron");

const CHANNEL_ID = "1314250975053353061"; //kanał bot

client.commands = new Collection(); //lokalnie przechowywane komendy bota
client.musicQueues = new Map(); // Przechowywanie kolejek muzycznych dla gildii

const commandsPath = path.join(__dirname, "commands");
const commandFiles = fs
  .readdirSync(commandsPath)
  .filter((file) => file.endsWith(".js"));

for (const file of commandFiles) {
  const filePath = path.join(commandsPath, file);
  const command = require(filePath);

  // --- DODAJ TO SPRAWDZENIE ---
  if (!command || !command.data) {
    console.error(
      `[BŁĄD] Plik "${file}" nie posiada wymaganej struktury (brak 'data'). Pomijam go.`,
    );
    continue; // Przejdź do następnego pliku, nie wywalaj bota
  }
  // ----------------------------

  client.commands.set(command.data.name, command);
}

// Wczytywanie eventów z folderu events
const eventsPath = path.join(__dirname, "events");
if (fs.existsSync(eventsPath)) {
  const eventFiles = fs
    .readdirSync(eventsPath)
    .filter((file) => file.endsWith(".js"));

  for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    const event = require(filePath);
    if (event.once) {
      client.once(event.name, (...args) => event.execute(...args, client));
    } else {
      client.on(event.name, (...args) => event.execute(...args, client));
    }
  }
}

// Obsługa interakcji (slash commands i przyciski)
client.on("interactionCreate", async (interaction) => {
  try {
    if (interaction.isCommand()) {
      // Obsługa slash commands
      const command = client.commands.get(interaction.commandName);
      if (!command) return;
      console.log(
        `${interaction.user.tag} wywołał komendę: ${command.data.name}`,
      );
      if (!(await getUser({ dcid: interaction.member.id }))) {
        let obiect = {
          dcid: interaction.member.id,
          bf1: {
            id: "",
            name: "",
            last_kills: -1,
            last_deaths: -1,
            last_headshots: -1,
            last_points: -1,
            last_rank: -1,
            last_games_played: -1,
            last_wins: -1,
          },
          lol: {
            nametag: "",
            puuid: "",
            lastMatchId: "",
            lastWinMatchId: "",
          },
          tft: {
            puuid: "",
            lastMatchId: -1,
          },
          balance: 0,
        };
        await addUser(obiect);
      }

      await command.execute(interaction);
    } else if (interaction.isButton()) {
      if (interaction.customId.startsWith("history_")) {
        const selectionId = interaction.customId.slice("history_".length);

        // Pobranie historii dla gildii
        const queueData = client.musicQueues.get(interaction.guild.id);
        if (!queueData || !queueData.history.length) {
          return await interaction.reply({
            content: "❌ Historia odtwarzania jest pusta!",
            ephemeral: true,
          });
        }

        // Filtrujemy historię, aby wykluczyć aktualnie odtwarzany utwór
        const song = queueData.historySelections?.get(selectionId);
        if (!song) {
          return await interaction.reply({
            content: "❌ Nie można znaleźć tego utworu w historii!",
            ephemeral: true,
          });
        }

        // Dodanie wybranego utworu do kolejki
        queueData.queue.push(song);

        await interaction.reply({
          content: `🎵 Dodano do kolejki: "${song.title}"`,
          ephemeral: true,
        });

        // Jeśli nie ma odtwarzania, rozpoczynamy odtwarzanie
        if (!queueData.connection) {
          const { playNextInQueue } = require("./commands/play");
          playNextInQueue(interaction.guild.id, client);
        }
      }
    }
  } catch (error) {
    console.error(error);
  }
});

async function sendMessage(text, images = null) {
  //wysyłanie wiadomości na kanał bot
  const channel = await client.channels.fetch(CHANNEL_ID);
  if (channel) {
    if (images) {
      await channel.send({
        content: text,
        files: images,
      });

      const truncatedText = text.length > 30 ? text.slice(0, 30) + "..." : text;

      console.log(`Wiadomość '${truncatedText}' ze zdjęciem wysłana na kanał.`);
    } else {
      await channel.send({
        content: text,
      });

      const truncatedText = text.length > 30 ? text.slice(0, 30) + "..." : text;

      console.log(`Wiadomość '${truncatedText}' wysłana na kanał.`);
    }
  }
}

async function sendBfMessage(
  nick,
  kills,
  deaths,
  headshots,
  points,
  rank,
  avatarurl,
  win,
) {
  const channel = await client.channels.fetch(CHANNEL_ID);
  const embed = new EmbedBuilder()
    .setAuthor({
      name: `${nick} skończył gre w Battlefileld 1!`,
    })
    .setTitle(win ? "Kolejna wygrana! 🏆" : "Porażka! 🤕")
    .addFields(
      {
        name: "Zabójstwa ☠️",
        value: `${kills}`,
        inline: true,
      },
      {
        name: "Śmierci 🪦",
        value: `${deaths}`,
        inline: true,
      },
      {
        name: "Headshoty 🎯",
        value: `${headshots}`,
        inline: true,
      },
      {
        name: "Zdobyte punkty ✨",
        value: `${points}`,
        inline: true,
      },
      {
        name: "Ranga 🎖️",
        value: `${rank}`,
        inline: true,
      },
    )
    .setThumbnail(avatarurl)
    .setColor(win ? "#00ff2a" : "#ff0000")
    .setFooter({
      text: "Masłobot",
      iconURL:
        "https://steamuserimages-a.akamaihd.net/ugc/797613650483669707/3E2ABE987FA5F6EE0EE660ADDC04F138FF6E38E7/?imw=5000&imh=5000&ima=fit&impolicy=Letterbox&imcolor=%23000000&letterbox=false",
    })
    .setTimestamp();

  await channel.send({ embeds: [embed] });
}
async function sendLolMessage(
  nick,
  timestr,
  kills,
  deaths,
  assists,
  kda,
  cs,
  cspm,
  damage,
  taken,
  werdykt,
  zarobione,
  champion,
  win,
) {
  const channel = await client.channels.fetch(CHANNEL_ID);
  const embed = new EmbedBuilder()
    .setAuthor({
      name: `${nick} skończył gre w League of Legends!`,
    })
    .setTitle(win ? "Kolejna wygrana! 🎉" : "Porażka! 🤕")
    .setDescription(`Czas gry: ${timestr}\nChampion: ${champion}`)
    .addFields(
      {
        name: "---------------------------",
        value: " ",
        inline: false,
      },
      {
        name: "☠️/🪦/🤝",
        value: `${kills} / ${deaths} / ${assists}`,
        inline: true,
      },
      {
        name: "KDA",
        value: `${kda}`,
        inline: true,
      },
      {
        name: "---------------------------",
        value: " ",
        inline: false,
      },
      {
        name: "CS'y",
        value: `${cs}`,
        inline: true,
      },
      {
        name: "CS'y na minute",
        value: `${cspm}`,
        inline: true,
      },
      {
        name: "Zadany / przyjęty damage",
        value: `${damage} / ${taken}`,
        inline: false,
      },
      {
        name: "-----------------------------------------------------",
        value: `Werdykt Masłobota: ${werdykt}\n\nZarobione Brzostki: ${zarobione}`,
        inline: false,
      },
    )
    .setThumbnail(
      `https://ddragon.leagueoflegends.com/cdn/14.23.1/img/champion/${champion}.png`,
    )
    .setColor(win ? "#00ff33" : "#ff0000")
    .setFooter({
      text: "Masłobot",
      iconURL:
        "https://i.pinimg.com/736x/d1/b1/1d/d1b11d5e4dbae547ac0d651476cec488.jpg",
    })
    .setTimestamp();

  await channel.send({ embeds: [embed] });
}

async function sendAdvertisement() {
  const channel = await client.channels.fetch(CHANNEL_ID);

  const embed = new EmbedBuilder()
    .setAuthor({
      name: "Kasyno MasłoBot zaprasza! 💲🤑 🎰 🤑💲",
    })
    .setTitle("Zapraszamy do korzystania z (chyba) legalnego hazardu!")
    .addFields(
      {
        name: "▶️ **/ruletka** - Czy dzisiaj Ci się poszczęści?",
        value: " ",
        inline: false,
      },
      {
        name: "▶️ **/blackjack** - Kategorycznie zabraniamy liczenia kart!",
        value: " ",
        inline: false,
      },
    )
    .setThumbnail("https://i.imgur.com/OFPzFpX.png")
    .setColor("#ff4314")
    .setFooter({
      text: "MasłoKasyno",
      iconURL: "https://i.imgur.com/dr0esRj.png",
    })
    .setTimestamp();

  await channel.send({ embeds: [embed] });
}

// Obsługa eventu ready
client.once("ready", () => {
  console.log(`Zalogowano jako ${client.user.tag}`);

  cron.schedule("0 * * * *", () => {
    // sendAdvertisement();
    console.log(
      "Wyjebałem sendAdvertisement bo bot nie ma uprawnień do czegoś",
    );
  });
});

client.on("error", console.error);
client.on("warn", console.warn);

module.exports = {
  client,
  sendMessage,
  sendBfMessage,
  sendLolMessage,
  sendAdvertisement,
};
