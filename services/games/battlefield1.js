const axios = require("axios");
const { sendBfMessage } = require("#bot");
const { getAllUsers, updateUser, manageBalance } = require("#users");

async function bf1CheckMatches() {
  let allPlayers;
  await getAllUsers({ "bf1.name": { $exists: true, $ne: null, $ne: "" } }).then(
    (users) => {
      allPlayers = users;
    },
  );

  console.log(
    `Rozpoczynam sprawdzanie meczy w BF1 dla ${allPlayers.length} graczy`,
  );

  const playersPromises = allPlayers.map(async (user) => {
    if (user.bf1.name) {
      try {
        const response = await axios.get(
          `https://api.gametools.network/bf1/stats?name=${user.bf1.name}`,
        );
        const newGamesPlayed = response.data.roundsPlayed;
        const newWins = response.data.wins;
        const newKills = response.data.kills;
        const newDeaths = response.data.deaths;
        const newPoints =
          response.data.awardScore +
          response.data.bonusScore +
          response.data.squadScore;
        const newRank = response.data.rank;
        const newHeadshots = response.data.headShots;

        if (newGamesPlayed != user.bf1.last_games_played) {
          if (user.bf1.last_kills != -1) {
            await sendBfMessage(
              user.bf1.name,
              newKills - user.bf1.last_kills,
              newDeaths - user.bf1.last_deaths,
              newHeadshots - user.bf1.last_headshots,
              newPoints - user.bf1.last_points,
              newRank,
              response.data.avatar,
              true,
            );
            let reward = (newKills - user.bf1.last_kills) * 2;

            await manageBalance(user.dcid, reward);
            console.log(
              `Gracz BF1 ${user.bf1.name} zdobył ${
                reward / 2
              } fragów! Przyznawanie Brzostków...`,
            );
          }
          user.bf1.last_games_played = newGamesPlayed;
          user.bf1.last_wins = newWins;
          user.bf1.last_kills = newKills;
          user.bf1.last_deaths = newDeaths;
          user.bf1.last_points = newPoints;
          user.bf1.last_rank = newRank;
          user.bf1.last_headshots = newHeadshots;

          await updateUser({
            dcid: user.dcid,
            "bf1.last_games_played": newGamesPlayed,
            "bf1.last_wins": newWins,
            "bf1.last_kills": newKills,
            "bf1.last_deaths": newDeaths,
            "bf1.last_points": newPoints,
            "bf1.last_rank": newRank,
            "bf1.last_headshots": newHeadshots,
          });
        }
      } catch (error) {
        console.log("" + user.dcid);
        throw error;
      }
    }
  });
  // Czekaj na zakończenie wszystkich Promisów
  await Promise.all(playersPromises);
}

async function runBf1CheckMatches() {
  try {
    await bf1CheckMatches();
  } catch (error) {
    console.error("Błąd w checkGames BF1:", error);
  }
}

module.exports = {
  runBf1CheckMatches,
};
