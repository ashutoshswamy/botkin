"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { STATES, type BotState } from "@/lib/bot";
import { CAST, COLLECTIONS, pageFor, STATE_COPY, toHash, type Bot } from "@/lib/cast";
import type { Bot3DProps } from "@/lib/bot-3d";
import { FlatBot, type BotProps } from "@/lib/flat-bot";

const named = (name: string) => CAST.find((b) => b.name === name)!;

/** Flat until 3D has loaded, which starts when it is nearly on screen. Stays flat where WebGL is off. */
export function Solid(props: BotProps) {
  const host = useRef<HTMLDivElement>(null);
  const [Bot3D, setBot3D] = useState<ComponentType<Bot3DProps> | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const near = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return;
      near.disconnect();
      import("@/lib/bot-3d").then((m) => setBot3D(() => m.Bot3D), () => {});
    }, { rootMargin: "300px" });
    near.observe(host.current!);
    return () => near.disconnect();
  }, []);
  return (
    <div ref={host} className="solid">
      {Bot3D && !failed ? <Bot3D {...props} onUnavailable={() => setFailed(true)} /> : <FlatBot {...props} />}
    </div>
  );
}

/** Watches the pointer, and hops when you reach it. */
export function Greeter({ bot, index }: { bot: Bot; index: number }) {
  const [state, setState] = useState<BotState>("idle");
  const greet = () => setState("done"), rest = () => setState("idle");
  return (
    <Link href={`/studio#${toHash(bot)}`} prefetch={false} aria-label={`Open ${bot.name} in the studio`} style={{ "--i": index } as React.CSSProperties}
      onPointerEnter={greet} onPointerLeave={rest} onFocus={greet} onBlur={rest}>
      <Solid config={bot.config} state={state} follow />
    </Link>
  );
}

export function States() {
  const [state, setState] = useState<BotState>("thinking");
  const { name, config } = CAST[0];
  const { page, text } = pageFor(state, config.color);
  return (
    <div className="states-page page" style={{ "--page": page, "--on-page": text } as React.CSSProperties}>
      <div key={state} className="flood" style={{ background: page }} />
      <div>
        <h2>It shows what your agent is doing</h2>
        <fieldset>
          <legend className="sr-only">State</legend>
          {STATES.map((s) => (
            <label key={s}>
              <input type="radio" name="state" checked={s === state} onChange={() => setState(s)} />
              <span>{STATE_COPY[s].label}</span>
            </label>
          ))}
        </fieldset>
      </div>
      <div className="actor-side">
        <Solid config={config} state={state} follow label={`${name}, ${state}`} />
        <p aria-live="polite"><strong>{name}</strong> {STATE_COPY[state].line}</p>
      </div>
    </div>
  );
}

/** Both renderers read the same clock, so the two halves move as one bot. */
export function Compare() {
  const [split, setSplit] = useState(50);
  const { config } = named("Inky");
  return (
    <>
      <div className="split" style={{ "--split": `${split}%` } as React.CSSProperties}>
        <div className="half-solid"><Solid config={config} /></div>
        <div className="half-flat"><FlatBot config={config} /></div>
      </div>
      <div>
        <h2>One bot, in 3D and flat</h2>
        <p className="lead">Same character, same movement. Use 3D for a big welcome and flat for a 32 pixel chat bubble.</p>
        <label>
          <span className="ends"><span>Flat</span><span>3D</span></span>
          <input type="range" min={0} max={100} value={split} aria-label="How much of the bot is shown in 3D" onChange={(e) => setSplit(+e.target.value)} />
        </label>
      </div>
    </>
  );
}

/** One more from each collection, asleep until you come close to the button. */
export function Sleepers() {
  const [awake, setAwake] = useState(false);
  const wake = () => setAwake(true), sleep = () => setAwake(false);
  return (
    <section className="sleepers page">
      <h2>Wake one up</h2>
      <Link href="/studio" className="primary cta" onPointerEnter={wake} onPointerLeave={sleep} onFocus={wake} onBlur={sleep}>Open studio</Link>
      <div className="lineup" aria-hidden>
        {COLLECTIONS.map((f, i) => <FlatBot key={f.name} config={f.bots[1].config} state={awake ? "done" : "asleep"} offset={i * 0.35} />)}
      </div>
    </section>
  );
}
