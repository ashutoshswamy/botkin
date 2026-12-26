import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CollectionStage } from "@/components/collection";
import { AVATAR_PAGE, COLLECTIONS } from "@/lib/cast";
import { FlatBot } from "@/lib/flat-bot";
import { packageSnippets } from "@/lib/highlight";

const find = async (params: PageProps<"/collections/[slug]">["params"]) => {
  const { slug } = await params;
  return COLLECTIONS.find((c) => c.slug === slug) ?? notFound();
};

// Every collection is prerendered, so there is nothing to stream behind a placeholder.
export const instant = false;
export const generateStaticParams = () => COLLECTIONS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const { name, line, bots } = await find(params);
  return { title: `${name} collection | Botkin`, description: `${line} ${bots.length} animated bot avatars, from npm as React components or as SVG downloads.` };
}

export default async function CollectionPage({ params }: PageProps<"/collections/[slug]">) {
  const collection = await find(params);
  return (
    <div className="landing">
      <header className="masthead">
        <Link href="/" className="wordmark">Botkin</Link>
        <nav aria-label="Collections">
          {COLLECTIONS.map((c) => (
            <Link key={c.slug} className="quiet" href={`/collections/${c.slug}`} aria-current={c === collection ? "page" : undefined}>{c.name}</Link>
          ))}
          <Link className="quiet keep" href="/docs">Docs</Link>
        </nav>
        <Link href="/studio" className="primary cta">Open studio</Link>
      </header>

      <main>
        <CollectionStage key={collection.slug} collection={collection} snippets={await packageSnippets()} />

        <section className="more">
          <h2>More collections</h2>
          <ul>
            {COLLECTIONS.filter((c) => c !== collection).map((c) => (
              <li key={c.slug}>
                <Link href={`/collections/${c.slug}`} style={{ background: AVATAR_PAGE }}>
                  <strong>{c.name}</strong>
                  <span>{c.bots.slice(0, 4).map((b, i) => <FlatBot key={b.name} config={b.config} offset={i * 0.7} />)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
