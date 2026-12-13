const { Client, GatewayIntentBits } = require("discord.js");

const client = new Client({
  //inicjalizacja klienta discordjs
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

module.exports = { client };
