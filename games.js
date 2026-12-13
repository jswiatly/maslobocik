const axios = require("axios");
const path = require("path");

const { sendBfMessage, sendLolMessage } = require("./bot");
const { manageBalance } = require("./walletmanager");
const { getAllUsers, updateUser } = require("./db");

require("dotenv").config();
const { LOL_API } = process.env;
let isChecking = false;

//#region BF 1
async function bf1CheckMatches() {
	let allPlayers;
	await getAllUsers({ "bf1.name": { $exists: true, $ne: null, $ne: "" } }).then(
		(users) => {
			allPlayers = users;
		}
	);

	console.log(
		`Rozpoczynam sprawdzanie meczy w BF1 dla ${allPlayers.length} graczy`
	);

	const playersPromises = allPlayers.map(async (user) => {
		if (user.bf1.name) {
			try {
				const response = await axios.get(
					`https://api.gametools.network/bf1/stats?name=${user.bf1.name}`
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
							} fragów! Przyznawanie Brzostków...`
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
//#endregion

//#region FUNKCJE POMOCNICZE

function formatTime(seconds) {
	if (typeof seconds !== "number" || seconds < 0) {
		throw new Error("Podana wartość musi być dodatnią liczbą całkowitą.");
	}

	const hours = Math.floor(seconds / 3600);
	seconds %= 3600;

	const minutes = Math.floor(seconds / 60);
	seconds %= 60;

	const parts = [];

	if (hours > 0)
		parts.push(`${hours} godzin${hours === 1 ? "a" : hours < 5 ? "y" : ""}`);
	if (minutes > 0)
		parts.push(
			`${minutes} minut${minutes === 1 ? "a" : minutes < 5 ? "y" : ""}`
		);
	if (seconds > 0 || parts.length === 0)
		parts.push(
			`${seconds} sekund${seconds === 1 ? "a" : seconds < 5 ? "y" : ""}`
		);

	return parts.join(" i ");
}
//#endregion

//#region LIGA LEGEND
async function lolCheckMatches() {
	let allPlayers;
	await getAllUsers({
		"lol.nametag": { $exists: true, $ne: null, $ne: "" },
	}).then((users) => {
		allPlayers = users;
	});

	console.log(
		`Rozpoczynam sprawdzanie meczy w lolu dla ${allPlayers.length} graczy`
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
					}
				);
				user.lol.puuid = summonerResponse.data.puuid;
				isNewAdded = true;
				await updateUser({ dcid: user.dcid, "lol.puuid": user.lol.puuid });
			} catch (error) {
				console.error(
					`Błąd przy pobieraniu PUUID dla dcid ${user.dcid} : ${error.message}`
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
				}
			);
			lastMatchFromApi = matchHistoryResponse.data[0];
		} catch (error) {
			console.error(
				`Błąd przy pobieraniu LastMatchId dla dcid ${user.dcid} : ${error.message}`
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
					}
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

				let player = participants.find((pl) => pl.puuid === user.lol.puuid);

				if (player.timePlayed < 360) {
					return null;
				}

				let team = player.teamId;
				let allkillsassists = 0;
				participants.map((pl) => {
					if (pl.teamId == team) {
						allkillsassists += pl.kills;
						allkillsassists += pl.assists;
					}
				});

				let nick = decodeURIComponent(user.lol.nametag);
				let timestr = formatTime(player.timePlayed);
				let kills = player.kills;
				let deaths = player.deaths;
				let assists = player.assists;
				let kda;
				if (deaths == 0) {
					kda = "Perfect 👌";
				} else {
					kda = parseFloat((kills + assists) / deaths).toFixed(2);
				}

				let cs =
					player.totalMinionsKilled +
					player.totalAllyJungleMinionsKilled +
					player.totalEnemyJungleMinionsKilled;
				let cspm = parseFloat(cs / (player.timePlayed / 60)).toFixed(2);
				let damage = player.totalDamageDealtToChampions;
				let taken = player.totalDamageTaken;

				let killassistsscore = (kills + assists) / allkillsassists; //udział w zabójstwach i assystach całej drużyny, float 0 - 1
				let csdb = cs / (player.timePlayed / 60) / 15; //creepy na minutę, float 0 - 1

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
					cspm,
					damage,
					taken,
					werdykt,
					zarobione,
					champion,
					win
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
					win
				);
				if (win) {
					await manageBalance(user.dcid, 100);
				}
			} catch (error) {
				console.error(
					`Błąd przy pobieraniu matchDetails dla dcid ${user.dcid} : ${error.message}`
				);
				return null;
			}
		}
	});
	// Czekaj na zakończenie wszystkich Promisów
	await Promise.all(playersPromises);
}
//#endregion

//#region TFT

//#endregion

async function checkGames() {
	if (isChecking) {
		console.log("Pomijam sprawdzanie gier: poprzedni przebieg nadal trwa.");
		return;
	}
	isChecking = true;
	try {
		console.log(`Rozpoczynam sprawdzanie.`);
		try {
			await lolCheckMatches();
		} catch (error) {
			console.error("Błąd w checkgames lol:", error);
		}

		try {
			await bf1CheckMatches();
		} catch (error) {
			console.error("Błąd w checkGames BF1:", error);
		}
		console.log(" ");
	} finally {
		isChecking = false;
	}
}

module.exports = {
	checkGames,
};
