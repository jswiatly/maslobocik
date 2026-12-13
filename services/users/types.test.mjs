import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const { createUser, userSchema } = require("./types");

describe("user schema", () => {
  it("creates a user document with wallet and game defaults", () => {
    expect(createUser("discord-id")).toEqual({
      dcid: "discord-id",
      bf1: {
        id: "",
        name: "",
        last_kills: -1,
        last_deaths: -1,
        last_headshots: -1,
        last_points: -1,
        last_rank: -1,
        last_games_played: -1,
        last_wins: -1,
      },
      lol: {
        nametag: "",
        puuid: "",
        lastMatchId: "",
        lastWinMatchId: "",
      },
      tft: {
        puuid: "",
        lastMatchId: -1,
      },
      balance: 0,
    });
  });

  it("rejects invalid wallet balances", () => {
    expect(() =>
      userSchema.parse({ dcid: "discord-id", balance: -1 }),
    ).toThrow();
  });
});
