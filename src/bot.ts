import { EmbedBuilder } from "discord.js";
import type { TextChannel } from "discord.js";
import client from "./client";
import { env } from "./config/env";
import { commandRegistry } from "./commands/command-registry";

async function sendMessage(
  text?: string,
  embeds?: EmbedBuilder[],
  images?: unknown,
) {
  const channel = (await client.channels.fetch(env.CHANNEL_ID)) as TextChannel; // TODO: Check it out later
  if (channel) {
    await channel.send({
      content: text,
      embeds: embeds,
      // files: images, // TOOD: Add images handling here
    });
    console.log(`Wiadomość wysłana na kanał.`);
  } else {
    console.log(`Błąd wysyłania wiadomości, channel is null`);
  }
}

export { sendMessage };
