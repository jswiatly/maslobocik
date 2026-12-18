import type { DSCommand } from "./command-registry";
import {
  SlashCommandBuilder,
  EmbedBuilder,
  ChatInputCommandInteraction,
  type Interaction,
} from "discord.js";
import { getBalance, transfer } from "../services/users";

const blikCommand: DSCommand = {
  data: new SlashCommandBuilder()
    .setName("blik")
    .setDescription("Wyślij Brzostki innemu użytkownikowi.")
    .addUserOption((option) =>
      option
        .setName("użytkownik")
        .setDescription("Użytkownik, któremu chcesz wysłać Brzostki.")
        .setRequired(true),
    )
    .addIntegerOption((option) =>
      option
        .setName("kwota")
        .setDescription("Liczba Brzostków do wysłania.")
        .setRequired(true),
    ),
  async execute(interaction: Interaction) {
    const chat_interaction = interaction as ChatInputCommandInteraction;
    const sender = chat_interaction.user;
    const recipient = chat_interaction.options.getUser("użytkownik", true);
    const amount = chat_interaction.options.getInteger("kwota", true)!;

    if (sender.id === recipient.id) {
      await chat_interaction.reply({
        content: "❌ Nie możesz wysłać Brzostków samemu sobie!",
        flags: "Ephemeral",
      });
      return;
    }

    if (amount <= 0) {
      await chat_interaction.reply({
        content: "❌ Kwota musi być większa od 0!",
        flags: "Ephemeral",
      });
      return;
    }

    const result = await transfer(sender.id, recipient.id, amount);
    if (!result) {
      await chat_interaction.reply({
        content: `❌ Nie masz wystarczającej liczby Brzostków! Twoje saldo: ${await getBalance(sender.id)}`,
        flags: "Ephemeral",
      });
      return;
    }

    const embed = new EmbedBuilder()
      .setAuthor({
        name: "Przelew BLIK (Brzostki lecą innemu kumplowi)",
      })
      .setTitle(`Wykonano przelew **${sender.tag}** > **${recipient.tag}**`)
      .setDescription(`Kwota przelewu: ${amount} Brzostków`)
      .addFields(
        {
          name: `💰 Twoje nowe sadło: ${result.senderBalance}`,
          value: " ",
          inline: false,
        },
        {
          name: `💰 Nowe sadło odbiorcy: ${result.recipientBalance}`,
          value: " ",
          inline: false,
        },
      )
      .setThumbnail("https://i.imgur.com/xMhD3hE.png")
      .setColor("#2dcd6a");

    await chat_interaction.reply({ embeds: [embed] });
    return;
  },
};

export default blikCommand;
