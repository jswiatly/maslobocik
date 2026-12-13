const { checkGames } = require("#games/index");
const { client } = require("#client");
const { generateDependencyReport } = require("@discordjs/voice");
const env = require("#config/env");

console.log(generateDependencyReport());

const checkGamesInterval = env.GAMES_CHECK_INTERVAL;

client.once("ready", () => {
  void checkGames();
  setInterval(() => void checkGames(), checkGamesInterval);
});

client.login(env.TOKEN).catch((error) => {
  console.error("Nie udało się zalogować bota:", error);
  process.exitCode = 1;
});
