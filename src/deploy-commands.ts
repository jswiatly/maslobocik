import { env } from "@/config/env";
import axios from "axios";
import { commandRegistry } from "./commands/command-registry";

const { TOKEN, APP_ID, GUILD_ID } = env;

console.log(
  `Rejestruję komendy dla aplikacji ${APP_ID} na serwerze ${GUILD_ID}.`,
);

console.log("Rozpoczynanie uruchamiania deploy-commands.js...");

const commands = commandRegistry.list();

const run = async () => {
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
      commands.map((cmd) => cmd.data.name).join(", "),
    );
  } catch (error) {
    console.error("Błąd podczas rejestracji komend:", error);
  }
};
run();
