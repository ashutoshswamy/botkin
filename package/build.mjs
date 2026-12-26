// Compiles the site's own bot files into package/dist and draws package/images, so the package always matches the site.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const tsc = createRequire(import.meta.url).resolve("typescript/bin/tsc");
const files = ["src/index.tsx", "src/3d.tsx", "src/resolve.ts", "../lib/bot.ts", "../lib/collections.ts", "../lib/flat-bot.tsx", "../lib/bot-3d.tsx"];

for (const old of ["dist", "images"]) rmSync(at(old), { recursive: true, force: true });
mkdirSync(at(".build"), { recursive: true });
try {
  const inputs = files.map((f) => {
    const out = at(`.build/${f.split("/").pop()}`);
    // Everything lands in one folder, and Node needs the .js ending.
    writeFileSync(out, readFileSync(at(f), "utf8").replace(/from "(?:\.|\.\.\/\.\.\/lib)\/([\w-]+)(?:\.tsx?)?"/g, 'from "./$1.js"'));
    return out;
  });
  execFileSync(process.execPath, [tsc, "--outDir", at("dist"), "--rootDir", at(".build"), "--declaration", "--strict", "--skipLibCheck",
    "--jsx", "react-jsx", "--module", "esnext", "--moduleResolution", "bundler", "--target", "es2020", "--lib", "es2023,dom,dom.iterable", "--types", "react,three", ...inputs], { stdio: "inherit" });
} finally {
  rmSync(at(".build"), { recursive: true, force: true });
}

copyFileSync(at("../LICENSE"), at("LICENSE")); // npm only packs a licence that sits next to package.json

// npm shows the repo's README. Its relative links need full addresses there.
const repo = "ashutoshswamy/botkin";
writeFileSync(at("README.md"), readFileSync(at("../README.md"), "utf8")
  .replace(/!\[([^\]]*)\]\((?!https?:)([^)]+)\)/g, `![$1](https://raw.githubusercontent.com/${repo}/main/$2)`)
  .replace(/\]\((?!https?:|#)([^)]+)\)/g, `](https://github.com/${repo}/blob/main/$1)`));

// images/<state>/<name>.svg
const { bots, states, toSvg } = await import("./dist/index.js");
for (const state of states) {
  mkdirSync(at(`images/${state}`), { recursive: true });
  for (const name of Object.keys(bots)) writeFileSync(at(`images/${state}/${name.toLowerCase()}.svg`), toSvg(name, state));
}
