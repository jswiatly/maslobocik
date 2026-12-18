import { z } from "zod";

const bf1Schema = z
  .object({
    id: z.string().default(""),
    name: z.string().default(""),
    last_kills: z.number().int().default(-1),
    last_deaths: z.number().int().default(-1),
    last_headshots: z.number().int().default(-1),
    last_points: z.number().int().default(-1),
    last_rank: z.number().int().default(-1),
    last_games_played: z.number().int().default(-1),
    last_wins: z.number().int().default(-1),
  })
  .prefault({});

const leagueOfLegendsSchema = z
  .object({
    nametag: z.string().default(""),
    puuid: z.string().default(""),
    lastMatchId: z.string().default(""),
    lastWinMatchId: z.string().default(""),
  })
  .prefault({});

const tftSchema = z
  .object({
    puuid: z.string().default(""),
    lastMatchId: z.number().int().default(-1),
  })
  .prefault({});

const userSchema = z.object({
  dcid: z.string().min(1),
  bf1: bf1Schema,
  lol: leagueOfLegendsSchema,
  tft: tftSchema,
  balance: z.number().nonnegative().default(0),
  lastBonus: z.date().optional(),
});

export type UserEntity = z.infer<typeof userSchema>

function createUser(dcid: string) {
  return userSchema.parse({ dcid });
}

export { userSchema, createUser };
