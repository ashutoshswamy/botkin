import Link from "next/link";
import { CodeBlock } from "@/components/code-block";
import { Compare, Greeter, Sleepers, States } from "@/components/landing";
import { AVATAR_PAGE, CAST, COLLECTIONS, toHash } from "@/lib/cast";
import { FlatBot } from "@/lib/flat-bot";
import { highlight } from "@/lib/highlight";
import { SITE } from "@/lib/site";

const SNIPPET = `import { useChat } from "@ai-sdk/react";
import { Bot } from "botkin";

const STATE = {
  ready: "idle",
  submitted: "thinking",
  streaming: "speaking",
  error: "error",
} as const;

export function Assistant() {
  const { status } = useChat();
  return <Bot name="Pip" state={STATE[status]} />;
}`;

const ABOUT = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Botkin",
  url: SITE,
  image: `${SITE}/opengraph-image.png`,
  description: `${CAST.length} animated bot avatars for React, in 3D and flat.`,
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Any",
  license: "https://opensource.org/license/mit",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

const FORMATS = [
  ["React component", "All 250 bots, in 3D and flat, from one install."],
  ["SVG", "Every bot in every state, in the package or as a ZIP."],
  ["PNG", "1024 pixels with a transparent background."],
  ["Video", "A six second loop for posts and slides."],
];

export default async function Home() {
  return (
    <div className="landing">
      <header className="masthead">
        <Link href="/" className="wordmark">Botkin</Link>
        <nav aria-label="Page">
          <a className="quiet" href="#collections">Collections</a>
          <a className="quiet" href="#states">States</a>
          <a className="quiet" href="#code">Code</a>
          <Link className="quiet keep" href="/docs">Docs</Link>
        </nav>
        <Link href="/studio" className="primary cta">Open studio</Link>
      </header>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ABOUT) }} />
      <main>
        <section className="hero page">
          <div className="pitch">
            <h1>Give your bot a face</h1>
            <p>Pick one of {CAST.length} animated characters or design your own. It listens, thinks and talks along with your agent.</p>
            <div className="actions">
              <Link href="/studio" className="primary cta">Open studio</Link>
              <a href="#collections" className="outline cta">See collections</a>
            </div>
          </div>
          <div className="lineup">
            {COLLECTIONS.map((c, i) => <Greeter key={c.name} bot={c.bots[0]} index={i} />)}
          </div>
        </section>

        <section id="collections" className="cast-list">
          <h2>Five collections of fifty</h2>
          <p className="lead">Download a whole collection, or open one bot in the studio and change whatever you like.</p>
          {COLLECTIONS.map((c, row) => (
            <div key={c.name} className="collection">
              <div>
                <h3><Link href={`/collections/${c.slug}`}>{c.name}</Link></h3>
                <p>{c.line}</p>
                <Link href={`/collections/${c.slug}`} className="see" aria-label={`See all ${c.bots.length} ${c.name}`}>See all {c.bots.length}</Link>
              </div>
              <ul>
                {c.bots.slice(0, 8).map((b, i) => (
                  <li key={b.name}>
                    <Link href={`/studio#${toHash(b)}`} prefetch={false}>
                      <span style={{ background: AVATAR_PAGE }}><FlatBot config={b.config} offset={row * 1.3 + i * 0.7} /></span>
                      {b.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section id="states"><States /></section>

        <section className="compare"><Compare /></section>

        <section id="code" className="code">
          <h2>Add it to your app</h2>
          <p className="lead">Install the package, choose a bot and pass it a state. This example uses the AI SDK&apos;s chat status.</p>
          <Link href="/docs" className="see">Read the docs</Link>
          <div className="code-body">
            <div className="grid gap-3">
              <CodeBlock html={await highlight("npm i botkin", "bash", "Install command")} copy />
              <CodeBlock html={await highlight(SNIPPET, "tsx", "Example usage")} copy />
            </div>
            <dl>
              {FORMATS.map(([name, line]) => <div key={name}><dt>{name}</dt><dd>{line}</dd></div>)}
            </dl>
          </div>
        </section>

        <Sleepers />
      </main>

      <footer>
        <p>Botkin runs in your browser. There is no account to create. The bots and the code are free to use under the MIT licence.</p>
      </footer>
    </div>
  );
}
