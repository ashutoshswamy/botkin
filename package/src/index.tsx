import { STATES, svgSource, type BotConfig, type BotState } from "../../lib/bot.ts";
import { base, COLLECTIONS, type BotName } from "../../lib/collections.ts";
import { FlatBot } from "../../lib/flat-bot.tsx";
import { bots, resolve, type BotProps } from "./resolve.ts";

export { bots, STATES as states };
export type { BotConfig, BotName, BotProps, BotState };

/** The five collections, with the names of the bots in each. */
export const collections = COLLECTIONS.map(({ slug, name, bots }) => ({ slug, name, bots: bots.map((b) => b.name as BotName) }));

/** An animated flat bot. */
export function Bot(props: BotProps) {
  const { state = "idle", size = 96, follow = true, offset, className } = props;
  return (
    <div className={className} style={{ width: size, height: size }}>
      <FlatBot {...resolve(props)} state={state} follow={follow} offset={offset} />
    </div>
  );
}

/** A still picture of a bot as SVG markup. Runs anywhere, including a server. */
export const toSvg = (bot: BotName | Partial<BotConfig>, state: BotState = "idle", size = 512) =>
  svgSource(typeof bot === "string" ? resolve({ name: bot }).config : { ...base, ...bot }, state, size);
