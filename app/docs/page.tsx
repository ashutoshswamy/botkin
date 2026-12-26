import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CodeBlock } from "@/components/code-block";
import { BODIES, EXTRAS, EYES, FINISHES, LOOP, MOUTHS, PIXEL_BODIES, STATES, type BotConfig, type BotState } from "@/lib/bot";
import { CAST, COLLECTIONS, STATE_COPY } from "@/lib/cast";
import { base } from "@/lib/collections";
import { FlatBot } from "@/lib/flat-bot";
import { highlight } from "@/lib/highlight";

export const metadata: Metadata = {
  title: "Docs | Botkin",
  description: "Install the botkin package, add an animated avatar to a React app, connect it to your agent, or link to it as an SVG.",
};

const SECTIONS = [
  ["start", "Quick start"], ["props", "Props"], ["data", "Lists and data"], ["ways", "Without the package"], ["states", "States"], ["agent", "Connect your agent"],
  ["images", "Images"], ["customise", "Change a bot"], ["access", "Accessibility"], ["speed", "Performance"], ["trouble", "Troubleshooting"], ["licence", "Licence"],
] as const;

const WHEN: Record<BotState, string> = {
  idle: "Nothing is happening. The default.",
  listening: "The user is typing or speaking.",
  thinking: "A request is sent and no answer has arrived.",
  speaking: "The answer is streaming or being read aloud.",
  done: "A task has just finished.",
  error: "A request failed.",
  asleep: "The agent is offline or has been unused for a while.",
};

const USE = `import { Bot } from "botkin";

export default function Page() {
  return <Bot name="Lily" state="idle" size={96} />;
}`;

const LIST = `import { Bot, collections } from "botkin";

export function Critters() {
  const critters = collections.find((c) => c.slug === "critters");
  return critters?.bots.map((name, i) => (
    <Bot key={name} name={name} size={48} offset={i * 0.7} />
  ));
}`;

const FILE = `import lily from "botkin/images/thinking/lily.svg";

<img src={lily.src} alt="Lily, thinking" width="96" height="96" />`;

const CDN = `<img
  src="https://cdn.jsdelivr.net/npm/botkin/images/thinking/lily.svg"
  alt="Lily, thinking" width="96" height="96"
/>`;

const SERVER = `import { toSvg } from "botkin";

export function GET() {
  return new Response(toSvg("Lily", "thinking"), {
    headers: { "Content-Type": "image/svg+xml" },
  });
}`;

const COPIED = `import CrittersBot from "./CrittersBot";

<CrittersBot name="Lily" state="thinking" size={96} />`;

const CHAT = `"use client";
import { useChat } from "@ai-sdk/react";
import { Bot } from "botkin";

const STATE = {
  ready: "idle",
  submitted: "thinking",
  streaming: "speaking",
  error: "error",
} as const;

export function Assistant() {
  const { status } = useChat();
  return <Bot name="Lily" state={STATE[status]} />;
}`;

const FETCH = `"use client";
import { useState } from "react";
import { Bot, type BotState } from "botkin";

export function Ask() {
  const [state, setState] = useState<BotState>("idle");

  async function ask() {
    setState("thinking");
    try {
      const reply = await fetch("/api/ask", { method: "POST" });
      setState(reply.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  }

  return (
    <button onClick={ask}>
      <Bot name="Lily" state={state} size={48} /> Ask
    </button>
  );
}`;

const IMAGE = `<img
  src="https://your-site.example/avatars/critters/lily.svg?state=thinking"
  alt="Lily, thinking" width="96" height="96"
/>`;

const HIDDEN = `<Bot name="Lily" state="thinking" label="" />`;

const CONFIG = `<Bot
  config={{ body: "frog", eyes: "wide", extra: "hat", color: "#f7a8b8", accent: "#c92f5a" }}
  state="idle"
/>`;

async function Code({ children, lang = "tsx" }: { children: string; lang?: "tsx" | "bash" }) {
  return <CodeBlock html={await highlight(children, lang)} copy />;
}

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="scroll" tabIndex={0} role="region" aria-label={`${head[0]} table`}>
      <table>
        <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

const words = (list: readonly string[]) => list.map((w, i) => <span key={w}>{i > 0 && ", "}<code>{w}</code></span>);
const Bodies = ({ list }: { list: readonly BotConfig["body"][] }) => (
  <ul className="bodies">{list.map((body) => <li key={body}><FlatBot still config={{ ...base, body, color: "#f4f6fa", accent: "#ffc928" }} />{body}</li>)}</ul>
);

export default function Docs() {
  return (
    <div className="landing">
      <header className="masthead">
        <Link href="/" className="wordmark">Botkin</Link>
        <nav aria-label="Main">
          <Link className="quiet" href="/#collections">Collections</Link>
          <Link className="quiet keep" href="/docs" aria-current="page">Docs</Link>
        </nav>
        <Link href="/studio" className="primary cta">Open studio</Link>
      </header>

      <div className="docs">
        <nav className="toc" aria-label="On this page">
          {SECTIONS.map(([id, title]) => <a key={id} className="quiet" href={`#${id}`}>{title}</a>)}
        </nav>

        <main>
          <h1>Docs</h1>
          <p className="lead">Put an animated bot in your React app and show what your agent is doing.</p>

          <section id="start">
            <h2>Quick start</h2>
            <h3>Install</h3>
            <Code lang="bash">npm i botkin</Code>
            <p>This brings everything: flat bots, 3D bots and picture files. It works with React 18 or newer.</p>
            <h3>Render a bot</h3>
            <p>Choose one of {CAST.length} by name. Your editor completes the names, and they are listed on the <Link href="/#collections">collection pages</Link>.</p>
            <Code>{USE}</Code>
            <p>In Next.js you can render it from a server component.</p>
            <h3>Or use the 3D version</h3>
            <p>Change the import. The props are the same.</p>
            <Code>{`import { Bot } from "botkin/3d";`}</Code>
            <p>Use flat for chat bubbles, lists and anything under about 64 pixels. Use 3D for one large bot, such as a welcome screen.</p>
          </section>

          <section id="props">
            <h2>Props</h2>
            <Table head={["Prop", "Type", "Default", "What it does"]} rows={[
              [<code key="p">name</code>, "string", "", "Which bot to show. Pass this or config."],
              [<code key="p">config</code>, "object", "", <a key="c" href="#customise">Your own bot</a>],
              [<code key="p">state</code>, <a key="t" href="#states">state</a>, <code key="d">&quot;idle&quot;</code>, "What the bot is doing. Changes blend smoothly."],
              [<code key="p">size</code>, "number", <code key="d">96</code>, "Width and height in pixels."],
              [<code key="p">follow</code>, "boolean", <code key="d">true</code>, "The head and eyes follow the pointer."],
              [<code key="p">offset</code>, "number", <code key="d">0</code>, "Seconds to shift the loop, so several bots do not move in unison."],
              [<code key="p">label</code>, "string", "Name and state", "Text for screen readers."],
              [<code key="p">className</code>, "string", "", "Added to the wrapper."],
            ]} />
            <p>The background is transparent, so the bot sits on whatever is behind it.</p>
          </section>

          <section id="data">
            <h2>Lists and data</h2>
            <p>The package also exports its data, for example to build an avatar picker.</p>
            <Table head={["Export", "What it is"]} rows={[
              [<code key="e">collections</code>, "The five collections, each with a slug, a name and its bot names."],
              [<code key="e">bots</code>, "The config of every bot, by name."],
              [<code key="e">states</code>, "The seven state names."],
              [<code key="e">toSvg(bot, state, size)</code>, "A still picture as SVG markup. Takes a name or a config."],
              [<code key="e">BotName, BotState, BotConfig, BotProps</code>, "TypeScript types."],
            ]} />
            <Code>{LIST}</Code>
            <p><code>toSvg</code> also runs on a server, so you can serve pictures from your own route.</p>
            <Code>{SERVER}</Code>
          </section>

          <section id="ways">
            <h2>Without the package</h2>
            <p>You can also take the files and own them. No package is involved.</p>
            <Table head={["Format", "Moves", "Where to get it"]} rows={[
              ["Collection component", "Yes", `The react folder in a collection ZIP. One file with all ${COLLECTIONS[0].bots.length} bots.`],
              ["Single component", "Yes", "The TSX button in the studio."],
              ["SVG", "No", "The ZIP, an image link or the SVG button."],
              ["PNG", "No", "The PNG button. 1024 pixels with a transparent background."],
              ["Video", "Yes", `The studio. One ${LOOP} second loop at 720 pixels, MP4 or WebM depending on your browser.`],
            ]} />
            <p>Copied components take <code>state</code>, <code>size</code> and <code>follow</code>. Collection components also take <code>name</code>. The 3D files need <code>three</code> and <code>@types/three</code>.</p>
            <Code>{COPIED}</Code>
          </section>

          <section id="states">
            <h2>States</h2>
            <p>Each state is a loop of {LOOP} seconds that ends where it began.</p>
            <ul className="state-list">
              {STATES.map((s) => (
                <li key={s}>
                  <FlatBot config={CAST.find((b) => b.name === "Lily")!.config} state={s} label={`Lily, ${STATE_COPY[s].label}`} />
                  <div><code>{s}</code><p>{WHEN[s]}</p></div>
                </li>
              ))}
            </ul>
          </section>

          <section id="agent">
            <h2>Connect your agent</h2>
            <h3>With the AI SDK</h3>
            <p>Map the chat status to a bot state.</p>
            <Code>{CHAT}</Code>
            <h3>With your own request</h3>
            <p>Set the state as the request moves along.</p>
            <Code>{FETCH}</Code>
          </section>

          <section id="images">
            <h2>Images</h2>
            <p>Every bot is also a still SVG in each state. Use pictures where React does not run, such as a README or a static page.</p>
            <h3>From the package</h3>
            <p>The files are at <code>{"images/<state>/<name>.svg"}</code>. In Next.js, import one and use its <code>src</code>. In Vite, the import is the address itself.</p>
            <Code>{FILE}</Code>
            <p>Or copy all {CAST.length * STATES.length} into your public folder.</p>
            <Code lang="bash">cp -r node_modules/botkin/images public/bots</Code>
            <h3>From a CDN</h3>
            <p>Every npm package is served by jsDelivr, so this works on any page with nothing installed.</p>
            <Code>{CDN}</Code>
            <h3>As a download</h3>
            <p>Each <Link href="/#collections">collection page</Link> has a ZIP with every state, and SVG and PNG buttons for a single bot.</p>
            <h3>From this site</h3>
            <p>Every bot in a collection has a still SVG at a fixed address. Add <code>?state=</code> for any state other than idle.</p>
            <Code lang="bash">{"/avatars/<collection>/<name>.svg?state=<state>"}</Code>
            <Code>{IMAGE}</Code>
            <ul>
              <li>Write the collection and the name in lower case.</li>
              <li>An unknown collection, name or state returns 404.</li>
              <li>Any site may load the images, and browsers keep them for a day.</li>
              <li>Links work for other people only when this site is hosted publicly.</li>
            </ul>
          </section>

          <section id="customise">
            <h2>Change a bot</h2>
            <p>Pass a <code>config</code> instead of a <code>name</code>. Anything you leave out gets a default.</p>
            <Code>{CONFIG}</Code>
            <Table head={["Option", "Values"]} rows={[
              [<code key="o">eyes</code>, words(EYES)],
              [<code key="o">mouth</code>, words(MOUTHS)],
              [<code key="o">extra</code>, words(EXTRAS)],
              [<code key="o">finish</code>, <>{words(FINISHES)}. Shows only in 3D.</>],
              [<code key="o">color</code>, "The body, as a six digit hex colour."],
              [<code key="o">accent</code>, "Ears, feet, accessories and other details, as hex."],
              [<code key="o">ink</code>, "Eyes and mouth, as hex. Use a light one on a dark body."],
              [<code key="o">eyeSize</code>, "A multiplier. The studio allows 0.6 to 1.5."],
              [<code key="o">eyeGap</code>, "A multiplier. The studio allows 0.6 to 1.5."],
            ]} />
            <p>To design by eye, use the <Link href="/studio">studio</Link>. Its Copy code button gives you the finished <code>Bot</code> with its <code>config</code>.</p>
            <p>To change an existing bot, spread it: <code>{"config={{ ...bots.Lily, extra: \"hat\" }}"}</code>.</p>
            <p>Colours are written into SVG markup as they are. If they come from your users, check that each one is a hex colour first.</p>
            <h3>Smooth bodies</h3>
            <Bodies list={BODIES} />
            <h3>Pixel bodies</h3>
            <Bodies list={PIXEL_BODIES} />
          </section>

          <section id="access">
            <h2>Accessibility</h2>
            <ul>
              <li>A bot is announced as an image named after the bot and its state, such as &ldquo;Lily, thinking&rdquo;.</li>
              <li>A state change is not announced by itself. If it matters, say it in text as well.</li>
              <li>With reduced motion turned on, the bot holds one still pose for each state.</li>
            </ul>
            <p>If the text next to the bot already says the same thing, hide the bot from screen readers with an empty label.</p>
            <Code>{HIDDEN}</Code>
          </section>

          <section id="speed">
            <h2>Performance</h2>
            <ul>
              <li>Show one 3D bot at a time where you can. Each one uses a WebGL context, and browsers allow about 16 on a page.</li>
              <li>For lists, use the flat bot or image links.</li>
              <li>Bots stop drawing while they are off screen.</li>
              <li>Three.js is large. Load <code>botkin/3d</code> only when you need it, for example with <code>React.lazy</code>.</li>
            </ul>
          </section>

          <section id="trouble">
            <h2>Troubleshooting</h2>
            <h3>The 3D bot is blank</h3>
            <p>The page probably has too many 3D bots. Use the flat one in lists. Where WebGL is turned off, the package draws the flat bot by itself, but a copied 3D file stays empty.</p>
            <h3>Cannot find module &ldquo;three&rdquo;</h3>
            <p>You are using a copied 3D file. Install <code>three</code> and <code>@types/three</code>. The package brings its own.</p>
            <h3>There is no bot called &ldquo;lily&rdquo;</h3>
            <p>Names start with a capital letter: <code>Lily</code>.</p>
            <h3>next/image refuses the SVG</h3>
            <p>Next.js does not optimise SVG by default. Use a plain <code>img</code> tag or set <code>unoptimized</code>.</p>
            <h3>The bot is hard to see</h3>
            <p>Its colour is close to your background. Put it on a tile of another colour, or change <code>color</code> in the studio.</p>
          </section>

          <section id="licence">
            <h2>Licence</h2>
            <p>The bots, the pictures and the code are under the MIT licence. You may use and change them in your own projects, paid ones included.</p>
            <p>If you pass on the files themselves, such as in a template or a library, include the licence text. It is in the package and in every ZIP.</p>
          </section>
        </main>
      </div>
    </div>
  );
}
