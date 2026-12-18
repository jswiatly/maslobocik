const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  VoiceConnectionStatus,
  entersState,
  StreamType,
} = require("@discordjs/voice");
const ytDlp = require("yt-dlp-exec");
const ffmpegPath = require("ffmpeg-static");
const { spawn } = require("child_process");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("play")
    .setDescription("Dodaje utwór do kolejki i rozpoczyna odtwarzanie.")
    .addStringOption((option) =>
      option
        .setName("input")
        .setDescription("Link do filmu lub nazwa utworu")
        .setRequired(true),
    ),
  async execute(interaction) {
    const input = interaction.options.getString("input");
    const voiceChannel = interaction.member.voice.channel;

    if (!voiceChannel) {
      return await interaction.reply({
        content: "❌ Musisz być na kanale głosowym!",
        ephemeral: true,
      });
    }

    const botPermissions = voiceChannel.permissionsFor(
      interaction.guild.members.me,
    );
    if (
      !botPermissions?.has(PermissionFlagsBits.Connect) ||
      !botPermissions.has(PermissionFlagsBits.Speak)
    ) {
      return interaction.reply({
        content:
          "❌ Bot potrzebuje na tym kanale uprawnień **Połącz** i **Mówienie**.",
        ephemeral: true,
      });
    }

    // Inicjalizacja struktury danych
    if (!interaction.client.musicQueues) {
      interaction.client.musicQueues = new Map();
    }

    let queueData = interaction.client.musicQueues.get(interaction.guild.id);
    if (!queueData) {
      queueData = {
        queue: [],
        current: 0,
        player: createAudioPlayer(),
        connection: null,
        history: [],
        textChannel: interaction.channel,
      };

      // Obsługa błędów playera
      queueData.player.on("error", (error) => {
        console.error(`[Player Error] ${error.message}`);
        if (queueData.handlingPlayerError) return;
        queueData.handlingPlayerError = true;
        stopTranscoder(queueData);
        queueData.current++;
        void playNextInQueue(interaction.guild.id, interaction.client).finally(
          () => {
            queueData.handlingPlayerError = false;
          },
        );
      });

      interaction.client.musicQueues.set(interaction.guild.id, queueData);
    }

    await interaction.reply("🔍 Szukam...");

    try {
      const isUrl = /^https?:\/\//i.test(input);
      const query = isUrl ? input : `ytsearch5:${input}`;

      console.log(`[DEBUG] Szukam: ${query}`);

      // 1. Pobieranie metadanych (JSON)
      let output;
      try {
        output = await ytDlp(query, {
          dumpSingleJson: true,
          noWarnings: true,
          noCheckCertificates: true,
          preferFreeFormats: true,
          youtubeSkipDashManifest: true,
          ignoreErrors: true,
          forceIpv4: true,
        });
      } catch (error) {
        // yt-dlp potrafi zwrócić poprawny JSON wraz z kodem 1, gdy jeden z
        // wyników wyszukiwania jest niedostępny (wiek, region itp.).
        if (!error.stdout) throw error;
        output = error.stdout;
      }

      // Parsowanie wyniku - yt-dlp-exec może zwrócić obiekt lub string w zależności od wersji
      // Dla pewności traktujemy to uniwersalnie:
      let details;
      if (typeof output === "string") {
        details = JSON.parse(output);
      } else if (output.stdout) {
        details = JSON.parse(output.stdout);
      } else {
        details = output; // Jeśli biblioteka sama sparsowała
      }

      // Jeśli użyto ytsearch, wynik jest w tablicy 'entries'
      const entries = Array.isArray(details.entries)
        ? details.entries
        : [details];
      details = entries.find(
        (entry) =>
          entry?.id && (entry.webpage_url || entry.original_url || entry.url),
      );

      if (!details || !details.id) {
        console.log("[DEBUG] Brak wyników w JSON.");
        return interaction.editReply("❌ Nie znaleziono utworu.");
      }

      // Wyciągamy poprawny URL.
      // WAŻNE: webpage_url to link do strony YT (np. youtube.com/watch?v=...),
      // a url to często link bezpośredni do pliku (który wygasa).
      // My chcemy webpage_url, żeby w 2 kroku pobrać świeży link.
      const correctUrl = details.webpage_url || details.url;

      if (!correctUrl) {
        throw new Error("Znaleziono film, ale brak linku URL w danych.");
      }

      const songInfo = {
        title: details.title,
        url: correctUrl,
        duration: details.duration_string || details.duration,
      };

      console.log(`[DEBUG] Znaleziono: ${songInfo.title} (${songInfo.url})`);

      // Dodanie do kolejki
      queueData.queue.push(songInfo);
      await interaction.editReply(
        `🎵 Dodano do kolejki: **${songInfo.title}**`,
      );

      // Logika łączenia
      if (
        !queueData.connection ||
        queueData.connection.state.status === VoiceConnectionStatus.Destroyed
      ) {
        queueData.connection = joinVoiceChannel({
          channelId: voiceChannel.id,
          guildId: interaction.guild.id,
          adapterCreator: interaction.guild.voiceAdapterCreator,
          debug: true,
        });

        queueData.connection.on("error", (error) => {
          console.error(`[VOICE Error] ${error.message}`);
        });
        queueData.connection.on("debug", (message) => {
          console.log(`[VOICE DEBUG] ${interaction.guild.id}: ${message}`);
        });
        queueData.connection.on("stateChange", (oldState, newState) => {
          console.log(
            `[VOICE] ${interaction.guild.id}: ${oldState.status} -> ${newState.status}`,
          );
          if (
            oldState.networking !== newState.networking &&
            newState.networking
          ) {
            newState.networking.on(
              "stateChange",
              (oldNetworking, networking) => {
                console.log(
                  `[VOICE UDP] ${interaction.guild.id}: ${oldNetworking.code} -> ${networking.code}`,
                );
              },
            );
          }
        });

        queueData.connection.on(
          VoiceConnectionStatus.Disconnected,
          async () => {
            try {
              await Promise.race([
                entersState(
                  queueData.connection,
                  VoiceConnectionStatus.Signalling,
                  5_000,
                ),
                entersState(
                  queueData.connection,
                  VoiceConnectionStatus.Connecting,
                  5_000,
                ),
              ]);
            } catch {
              if (queueData.connection) queueData.connection.destroy();
              interaction.client.musicQueues.delete(interaction.guild.id);
            }
          },
        );

        await entersState(
          queueData.connection,
          VoiceConnectionStatus.Ready,
          20_000,
        );
        queueData.connection.subscribe(queueData.player);
        playNextInQueue(interaction.guild.id, interaction.client);
      } else if (queueData.player.state.status === AudioPlayerStatus.Idle) {
        playNextInQueue(interaction.guild.id, interaction.client);
      }
    } catch (error) {
      console.error("[BŁĄD EXECUTE]:", error);
      if (queueData.connection) {
        cleanupQueue(interaction.guild.id, interaction.client);
      }
      const message =
        error?.code === "ABORT_ERR"
          ? "❌ Bot nie zdołał połączyć się z Discord Voice. Sprawdź uprawnienie **Mówienie** bota oraz czy komputer/serwer ma dostęp do wychodzącego UDP."
          : "❌ Nie udało się znaleźć lub odtworzyć dostępnego utworu. Spróbuj dokładniejszej nazwy albo innego linku.";
      await interaction.editReply(message);
    }
  },
};

// --- FUNKCJA ODTWARZANIA ---
async function playNextInQueue(guildId, client) {
  const queueData = client.musicQueues.get(guildId);
  if (!queueData) return;

  if (queueData.current >= queueData.queue.length) {
    if (queueData.textChannel)
      queueData.textChannel.send("👋 Kolejka się skończyła!");
    cleanupQueue(guildId, client);
    return;
  }

  const song = queueData.queue[queueData.current];

  // ZABEZPIECZENIE: Czy song.url istnieje?
  if (!song || !song.url) {
    console.error("[BŁĄD] Pusty URL w kolejce. Pomijam utwór.");
    queueData.current++;
    playNextInQueue(guildId, client);
    return;
  }

  queueData.history.push(song);
  if (queueData.history.length > 20) queueData.history.shift();

  try {
    console.log(`[DEBUG] Streamuję audio: ${song.title} (${song.url})`);

    // yt-dlp pobiera audio z YouTube, a FFmpeg zamienia je na PCM dla Discorda.
    // Nie przekazujemy jednorazowego URL-a do FFmpeg: YouTube odrzuca go kodem 403.
    stopTranscoder(queueData);
    const source = ytDlp.exec(
      song.url,
      {
        output: "-",
        format: "bestaudio/best",
        noWarnings: true,
        noPlaylist: true,
        noProgress: true,
        jsRuntimes: "node",
      },
      { buffer: false, stdout: "pipe", stderr: "pipe" },
    );
    const transcoder = spawn(
      ffmpegPath,
      [
        "-i",
        "pipe:0",
        "-vn",
        "-loglevel",
        "error",
        "-f",
        "s16le",
        "-ar",
        "48000",
        "-ac",
        "2",
        "pipe:1",
      ],
      { stdio: ["pipe", "pipe", "pipe"] },
    );
    source.stdout.pipe(transcoder.stdin);
    source.stderr.on("data", (data) => {
      console.error(`[yt-dlp] ${data.toString().trim()}`);
    });
    source.catch((error) => {
      if (!source.killed) {
        console.error(
          `[yt-dlp stream error] ${error.shortMessage || error.message}`,
        );
      }
      transcoder.stdin.destroy();
    });
    queueData.source = source;
    queueData.transcoder = transcoder;
    transcoder.once("error", (error) => {
      console.error(`[FFmpeg Error] ${error.message}`);
    });
    transcoder.stderr.on("data", (data) => {
      console.error(`[FFmpeg] ${data.toString().trim()}`);
    });

    const resource = createAudioResource(transcoder.stdout, {
      inlineVolume: true,
      inputType: StreamType.Raw,
    });

    queueData.player.play(resource);

    if (queueData.textChannel) {
      queueData.textChannel.send(`▶️ Teraz odtwarzane: **${song.title}**`);
    }

    const onIdle = () => {
      console.log("⏹️ Utwór zakończony (Idle).");
      stopTranscoder(queueData);
      queueData.current++;
      queueData.player.off(AudioPlayerStatus.Idle, onIdle);
      playNextInQueue(guildId, client);
    };

    queueData.player.on(AudioPlayerStatus.Idle, onIdle);
  } catch (error) {
    console.error(`[BŁĄD ODTWARZANIA] ${song.title}:`, error);
    if (queueData.textChannel) {
      queueData.textChannel.send(
        "❌ Nie udało się odtworzyć tego utworu. Spróbuj innego linku.",
      );
    }
    queueData.current++;
    playNextInQueue(guildId, client);
  }
}

function cleanupQueue(guildId, client) {
  const queueData = client.musicQueues.get(guildId);
  if (!queueData) return;
  stopTranscoder(queueData);
  if (
    queueData.connection &&
    queueData.connection.state.status !== VoiceConnectionStatus.Destroyed
  ) {
    queueData.connection.destroy();
  }
  client.musicQueues.delete(guildId);
}

function stopTranscoder(queueData) {
  if (queueData.source && !queueData.source.killed) {
    queueData.source.kill("SIGKILL");
  }
  queueData.source = null;
  if (queueData.transcoder && !queueData.transcoder.killed) {
    queueData.transcoder.kill();
  }
  queueData.transcoder = null;
}

module.exports.playNextInQueue = playNextInQueue;
module.exports.cleanupQueue = cleanupQueue;
