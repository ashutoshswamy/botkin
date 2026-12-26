"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CodeIcon, DownloadSimpleIcon, LinkSimpleIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { CodeBlock } from "@/components/code-block";
import { Solid } from "@/components/landing";
import { STATES, type BotState } from "@/lib/bot";
import { AVATAR_PAGE, packagePath, STATE_COPY, svgSource, toHash, usage, type Bot, type Collection } from "@/lib/cast";
import { download, png, type Mode } from "@/lib/export";
import { FlatBot } from "@/lib/flat-bot";
import type { Snippets } from "@/lib/highlight";

/** Pick a bot, see it big, take it. Or take the whole collection. */
export function CollectionStage({ collection, snippets }: { collection: Collection; snippets: Snippets }) {
  const { name, slug, line, bots } = collection;
  const [bot, setBot] = useState<Bot>(bots[0]);
  const [state, setState] = useState<BotState>("idle");
  const [mode, setMode] = useState<Mode>("3d");
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const file = `${bot.name.toLowerCase()}-${state}`;
  const picture = `${bot.name.toLowerCase()}.svg${state === "idle" ? "" : `?state=${state}`}`;

  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(null), note.bad ? 6000 : 2600);
    return () => clearTimeout(id);
  }, [note]);

  const attempt = async (done: string, job: () => Promise<unknown> | void) => {
    try { await job(); setNote({ text: done }); }
    catch { setNote({ text: "Your browser blocked that. Allow it and try again.", bad: true }); }
  };
  const copy = (content: string) => navigator.clipboard.writeText(content);

  return (
    <section className="collection-stage">
      <h1>{name}</h1>
      <p className="lead">{line} {bots.length} avatars, each in seven states.</p>
      <div className="actions">
        <a className="primary cta" href={`/collections/${slug}/download`} download><DownloadSimpleIcon size={18} weight="bold" /> Download all {bots.length}</a>
        <a className="outline cta" href="#use">How to use them</a>
      </div>

      <div className="picker">
        <div className="spotlight page">
          {mode === "3d"
            ? <Solid config={bot.config} state={state} follow label={`${bot.name}, ${state}`} />
            : <FlatBot config={bot.config} state={state} follow label={`${bot.name}, ${state}`} className="solid" />}
          <div className="spot-side">
            <h2 aria-live="polite">{bot.name}</h2>
            <button className="primary" onClick={() => attempt("Code copied", () => copy(usage(bot, mode, state)))}><CodeIcon size={18} weight="bold" /> Copy code</button>
            <div className="spot-more">
              <button className="outline" onClick={() => attempt("Image link copied", () => copy(`${location.origin}/avatars/${slug}/${picture}`))}><LinkSimpleIcon size={18} weight="bold" /> Copy image link</button>
              <button className="outline" onClick={() => attempt("SVG saved", () => download(svgSource(bot.config, state), `${file}.svg`, "image/svg+xml"))}>SVG</button>
              <button className="outline" onClick={() => attempt("PNG saved", async () => download(await png(bot.config, state, mode), `${file}.png`))}>PNG</button>
            </div>
            <Link className="quiet" href={`/studio#${toHash(bot)}`}><PencilSimpleIcon size={18} weight="bold" /> Edit in studio</Link>
            <p className="spot-note" role="status">{note?.text}</p>
          </div>
        </div>

        <div>
          <div className="toolbar">
            <fieldset className="words">
              <legend className="sr-only">State</legend>
              {STATES.map((s) => (
                <label key={s}>
                  <input type="radio" name="state" checked={s === state} onChange={() => setState(s)} />
                  <span>{STATE_COPY[s].label}</span>
                </label>
              ))}
            </fieldset>
            <fieldset className="words">
              <legend className="sr-only">Rendering</legend>
              {(["3d", "flat"] as const).map((m) => (
                <label key={m}>
                  <input type="radio" name="mode" checked={m === mode} onChange={() => setMode(m)} />
                  <span>{m === "3d" ? "3D" : "Flat"}</span>
                </label>
              ))}
            </fieldset>
          </div>
          <ul className="set">
            {bots.map((b, i) => (
              <li key={b.name}>
                <button aria-pressed={b === bot} onClick={() => setBot(b)}>
                  <span style={{ background: AVATAR_PAGE }}><FlatBot config={b.config} state={state} offset={i * 0.7} /></span>
                  {b.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="take" id="use">
        <h2>Use them in your project</h2>
        <div className="ways">
          <div>
            <h3>As a component</h3>
            <p>Animated and aware of state. One install brings every bot, in 3D and flat, and you choose by name.</p>
            <CodeBlock html={snippets.install} copy />
            <CodeBlock html={snippets.named} fill={{ FROM: packagePath(mode), NAME: bot.name, STATE: state }} copy />
          </div>
          <div>
            <h3>As pictures</h3>
            <p>The package has an SVG of every bot in every state. This import is for Next.js.</p>
            <CodeBlock html={snippets.image} fill={{ NAME: bot.name, STATE: state, FILE: bot.name.toLowerCase() }} copy />
            <p>Not using npm? The <a href={`/collections/${slug}/download`} download>ZIP</a> has the same pictures and two components you can paste in.</p>
            <Link className="see" href="/docs">Read the docs</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
