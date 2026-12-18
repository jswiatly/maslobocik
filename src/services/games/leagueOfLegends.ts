import { gameCheckerRegistry, type GameChecker } from "./game-checker-registry";
import { manageBalance, getAllUsers, updateUser } from "@/services/users";
import { env } from "@/config/env";
import { formatTime } from "@/utils/timeUtils";
import type { UserEntity } from "../users/types";
import axios from "axios";
import { sendMessage } from "@/bot";
import { EmbedBuilder } from "discord.js";
const { LOL_API } = env;

async function lolCheckMatches() {
  let allPlayers: UserEntity[] = [];
  await getAllUsers({
    "lol.nametag": { $exists: true, $ne: "" },
  }).then((users) => {
    allPlayers = users;
  });

  console.log(
    `Rozpoczynam sprawdzanie meczy w lolu dla ${allPlayers.length} graczy`,
  );

  const playersPromises = allPlayers.map(async (user) => {
    let isNewAdded = false;
    if (!user.lol.puuid) {
      if (!user.lol.nametag) {
        return null;
      }
      let names = user.lol.nametag.split("#");
      try {
        const summonerResponse = await axios.get(
          `https://europe.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${names[0]}/${names[1]}`,
          {
            headers: {
              "X-Riot-Token": LOL_API,
            },
          },
        );
        user.lol.puuid = summonerResponse.data.puuid;
        isNewAdded = true;
        await updateUser({ dcid: user.dcid, "lol.puuid": user.lol.puuid });
      } catch (error) {
        console.error(
          `Błąd przy pobieraniu PUUID dla dcid ${user.dcid} : ${error}`,
        );
        return null;
      }
    }
    // Na pewno tutaj mamy PUUID

    let lastMatchFromApi;
    try {
      const matchHistoryResponse = await axios.get(
        `https://europe.api.riotgames.com/lol/match/v5/matches/by-puuid/${user.lol.puuid}/ids`,
        {
          params: {
            start: 0,
            count: 1,
          },
          headers: {
            "X-Riot-Token": LOL_API,
          },
        },
      );
      lastMatchFromApi = matchHistoryResponse.data[0];
    } catch (error) {
      console.error(
        `Błąd przy pobieraniu LastMatchId dla dcid ${user.dcid} : ${error}`,
      );
      return null;
    }
    // Na pewno tutaj mamy lastMatchFromApi

    if (user.lol.lastMatchId != lastMatchFromApi) {
      // Tylko jak nowy mecz był grany
      try {
        const matchDetailsResponse = await axios.get(
          `https://europe.api.riotgames.com/lol/match/v5/matches/${lastMatchFromApi}`,
          {
            headers: {
              "X-Riot-Token": LOL_API,
            },
          },
        );
        const matchDetailsData = matchDetailsResponse.data;

        // tutaj na pewno mamy najnowsze id meczyku
        user.lol.lastMatchId = lastMatchFromApi; // Ustawianie nowego lastmatchid
        await updateUser({
          dcid: user.dcid,
          "lol.lastMatchId": lastMatchFromApi,
        });
        // sprawdzanie czy gra była wygrana

        if (isNewAdded) {
          return;
        }

        let match = matchDetailsData;

        if (match.info.endOfGameResult != "GameComplete") {
          return null;
        }
        if (match.info.gameMode != "CLASSIC") {
          return null;
        }
        if (match.info.gameType != "MATCHED_GAME") {
          return null;
        }

        let participants = match.info.participants;

        let player = participants.find(
          (pl: { puuid: unknown }) => pl.puuid === user.lol.puuid,
        );

        if (player.timePlayed < 360) {
          return null;
        }

        let nick = decodeURIComponent(user.lol.nametag);
        let timestr = formatTime(player.timePlayed);
        let kills = player.kills;
        let deaths = player.deaths;
        let assists = player.assists;
        let kda: string | number;
        if (deaths == 0) {
          kda = "Perfect 👌";
        } else {
          kda = (kills + assists) / deaths;
        }

        let cs =
          player.totalMinionsKilled +
          player.totalAllyJungleMinionsKilled +
          player.totalEnemyJungleMinionsKilled;
        let cspm = cs / (player.timePlayed / 60);
        let damage = player.totalDamageDealtToChampions;
        let taken = player.totalDamageTaken;

        let werdykt = "???";
        let win = player.win;
        let zarobione = win ? 100 : 0;
        let champion = player.championName;

        sendLolMessage(
          nick,
          timestr,
          kills,
          deaths,
          assists,
          kda,
          cs,
          parseFloat(cspm.toFixed(2)),
          damage,
          taken,
          werdykt,
          zarobione,
          champion,
          win,
        );
        console.log(
          `Lol - Gracz o nametag ${user.lol.nametag} rozegrał grę: `,
          nick,
          timestr,
          kills,
          deaths,
          assists,
          kda,
          cs,
          cspm,
          damage,
          taken,
          werdykt,
          zarobione,
          champion,
          win,
        );
        if (win) {
          await manageBalance(user.dcid, 100);
        }
      } catch (error) {
        console.error(
          `Błąd przy pobieraniu matchDetails dla dcid ${user.dcid} : ${error}`,
        );
        return null;
      }
    }
  });
  // Czekaj na zakończenie wszystkich Promisów
  await Promise.all(playersPromises);
}

async function runLolCheckMatches() {
  try {
    await lolCheckMatches();
  } catch (error) {
    console.error("Błąd w runLolCheckMatches:", error);
  }
}

async function sendLolMessage(
  nick: string,
  timestr: string,
  kills: number,
  deaths: number,
  assists: number,
  kda: string | number,
  cs: number,
  cspm: number,
  damage: number,
  taken: number,
  werdykt: string,
  zarobione: number,
  champion: string,
  win: string,
) {
  const embed = new EmbedBuilder()
    .setAuthor({
      name: `${nick} skończył gre w League of Legends!`,
    })
    .setTitle(win ? "Kolejna wygrana! 🎉" : "Porażka! 🤕")
    .setDescription(`Czas gry: ${timestr}\nChampion: ${champion}`)
    .addFields(
      {
        name: "---------------------------",
        value: " ",
        inline: false,
      },
      {
        name: "☠️/🪦/🤝",
        value: `${kills} / ${deaths} / ${assists}`,
        inline: true,
      },
      {
        name: "KDA",
        value: `${kda}`,
        inline: true,
      },
      {
        name: "---------------------------",
        value: " ",
        inline: false,
      },
      {
        name: "CS'y",
        value: `${cs}`,
        inline: true,
      },
      {
        name: "CS'y na minute",
        value: `${cspm}`,
        inline: true,
      },
      {
        name: "Zadany / przyjęty damage",
        value: `${damage} / ${taken}`,
        inline: false,
      },
      {
        name: "-----------------------------------------------------",
        value: `Werdykt Masłobota: ${werdykt}\n\nZarobione Brzostki: ${zarobione}`,
        inline: false,
      },
    )
    .setThumbnail(
      `https://ddragon.leagueoflegends.com/cdn/14.23.1/img/champion/${champion}.png`,
    )
    .setColor(win ? "#00ff33" : "#ff0000")
    .setFooter({
      text: "Masłobot",
      iconURL:
        "https://i.pinimg.com/736x/d1/b1/1d/d1b11d5e4dbae547ac0d651476cec488.jpg",
    })
    .setTimestamp();

  sendMessage(undefined, [embed], undefined);
}

class LOLMatchChecker implements GameChecker {
  name: string;

  constructor() {
    this.name = "BF1";
  }

  checkGames() {
    return runLolCheckMatches();
  }
}

const lolChecker = new LOLMatchChecker();

gameCheckerRegistry.register(lolChecker);
