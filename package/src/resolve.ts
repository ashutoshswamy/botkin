import type { BotConfig, BotState } from "../../lib/bot.ts";
import { base, COLLECTIONS, type BotName } from "../../lib/collections.ts";

/** The look of every bot, by name. */
export const bots = Object.fromEntries(COLLECTIONS.flatMap((c) => c.bots.map((b) => [b.name, b.config]))) as Record<BotName, BotConfig>;

export type BotProps = {
  /** What the bot is doing. */
  state?: BotState;
  /** Width and height in pixels. */
  size?: number;
  /** Head and eyes track the pointer. */
  follow?: boolean;
  /** Seconds to shift the loop, so several bots do not move in unison. */
  offset?: number;
  /** Read out by screen readers. Defaults to the name and state. Pass "" to hide the bot from them. */
  label?: string;
  className?: string;
} & (
  | { /** One of the 250 bots. */ name: BotName; config?: undefined }
  | { /** Your own bot. Anything you leave out gets a default. */ config: Partial<BotConfig>; name?: undefined }
);

export function resolve({ name, config, state = "idle", label }: BotProps) {
  if (name !== undefined && !Object.hasOwn(bots, name)) throw new Error(`botkin: there is no bot called "${name}"`);
  return { config: name !== undefined ? bots[name] : { ...base, ...config }, label: label ?? `${name ?? "Bot"}, ${state}` };
}
