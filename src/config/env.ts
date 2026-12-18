import "dotenv/config";
import { z } from "zod";

const snowflake = z
  .string()
  .regex(/^\d{17,20}$/, "Discord ID musi skladać się z 17-20 cyfr");

const envSchema = z.object({
  TOKEN: z.string().min(1),
  DB_CONN_STRING: z.string(), //TOOD: Finish this regex check
  DB_NAME: z.string(),
  APP_ID: snowflake,
  GUILD_ID: snowflake,
  CHANNEL_ID: snowflake,
  LOL_API: z.string().min(1),
  GAMES_CHECK_INTERVAL: z.coerce.number().int().positive().default(60000),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("❌ Invalid environment configuration:");
  console.error(z.prettifyError(result.error));
  process.exit(1);
}

export const env = {
  ...result.data,
};
