const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { manageBalance, getBalance } = require("../walletmanager");

module.exports = {
	data: new SlashCommandBuilder()
		.setName("blik")
		.setDescription("Wyślij Brzostki innemu użytkownikowi.")
		.addUserOption((option) =>
			option
				.setName("użytkownik")
				.setDescription("Użytkownik, któremu chcesz wysłać Brzostki.")
				.setRequired(true)
		)
		.addIntegerOption((option) =>
			option
				.setName("kwota")
				.setDescription("Liczba Brzostków do wysłania.")
				.setRequired(true)
		),
	async execute(interaction) {
		const sender = interaction.user;
		const recipient = interaction.options.getUser("użytkownik");
		const amount = interaction.options.getInteger("kwota");

		if (sender.id === recipient.id) {
			return await interaction.reply({
				content: "❌ Nie możesz wysłać Brzostków samemu sobie!",
				ephemeral: true,
			});
		}

		if (amount <= 0) {
			return await interaction.reply({
				content: "❌ Kwota musi być większa od 0!",
				ephemeral: true,
			});
		}

		const senderBalance = await getBalance(sender.id);

		if (senderBalance < amount) {
			return await interaction.reply({
				content: `❌ Nie masz wystarczającej liczby Brzostków! Twoje saldo: ${senderBalance}`,
				ephemeral: true,
			});
		}

		const userBalance = await manageBalance(sender.id, -amount);
		const recipientNewBalance = await manageBalance(recipient.id, amount);

		const embed = new EmbedBuilder()
			.setAuthor({
				name: "Przelew BLIK (Brzostki lecą innemu kumplowi)",
			})
			.setTitle(`Wykonano przelew **${sender.tag}** > **${recipient.tag}**`)
			.setDescription(`Kwota przelewu: ${amount} Brzostków`)
			.addFields(
				{
					name: `💰 Twoje nowe sadło: ${userBalance}`,
					value: " ",
					inline: false,
				},
				{
					name: `💰 Nowe sadło odbiorcy: ${recipientNewBalance}`,
					value: " ",
					inline: false,
				}
			)
			.setThumbnail("https://i.imgur.com/xMhD3hE.png")
			.setColor("#2dcd6a");

		await interaction.reply({ embeds: [embed] });
	},
};
