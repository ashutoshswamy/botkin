import { COLLECTIONS } from "@/lib/cast";
import { packFiles, zip } from "@/lib/pack";
import { readLicense, readSources } from "@/lib/sources";

export const generateStaticParams = () => COLLECTIONS.map(({ slug }) => ({ slug }));

export async function GET(_: Request, { params }: RouteContext<"/collections/[slug]/download">) {
  const { slug } = await params;
  const collection = COLLECTIONS.find((c) => c.slug === slug);
  if (!collection) return new Response("No such collection", { status: 404 });
  return new Response(new Uint8Array(zip(packFiles(collection, readSources(), readLicense()))), {
    headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="botkin-${slug}.zip"` },
  });
}
