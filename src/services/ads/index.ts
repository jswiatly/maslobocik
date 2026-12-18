// TODO: UNUSED FEATURE
import { sendMessage } from "@/bot";
import { EmbedBuilder } from "discord.js";

export async function sendAdvertisement() {
  const embed = new EmbedBuilder()
    .setAuthor({
      name: "Kasyno MasłoBot zaprasza! 💲🤑 🎰 🤑💲",
    })
    .setTitle("Zapraszamy do korzystania z (chyba) legalnego hazardu!")
    .addFields(
      {
        name: "▶️ **/ruletka** - Czy dzisiaj Ci się poszczęści?",
        value: " ",
        inline: false,
      },
      {
        name: "▶️ **/blackjack** - Kategorycznie zabraniamy liczenia kart!",
        value: " ",
        inline: false,
      },
    )
    .setThumbnail("https://i.imgur.com/OFPzFpX.png")
    .setColor("#ff4314")
    .setFooter({
      text: "MasłoKasyno",
      iconURL: "https://i.imgur.com/dr0esRj.png",
    })
    .setTimestamp();

  sendMessage(undefined, [embed], undefined); // TODO: pass an object...
}

