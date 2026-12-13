const { checkGames } = require("./games");
const { client } = require("./client");

require("dotenv").config();
const { generateDependencyReport } = require("@discordjs/voice");
console.log(generateDependencyReport());
//const args = process.argv.slice(2);

const checkGamesInterval = 60000;

client.once("ready", () => {
  void checkGames();
  setInterval(() => void checkGames(), checkGamesInterval);
});

client.login(process.env.TOKEN).catch((error) => {
  console.error("Nie udało się zalogować bota:", error);
  process.exitCode = 1;
});
