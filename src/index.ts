import { checkGames } from "@/services/games/game-checker-registry";
import client from "@/client";
import { generateDependencyReport } from "@discordjs/voice";
import { env } from "@/config/env";
import { commandRegistry } from "./commands/command-registry";
import { ensureUser } from "./services/users";

console.log(generateDependencyReport());

let musicQueues = new Map(); // Przechowywanie kolejek muzycznych dla gildii

client.once("ready", () => {
  console.log(`Zalogowano jako ${client.user?.tag}`);
  setInterval(() => checkGames(), env.GAMES_CHECK_INTERVAL);
});

client.login(env.TOKEN).catch((error) => {
  console.error("Nie udało się zalogować bota:", error);
  process.exitCode = 1;
});

client.on("error", console.error);

client.on("warn", console.warn);

// Obsługa interakcji (slash commands i przyciski)
client.on("interactionCreate", async (interaction) => {
  try {
    if (interaction.isCommand()) {
      // Obsługa slash commands
      const command = commandRegistry.get(interaction.commandName);
      if (!command) return;
      console.log(
        `${interaction.user.tag} wywołał komendę: ${command.data.name}`,
      );
      await ensureUser(interaction.user.id);

      await command.execute(interaction);
    } else if (interaction.isButton()) {
      if (interaction.customId.startsWith("history_")) {
        const selectionId = interaction.customId.slice("history_".length);

        // Pobranie historii dla gildii
        const queueData = musicQueues.get(interaction.guild?.id);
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
          const { playNextInQueue } = require("#commands/play");
          playNextInQueue(interaction.guild?.id, client);
        }
      }
    }
  } catch (error) {
    console.error(error);
  }
});
