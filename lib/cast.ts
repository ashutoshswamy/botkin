import { BODIES, EXTRAS, EYES, FINISHES, MOUTHS, PIXEL_BODIES, type BotConfig, type BotState } from "./bot.ts";
import { base, COLLECTIONS, type Bot, type Collection } from "./collections.ts";

export { svgSource } from "./bot.ts";
export { COLLECTIONS, type Bot, type Collection };

export const CAST = COLLECTIONS.flatMap((f) => f.bots);

/** Every avatar is shown on this one colour. All 250 stand out from it, which npm test checks. */
export const AVATAR_PAGE = "#3b8be6";

/** Each state owns a page colour, plus a fallback for bots painted the same hue. */
const PAGES: Record<BotState, [string, string]> = {
  idle: ["#ffc928", "#1f4fb8"],
  listening: ["#3b8be6", "#bcdcf8"],
  thinking: ["#17967f", "#b5e6d8"],
  speaking: ["#f47a2c", "#ffd3a8"],
  done: ["#4aa845", "#cdeeb0"],
  error: ["#d8352a", "#ffc4bb"],
  asleep: ["#24346c", "#8fa2dc"],
};

export const STATE_COPY: Record<BotState, { label: string; line: string }> = {
  idle: { label: "Idle", line: "is waiting for you." },
  listening: { label: "Listening", line: "is listening." },
  thinking: { label: "Thinking", line: "is thinking." },
  speaking: { label: "Speaking", line: "is talking." },
  done: { label: "Done", line: "finished the job." },
  error: { label: "Error", line: "ran into a problem." },
  asleep: { label: "Asleep", line: "is asleep." },
};

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const distance = (a: string, b: string) => { const x = rgb(a), y = rgb(b); return Math.hypot(...x.map((v, i) => v - y[i])); };
const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** A quiet tile colour that the bot stands out from in either theme. */
export const tileFor = (color: string) => (luminance(color) > 0.3 ? "#2c3140" : "#e4e8f0");

/** Page colour for a state, and whichever text colour reads better on it. */
export function pageFor(state: BotState, color: string) {
  const [first, second] = PAGES[state];
  const page = distance(first, color) > 95 ? first : second;
  const l = luminance(page);
  return { page, text: 1.05 / (l + 0.05) > (l + 0.05) / 0.058 ? "#ffffff" : "#14161f" };
}

// ---------------------------------------------------------------- share links

const pick = <T extends string>(list: readonly T[], v: string | null, fallback: T) => (list.includes(v as T) ? (v as T) : fallback);
const hex = (v: string | null, fallback: string) => (v && /^[0-9a-f]{6}$/i.test(v) ? `#${v.toLowerCase()}` : fallback);
const range = (v: string | null, fallback: number) => {
  const x = parseFloat(v ?? "");
  return Number.isFinite(x) ? Math.min(1.5, Math.max(0.6, x)) : fallback;
};
export const cleanName = (v: string) => v.replace(/[^a-zA-Z0-9 ]/g, "").replace(/^[^a-zA-Z]+/, "").slice(0, 16);

export function toHash({ name, config: c }: Bot) {
  return new URLSearchParams({
    n: name, b: c.body, e: c.eyes, m: c.mouth, x: c.extra, f: c.finish,
    c: c.color.slice(1), a: c.accent.slice(1), i: c.ink.slice(1), s: String(c.eyeSize), g: String(c.eyeGap),
  }).toString();
}

/** Links are untrusted and these values end up in SVG markup: accept known values only. */
export function fromHash(hash: string): Bot | null {
  const q = new URLSearchParams(hash.replace(/^#/, ""));
  if (!q.has("b")) return null;
  return {
    name: cleanName(q.get("n") ?? "") || "Pip",
    config: {
      body: pick([...BODIES, ...PIXEL_BODIES], q.get("b"), base.body), eyes: pick(EYES, q.get("e"), base.eyes),
      mouth: pick(MOUTHS, q.get("m"), base.mouth), extra: pick(EXTRAS, q.get("x"), base.extra),
      finish: pick(FINISHES, q.get("f"), base.finish),
      color: hex(q.get("c"), base.color), accent: hex(q.get("a"), base.accent), ink: hex(q.get("i"), base.ink),
      eyeSize: range(q.get("s"), 1), eyeGap: range(q.get("g"), 1),
    },
  };
}

// ---------------------------------------------------------------- package code

const same = (a: BotConfig, b: BotConfig) => (Object.keys(base) as (keyof BotConfig)[]).every((k) => a[k] === b[k]);
/** True when the npm package already has exactly this bot, so its name is enough. */
export const inPackage = ({ name, config }: Bot) => CAST.some((b) => b.name === name && same(b.config, config));

export const packagePath = (mode: "3d" | "flat") => (mode === "3d" ? "botkin/3d" : "botkin");

/** The code that shows this bot with the npm package. */
export function usage(bot: Bot, mode: "3d" | "flat", state: BotState) {
  const changed = (Object.keys(base) as (keyof BotConfig)[]).filter((k) => bot.config[k] !== base[k]);
  const look = inPackage(bot) ? ` name="${bot.name}" state="${state}" ` : `
  config={{
${changed.map((k) => `    ${k}: ${JSON.stringify(bot.config[k])},\n`).join("")}  }}
  state="${state}"
`;
  return `import { Bot } from "${packagePath(mode)}";\n\n<Bot${look}/>\n`;
}

// ---------------------------------------------------------------- component export

export type Sources = { core: string; flat: string; solid: string };

export const componentName = (name: string) =>
  name.split(" ").filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join("") + "Bot";

/** The chosen renderer and the bot core as one self-contained source, plus the tag that draws a bot. */
function bundle(mode: "3d" | "flat", src: Sources) {
  const renderer = (mode === "3d" ? src.solid : src.flat).replace(/^import .* from "\.\/bot";\n/m, "");
  const local = (s: string) => s.replace(/^export /gm, "").trimEnd();
  return { code: `${local(renderer)}\n\n${local(src.core)}`, Tag: mode === "3d" ? "Bot3D" : "FlatBot" };
}

/** One .tsx with one bot in it. */
export function componentSource({ name, config }: Bot, mode: "3d" | "flat", src: Sources) {
  const { code, Tag } = bundle(mode, src);
  return `${code}

// ---------------------------------------------------------------- ${name}

const config: BotConfig = ${JSON.stringify(config, null, 2)};

export default function ${componentName(name)}({ state = "idle", size = 96, follow = true }: { state?: BotState; size?: number; follow?: boolean }) {
  return (
    <div style={{ width: size, height: size }}>
      <${Tag} config={config} state={state} follow={follow} label={\`${name}, \${state}\`} />
    </div>
  );
}
`;
}

/** One .tsx with a whole collection in it, picked by name. */
export function collectionSource({ name, bots }: Collection, mode: "3d" | "flat", src: Sources) {
  const { code, Tag } = bundle(mode, src);
  return `${code}

// ---------------------------------------------------------------- ${name}

export const bots = ${JSON.stringify(Object.fromEntries(bots.map((b) => [b.name, b.config])), null, 2)} satisfies Record<string, BotConfig>;

export default function ${componentName(name)}({ name, state = "idle", size = 96, follow = true }: { name: keyof typeof bots; state?: BotState; size?: number; follow?: boolean }) {
  return (
    <div style={{ width: size, height: size }}>
      <${Tag} config={bots[name]} state={state} follow={follow} label={\`\${name}, \${state}\`} />
    </div>
  );
}
`;
}
