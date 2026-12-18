const { client } = require("./src/client");

async function getDiscordUser(id) {
  return await client.users.fetch(id);
}

module.exports = {
  getDiscordUser,
};
