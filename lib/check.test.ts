// Run: npm test
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { BODIES, drawFlat, EXTRAS, EYES, LOOP, PIXEL_BODIES, poseAt, STATES } from "./bot.ts";
import { AVATAR_PAGE, CAST, componentName, componentSource, COLLECTIONS, collectionSource, fromHash, toHash, usage } from "./cast.ts";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { packFiles, zip } from "./pack.ts";

const BROKEN = /NaN|undefined|Infinity|r[xy]?="-/;

test("every bot draws in every state, and every loop closes", () => {
  for (const state of STATES) {
    const a = poseAt(state, 0), b = poseAt(state, LOOP - 1e-6);
    for (const k of Object.keys(a) as (keyof typeof a)[]) {
      const gap = k === "spin" ? Math.abs(a[k] - b[k]) % 45 : Math.abs(a[k] - b[k]);
      assert.ok(Math.min(gap, k === "spin" ? 45 - gap : gap) < 0.02, `${state}.${k} jumps by ${gap}`);
    }
    for (const { name, config } of CAST)
      for (let t = 0; t < LOOP; t += 0.25) assert.doesNotMatch(drawFlat(config, poseAt(state, t)), BROKEN, `${name} ${state} ${t}`);
  }
});

test("collections are the same size and names are unique", () => {
  for (const f of COLLECTIONS) assert.equal(f.bots.length, COLLECTIONS[0].bots.length, f.name);
  assert.equal(new Set(CAST.map((b) => b.name.toLowerCase())).size, CAST.length);
  for (const { slug, bots } of COLLECTIONS) {
    const looks = bots.map(({ config: c }) => `${c.body} ${c.color} ${c.eyes} ${c.extra}`);
    assert.deepEqual(looks.filter((l, i) => looks.indexOf(l) !== i), [], `${slug} has two bots that look alike`);
  }
});

test("every bot stands out from the one avatar background", () => {
  const outer = ["flower", "beads", "stack", "bubbles", "dotling", "dog", "lion", "pixelcactus"];
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const clear = (h: string) => Math.hypot(...rgb(h).map((v, i) => v - rgb(AVATAR_PAGE)[i])) > 40;
  for (const { bots } of COLLECTIONS) for (const { name, config: c } of bots) {
    assert.ok(clear(c.color), name);
    if (outer.includes(c.body) || ["antenna", "sprout", "hat", "headphones"].includes(c.extra))
      assert.ok(clear(c.accent), `${name} accent`);
  }
});

test("a downloaded collection unpacks, with every bot in every state", () => {
  const c = COLLECTIONS[0], file = join(tmpdir(), `botkin-${process.pid}.zip`);
  try {
    writeFileSync(file, zip(packFiles(c, { core: "", flat: "", solid: "" }, "MIT")));
    execFileSync("unzip", ["-tq", file]);
    assert.equal(execFileSync("unzip", ["-Z1", file], { encoding: "utf8" }).trim().split("\n").length, 4 + STATES.length * c.bots.length);
  } finally {
    rmSync(file, { force: true });
  }
});

test("every body works with every eye and accessory", () => {
  for (const body of [...BODIES, ...PIXEL_BODIES]) for (const eyes of EYES) for (const extra of EXTRAS) for (const state of STATES)
    for (const eyeSize of [0.6, 1.5]) assert.doesNotMatch(drawFlat({ ...CAST[0].config, body, eyes, extra, mouth: "smile", eyeSize, eyeGap: eyeSize }, poseAt(state, 1.3)), BROKEN, `${body} ${eyes} ${extra} ${state}`);
});

test("share links round-trip and reject markup", () => {
  for (const b of CAST) assert.deepEqual(fromHash(toHash(b)), b);
  const evil = fromHash('#b=round&c="><script>&n=<img onerror=1>&s=1e9&e=zzz')!;
  assert.doesNotMatch(drawFlat(evil.config, poseAt("idle", 0)) + evil.name, /[<]script|onerror=/);
  assert.equal(evil.config.eyeSize, 1.5);
});

test("exported components type-check on their own", () => {
  const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
  const sources = { core: read("bot.ts"), flat: read("flat-bot.tsx"), solid: read("bot-3d.tsx") };
  const dir = new URL("../.export-check/", import.meta.url);
  mkdirSync(dir, { recursive: true });
  try {
    const files = (["3d", "flat"] as const).map((mode) => {
      const f = new URL(`${componentName("Pip")}${mode}.tsx`, dir);
      writeFileSync(f, componentSource(CAST[0], mode, sources));
      return f.pathname.replace(/%20/g, " ");
    });
    for (const c of COLLECTIONS) {
      const f = new URL(`${c.slug}.tsx`, dir);
      writeFileSync(f, collectionSource(c, "flat", sources));
      files.push(f.pathname.replace(/%20/g, " "));
    }
    execFileSync("npx", ["tsc", "--ignoreConfig", "--noEmit", "--strict", "--skipLibCheck", "--jsx", "react-jsx", "--module", "esnext", "--moduleResolution", "bundler", "--target", "es2022", ...files].filter((a) => a !== "--ignoreConfig"), { stdio: "pipe" });
  } catch (e) {
    throw new Error(String((e as { stdout?: Buffer }).stdout ?? e));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("package code names a known bot and spells out a changed one", () => {
  const lily = CAST.find((b) => b.name === "Lily")!;
  assert.match(usage(lily, "3d", "done"), /from "botkin\/3d";\n\n<Bot name="Lily" state="done" \/>/);
  const mine = usage({ ...lily, config: { ...lily.config, extra: "hat" } }, "flat", "idle");
  assert.match(mine, /from "botkin";/);
  assert.match(mine, /body: "frog",\n[^]*extra: "hat",/);
  assert.doesNotMatch(mine, /name=/);
});

test("the npm package builds, renders on a server and rejects unknown names", async () => {
  execFileSync(process.execPath, ["package/build.mjs"], { stdio: "pipe" });
  const flat = await import(new URL("../package/dist/index.js", import.meta.url).href);
  const solid = await import(new URL("../package/dist/3d.js", import.meta.url).href);
  const html = renderToString(createElement(flat.Bot, { name: "Lily", state: "thinking" }));
  assert.match(html, /<svg.*Lily, thinking/);
  assert.match(renderToString(createElement(flat.Bot, { config: { body: "pig" }, label: "" })), /aria-hidden="true"/);
  assert.match(renderToString(createElement(solid.Bot, { name: "Lily" })), /Lily, idle/);
  assert.throws(() => renderToString(createElement(flat.Bot, { name: "toString" })), /no bot called/);
  assert.equal(Object.keys(flat.bots).length, CAST.length);
  assert.doesNotMatch(flat.toSvg("Lily"), BROKEN);
  for (const s of STATES) assert.equal(readdirSync(new URL(`../package/images/${s}`, import.meta.url)).length, CAST.length);
});
