const db = require("./db");

// Pobieranie salda użytkownika
async function getBalance(userID) {
	const user = await db.getUser({ dcid: userID });
	return user?.balance || 0;
}

// Aktualizowanie salda użytkownika
async function manageBalance(userID, amount) {
	return db.changeBalance(userID, amount);
}

async function buy(userID, price) {
	return (await db.spendBalance(userID, price)) !== null;
}

async function getRank(top) {
	const users = await db.getAllUsers(
		{ balance: { $exists: true } },
		{ sort: { balance: -1 }, limit: top }
	);

	return users.map((user) => ({
		id: user.dcid,
		balance: user.balance || 0,
	}));
}

module.exports = {
	getBalance,
	manageBalance,
	buy,
	getRank,
};
