import type { Metadata } from "next";
import { Studio } from "@/components/studio";
import { packageSnippets } from "@/lib/highlight";
import { readSources } from "@/lib/sources";

export const metadata: Metadata = { title: "Studio | Botkin" };

export default async function StudioPage() {
  return <Studio sources={readSources()} snippets={await packageSnippets()} />;
}
