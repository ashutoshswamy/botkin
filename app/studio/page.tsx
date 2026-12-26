import type { Metadata } from "next";
import { Studio } from "@/components/studio";
import { packageSnippets } from "@/lib/highlight";
import { readSources } from "@/lib/sources";

export const metadata: Metadata = {
  title: "Bot avatar maker | Botkin",
  description: "Design your own animated bot avatar in the browser. Choose a body, eyes, extras and colours, then copy the React code or download SVG, PNG or video.",
};

export default async function StudioPage() {
  return <Studio sources={readSources()} snippets={await packageSnippets()} />;
}
