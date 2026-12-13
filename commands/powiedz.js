const {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  VoiceConnectionStatus,
  StreamType,
  entersState,
} = require("@discordjs/voice");
const { SlashCommandBuilder } = require("discord.js");
const gTTS = require("gtts");
const fs = require("fs");
const path = require("path");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("powiedz")
    .setDescription("Bot powie coś na kanale głosowym")
    .addStringOption((opt) =>
      opt
        .setName("input")
        .setDescription("Tekst")
        .setMaxLength(300)
        .setRequired(true),
    ),
  async execute(interaction) {
    const input = interaction.options.getString("input");
    const channel = interaction.member.voice.channel;

    if (!channel) return interaction.reply("❌ Wejdź na kanał!");
    if (interaction.client.musicQueues?.has(interaction.guild.id)) {
      return interaction.reply(
        "❌ Najpierw zatrzymaj muzykę komendą /stop, potem użyj /powiedz.",
      );
    }
    await interaction.deferReply();

    const tempFile = path.join(__dirname, `test_${interaction.id}.mp3`);
    try {
      await new Promise((resolve, reject) => {
        new gTTS(input, "pl").save(tempFile, (error) =>
          error ? reject(error) : resolve(),
        );
      });

      const connection = joinVoiceChannel({
        channelId: channel.id,
        guildId: interaction.guild.id,
        adapterCreator: interaction.guild.voiceAdapterCreator,
      });

      const player = createAudioPlayer();
      const resource = createAudioResource(fs.createReadStream(tempFile), {
        inputType: StreamType.Arbitrary,
      });

      const cleanup = async () => {
        if (connection.state.status !== VoiceConnectionStatus.Destroyed) {
          connection.destroy();
        }
        await fs.promises.unlink(tempFile).catch(() => {});
      };

      player.once("error", async (error) => {
        console.error(`[PLAYER ERROR] ${error.message}`);
        await cleanup();
      });
      player.once(AudioPlayerStatus.Idle, cleanup);

      player.play(resource);
      connection.subscribe(player);

      await entersState(connection, VoiceConnectionStatus.Ready, 15_000);

      await interaction.editReply(`🗣️ Próbuję gadać: ${input}`);
    } catch (error) {
      await fs.promises.unlink(tempFile).catch(() => {});
      console.error("Błąd /powiedz:", error);
      await interaction.editReply(
        "❌ Nie udało się wygenerować lub odtworzyć mowy.",
      );
    }
  },
};
