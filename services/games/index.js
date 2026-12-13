let isChecking = false;
const { runLolCheckMatches } = require("#games/leagueOfLegends");
const { runBf1CheckMatches } = require("#games/battlefield1");

async function checkGames() {
  if (isChecking) {
    console.log("Pomijam sprawdzanie gier: poprzedni przebieg nadal trwa.");
    return;
  }
  isChecking = true;
  console.log(`Rozpoczynam sprawdzanie.`);
  try {
    await Promise.all([runLolCheckMatches(), runBf1CheckMatches()]);
  } finally {
    console.log("Sprawdzanie gier zakończone.");
    isChecking = false;
  }
}

module.exports = {
  checkGames,
};
