import { cacheLife } from "next/cache";
import { codeToHtml } from "shiki";

/** Runs on the server only, so no highlighter reaches the browser. */
export async function highlight(code: string, lang: "tsx" | "bash", label = "Code example") {
  "use cache";
  cacheLife("max");
  return codeToHtml(code, {
    lang,
    themes: { light: "github-light-high-contrast", dark: "github-dark-high-contrast" },
    defaultColor: "light-dark()",
    // The page supplies the background and base text colour.
    transformers: [{ pre(node) { delete node.properties.style; node.properties.ariaLabel = label; } }],
  });
}

// Pages that change their example as you click get it highlighted once, with
// these capitals in it, and CodeBlock swaps them for the current values.

export async function packageSnippets() {
  const [install, named, custom, image] = await Promise.all([
    highlight("npm i botkin", "bash", "Install command"),
    highlight(`import { Bot } from "FROM";\n\n<Bot name="NAME" state="STATE" />`, "tsx", "Component example"),
    highlight(`import { Bot } from "FROM";\n\n<Bot config={{ ... }} state="STATE" />`, "tsx", "Component example"),
    highlight(`import bot from "botkin/images/STATE/FILE.svg";\n\n<img src={bot.src} alt="NAME" width="96" height="96" />`, "tsx", "Image example"),
  ]);
  return { install, named, custom, image };
}
export type Snippets = Awaited<ReturnType<typeof packageSnippets>>;
