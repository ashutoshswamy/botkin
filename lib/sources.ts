import { readFileSync } from "node:fs";
import path from "node:path";

export const readLicense = () => readFileSync(path.join(process.cwd(), "LICENSE"), "utf8");

// Exported components are this app's own source, so they always match the preview.
const read = (file: string) => readFileSync(path.join(process.cwd(), "lib", file), "utf8");

export const readSources = () => ({ core: read("bot.ts"), flat: read("flat-bot.tsx"), solid: read("bot-3d.tsx") });
