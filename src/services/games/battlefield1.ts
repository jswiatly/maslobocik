import axios from "axios";
import { gameCheckerRegistry, type GameChecker } from "./game-checker-registry";
import { sendMessage } from "@/bot";
import { EmbedBuilder } from "discord.js";
import { getAllUsers, updateUser, manageBalance } from "@/services/users";
import type { UserEntity } from "../users/types";

async function bf1CheckMatches() {
  let allPlayers: UserEntity[] = []
  await getAllUsers({ "bf1.name": { $exists: true, $ne: "" } }).then(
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

async function sendBfMessage(
  nick: string,
  kills: number,
  deaths: number,
  headshots: number,
  points: number,
  rank: string,
  avatarurl: string,
  win: boolean,
) {
  const embed = new EmbedBuilder()
    .setAuthor({
      name: `${nick} skończył gre w Battlefileld 1!`,
    })
    .setTitle(win ? "Kolejna wygrana! 🏆" : "Porażka! 🤕")
    .addFields(
      {
        name: "Zabójstwa ☠️",
        value: `${kills}`,
        inline: true,
      },
      {
        name: "Śmierci 🪦",
        value: `${deaths}`,
        inline: true,
      },
      {
        name: "Headshoty 🎯",
        value: `${headshots}`,
        inline: true,
      },
      {
        name: "Zdobyte punkty ✨",
        value: `${points}`,
        inline: true,
      },
      {
        name: "Ranga 🎖️",
        value: `${rank}`,
        inline: true,
      },
    )
    .setThumbnail(avatarurl)
    .setColor(win ? "#00ff2a" : "#ff0000")
    .setFooter({
      text: "Masłobot",
      iconURL:
        "https://steamuserimages-a.akamaihd.net/ugc/797613650483669707/3E2ABE987FA5F6EE0EE660ADDC04F138FF6E38E7/?imw=5000&imh=5000&ima=fit&impolicy=Letterbox&imcolor=%23000000&letterbox=false",
    })
    .setTimestamp();
  sendMessage(undefined, [embed], undefined); // TODO: pass an object...
}

class BF1MatchChecker implements GameChecker {
  name: string;

  constructor() {
    this.name = "BF1";
  }

  checkGames() {
    return runBf1CheckMatches();
  }
}

const bf1Checker = new BF1MatchChecker();

gameCheckerRegistry.register(bf1Checker);
