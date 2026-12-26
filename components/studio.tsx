"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowCounterClockwiseIcon, CheckIcon, CopyIcon, LinkSimpleIcon, ShuffleIcon } from "@phosphor-icons/react";
import { CodeBlock } from "@/components/code-block";
import type { Snippets } from "@/lib/highlight";
import { BODIES, EXTRAS, EYES, FINISHES, MOUTHS, PIXEL_BODIES, STATES, type BotConfig, type BotState } from "@/lib/bot";
import { AVATAR_PAGE, CAST, COLLECTIONS, cleanName, componentName, componentSource, fromHash, inPackage, packagePath, pageFor, STATE_COPY, svgSource, tileFor, toHash, usage, type Bot, type Sources } from "@/lib/cast";
import { download, png, video, type Mode } from "@/lib/export";
import { FlatBot } from "@/lib/flat-bot";

const Bot3D = dynamic(() => import("@/lib/bot-3d").then((m) => m.Bot3D), { ssr: false });

const COLORS = ["#2b63d9", "#7cc4f5", "#2f9e58", "#ffc928", "#ec6f24", "#e5382c", "#f7a8b8", "#8a93a6", "#f4f6fa", "#14161f"];
const NAMES = ["Bobbin", "Juno", "Pico", "Marble", "Tofu", "Kit", "Button", "Moss", "Ziggy", "Plum", "Hopper", "Noodle"];
const any = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

export function Studio({ sources, snippets }: { sources: Sources; snippets: Snippets }) {
  const [bot, setBot] = useState<Bot>(CAST[0]);
  const [past, setPast] = useState<Bot[]>([]);
  const [state, setState] = useState<BotState>("idle");
  const [mode, setMode] = useState<Mode>("3d");
  const [noWebGL, setNoWebGL] = useState(false);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [recording, setRecording] = useState(0);
  const [shelf, setShelf] = useState<string | null>(null);
  const loaded = useRef(false);
  const { name, config } = bot;
  const shown = noWebGL ? "flat" : mode;
  const { page, text } = pageFor(state, config.color);

  // Until you choose a shelf, show the one this bot came from.
  const collection = COLLECTIONS.find((c) => (shelf ? c.slug === shelf : c.bots.some((b) => b.name === name))) ?? COLLECTIONS[0];

  const set = (patch: Partial<BotConfig>) => setBot((b) => ({ ...b, config: { ...b.config, ...patch } }));
  const replace = (next: Bot) => { setPast((p) => [...p.slice(-19), bot]); setBot(next); };

  // The address bar holds the bot, so any URL is a share link.
  useEffect(() => {
    const read = () => { const b = fromHash(location.hash); if (b) setBot(b); };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);
  useEffect(() => {
    if (!loaded.current) { loaded.current = true; return; }
    const id = setTimeout(() => history.replaceState(null, "", `#${toHash(bot)}`), 250);
    return () => clearTimeout(id);
  }, [bot]);
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(null), note.bad ? 6000 : 2200);
    return () => clearTimeout(id);
  }, [note]);

  const attempt = async (done: string, job: () => Promise<unknown> | void) => {
    try { await job(); setNote({ text: done }); }
    catch (e) { setNote({ text: e instanceof Error ? `${e.message}. Try another format.` : "That did not work. Try again.", bad: true }); }
  };
  const code = () => componentSource(bot, shown, sources);
  const file = componentName(name || "My");
  const slug = `${name.trim().toLowerCase().replace(/ +/g, "-") || "bot"}-${state}`;

  const shuffle = () => replace({
    name: any(NAMES),
    config: {
      body: any([...BODIES, ...PIXEL_BODIES]), eyes: any(EYES.slice(0, -1)), mouth: any(MOUTHS), extra: any(EXTRAS), finish: any(FINISHES),
      ...(() => { const [color, accent] = [...COLORS.slice(0, 9)].sort(() => Math.random() - 0.5); return { color, accent }; })(),
      ink: "#14161f", eyeSize: 0.85 + Math.round(Math.random() * 8) / 20, eyeGap: 0.85 + Math.round(Math.random() * 6) / 20,
    },
  });

  return (
    <div className="shell">
      <header className="bar">
        <h1><Link href="/">Botkin</Link></h1>
        <div className="flex items-center gap-1">
          {past.length > 0 && (
            <button className="quiet" onClick={() => { setBot(past[past.length - 1]); setPast(past.slice(0, -1)); }}>
              <ArrowCounterClockwiseIcon size={18} weight="bold" /> <span>Undo</span>
            </button>
          )}
          <Link className="quiet" href="/docs">Docs</Link>
          <button className="quiet" onClick={shuffle}><ShuffleIcon size={18} weight="bold" /> <span>Shuffle</span></button>
          <button className="quiet" onClick={() => attempt("Link copied", () => navigator.clipboard.writeText(`${location.origin}${location.pathname}#${toHash(bot)}`))}>
            <LinkSimpleIcon size={18} weight="bold" /> <span>Copy link</span>
          </button>
        </div>
      </header>

      <nav className="cast" aria-label="Starter bots">
        <select value={collection.slug} onChange={(e) => setShelf(e.target.value)} aria-label="Collection">
          {COLLECTIONS.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        {collection.bots.map((b, i) => (
          <button key={b.name} onClick={() => { setShelf(collection.slug); replace(b); }} aria-pressed={b.name === name && b.config.body === config.body}>
            <span className="chip" style={{ background: AVATAR_PAGE }}><FlatBot config={b.config} offset={i * 0.7} /></span>
            {b.name}
          </button>
        ))}
      </nav>

      <main className="stage" style={{ "--page": page, "--on-page": text } as React.CSSProperties}>
        <Page key={state} color={page} />
        <fieldset className="switch">
          <legend className="sr-only">Rendering</legend>
          {(["3d", "flat"] as const).map((m) => (
            <label key={m}>
              <input type="radio" name="mode" checked={shown === m} disabled={m === "3d" && noWebGL} onChange={() => setMode(m)} />
              <span>{m === "3d" ? "3D" : "Flat"}</span>
            </label>
          ))}
        </fieldset>
        {noWebGL && <p className="absolute top-20 left-6 text-sm">3D needs WebGL, which this browser has turned off.</p>}

        <div className="actor">
          {shown === "3d"
            ? <Bot3D config={config} state={state} follow label={`${name}, ${state}`} className="size-full" onUnavailable={() => setNoWebGL(true)} />
            : <FlatBot config={config} state={state} follow label={`${name}, ${state}`} className="size-full" />}
        </div>

        <p className="caption" aria-live="polite"><strong>{name || "Your bot"}</strong> {STATE_COPY[state].line}</p>

        <fieldset className="states">
          <legend className="sr-only">State</legend>
          {STATES.map((s) => (
            <label key={s}>
              <input type="radio" name="state" checked={s === state} onChange={() => setState(s)} />
              <span className="tile">
                <FlatBot config={config} state={s} />
                {STATE_COPY[s].label}
              </span>
            </label>
          ))}
        </fieldset>
      </main>

      <aside className="panel" aria-label="Design">
        <div className="controls" style={{ "--tile": tileFor(config.color) } as React.CSSProperties}>
          <label className="block">
            <span className="field-name">Name</span>
            <input className="text" value={name} maxLength={16} spellCheck={false} autoComplete="off"
              onChange={(e) => setBot({ ...bot, name: cleanName(e.target.value) })} />
          </label>

          <Shapes label="Body" name="body" options={BODIES} value={config.body} config={config} onChange={(body) => set({ body })} />
          <Shapes label="Pixel body" name="body" options={PIXEL_BODIES} value={config.body} config={config} onChange={(body) => set({ body })} />
          <Shapes label="Eyes" name="eyes" options={EYES} value={config.eyes} config={config} onChange={(eyes) => set({ eyes })} />
          {config.eyes !== "none" && (
            <div className="grid grid-cols-2 gap-5">
              <Range label="Eye size" value={config.eyeSize} onChange={(eyeSize) => set({ eyeSize })} />
              <Range label="Eye spacing" value={config.eyeGap} onChange={(eyeGap) => set({ eyeGap })} />
            </div>
          )}
          <Words label="Mouth" name="mouth" options={MOUTHS} value={config.mouth} onChange={(mouth) => set({ mouth })} />
          <Shapes label="Wearing" name="extra" options={EXTRAS} value={config.extra} config={config} onChange={(extra) => set({ extra })} />
          <Color label="Body colour" value={config.color} onChange={(color) => set({ color })} />
          <Color label="Second colour" value={config.accent} onChange={(accent) => set({ accent })} />
          <Color label="Eye colour" value={config.ink} onChange={(ink) => set({ ink })} />
          {shown === "3d" && <Words label="Finish" name="finish" options={FINISHES} value={config.finish} onChange={(finish) => set({ finish })} />}
        </div>

        <section className="export" aria-label="Export">
          <CodeBlock html={snippets.install + (inPackage(bot) ? snippets.named : snippets.custom)} fill={{ FROM: packagePath(shown), STATE: state, NAME: name }} />
          <button className="primary" onClick={() => attempt("Code copied", () => navigator.clipboard.writeText(usage(bot, shown, state)))}>
            {note?.text === "Code copied" ? <CheckIcon size={18} weight="bold" /> : <CopyIcon size={18} weight="bold" />}
            Copy {shown === "3d" ? "3D" : "flat"} code
          </button>
          <div className="grid grid-cols-4 gap-2">
            <button className="secondary" onClick={() => attempt(`${file}.tsx saved`, () => download(code(), `${file}.tsx`))}>TSX</button>
            <button className="secondary" onClick={() => attempt("SVG saved", () => download(svgSource(config, state), `${slug}.svg`, "image/svg+xml"))}>SVG</button>
            <button className="secondary" onClick={() => attempt("PNG saved", async () => download(await png(config, state, shown), `${slug}.png`))}>PNG</button>
            <button className="secondary" disabled={recording > 0} onClick={() => attempt("Video saved", async () => {
              setRecording(6);
              try { const v = await video(config, state, shown, page, setRecording); download(v.blob, `${slug}.${v.ext}`); }
              finally { setRecording(0); }
            })}>{recording ? `${recording}s left` : "Video"}</button>
          </div>
          <p className="note" role="status" data-bad={note?.bad}>{note?.text}</p>
        </section>
      </aside>
    </div>
  );
}

/** The page colour floods out from behind the bot, over the page before it. */
function Page({ color }: { color: string }) {
  return <div className="flood" style={{ background: color }} />;
}

const title = (s: string) => s[0].toUpperCase() + s.slice(1);

type Choice<T> = { label: string; name: string; options: readonly T[]; value: string; onChange: (v: T) => void };

/** Options drawn on your own bot, so you see the result before choosing it. */
function Shapes<T extends string>({ label, name, options, value, config, onChange }: Choice<T> & { config: BotConfig }) {
  const looks = useMemo(() => options.map((o) => ({ ...config, [name]: o }) as BotConfig), [options, config, name]);
  return (
    <fieldset>
      <legend className="field-name">{label}</legend>
      <div className="shapes">
        {options.map((o, i) => (
          <label key={o} title={title(o)}>
            <input type="radio" name={name} checked={o === value} onChange={() => onChange(o)} aria-label={title(o)} />
            <span><FlatBot config={looks[i]} still /></span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Words<T extends string>({ label, name, options, value, onChange }: Choice<T>) {
  return (
    <fieldset>
      <legend className="field-name">{label}</legend>
      <div className="words">
        {options.map((o) => (
          <label key={o}>
            <input type="radio" name={name} checked={o === value} onChange={() => onChange(o)} />
            <span>{title(o)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Range({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="field-name">{label}</span>
      <input type="range" min={0.6} max={1.5} step={0.05} value={value} onChange={(e) => onChange(+e.target.value)} />
    </label>
  );
}

function Color({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="field-name">{label}</legend>
      <div className="colors">
        {COLORS.map((c) => (
          <button key={c} style={{ background: c }} aria-label={c} aria-pressed={c === value} onClick={() => onChange(c)} />
        ))}
        <input type="color" value={value} aria-label={`${label}, custom`} onChange={(e) => onChange(e.target.value)} />
      </div>
    </fieldset>
  );
}
