let isChecking = false;
const { runLolCheckMatches } = require("#games/leagueOfLegends");
const { runBf1CheckMatches } = require("#games/battlefield1");

export interface GameChecker {
  name: string
  checkGames: () => Promise<void>;
}

interface GameCheckerRegistry {
  register(checker: GameChecker): void;
  get(name: string): GameChecker | undefined;
  has(name: string): boolean;
  list(): GameChecker[];
}

class GameCheckerImpl implements GameCheckerRegistry {
  private checkers = new Map<string, GameChecker>();

  register(checker: GameChecker) {
    this.checkers.set(checker.name, checker);
  }

  get(name: string) {
    return this.checkers.get(name);
  }

  has(name: string) {
    return this.checkers.has(name);
  }

  list() {
    return Array.from(this.checkers.values());
  }
}

export const gameCheckerRegistry = new GameCheckerImpl();

export async function checkGames() {
  if (isChecking) {
    console.log("Pomijam sprawdzanie gier: poprzedni przebieg nadal trwa.");
    return;
  }
  isChecking = true;
  console.log(`Rozpoczynam sprawdzanie.`);
  try {
    await Promise.all(gameCheckerRegistry.list());
  } finally {
    console.log("Sprawdzanie gier zakończone.");
    isChecking = false;
  }
}
