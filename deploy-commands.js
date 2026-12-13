const axios = require("axios");
const fs = require("fs");
const path = require("path");
const env = require("#config/env");

const { TOKEN, APP_ID, GUILD_ID } = env;

if (!TOKEN || !APP_ID || !GUILD_ID) {
  throw new Error("Brakuje TOKEN, APP_ID lub GUILD_ID w pliku .env.");
}
console.log(
  `Rejestruję komendy dla aplikacji ${APP_ID} na serwerze ${GUILD_ID}.`,
);

console.log("Rozpoczynanie uruchamiania deploy-commands.js...");

const commands = [];
const commandsPath = path.join(__dirname, "commands");
const commandFiles = fs
  .readdirSync(commandsPath)
  .filter((file) => file.endsWith(".js"));

for (const file of commandFiles) {
  const filePath = path.join(commandsPath, file);
  let command;

  try {
    command = require(filePath);
  } catch (err) {
    console.error(`Błąd przy wczytywaniu pliku ${file}:`, err.message);
    continue;
  }

  if (!command.data || typeof command.data.toJSON !== "function") {
    console.error(
      `Błąd w pliku ${file}: 'data' nie jest poprawnym SlashCommandBuilder.`,
    );
    continue;
  }

  commands.push(command.data.toJSON());
}

(async () => {
  try {
    await axios.put(
      `https://discord.com/api/v10/applications/${APP_ID}/guilds/${GUILD_ID}/commands`,
      commands,
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bot ${TOKEN}`,
        },
      },
    );

    console.log("Komendy zostały zarejestrowane pomyślnie.");
    console.log(
      "Rejestrowane komendy:",
      commands.map((cmd) => cmd.name).join(", "),
    );
  } catch (error) {
    if (error.response) {
      console.error(
        "Błąd podczas rejestracji komend:",
        error.response.status,
        error.response.data,
      );
    } else {
      console.error("Błąd podczas wysyłania żądania:", error.message);
    }
  }
})();
