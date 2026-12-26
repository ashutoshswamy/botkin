import type { NextRequest } from "next/server";
import { STATES } from "@/lib/bot";
import { COLLECTIONS, svgSource } from "@/lib/cast";

/** /avatars/pixels/bit.svg?state=thinking */
export async function GET(request: NextRequest, { params }: RouteContext<"/avatars/[collection]/[file]">) {
  const { collection, file } = await params;
  const bot = COLLECTIONS.find((c) => c.slug === collection)?.bots.find((b) => `${b.name.toLowerCase()}.svg` === file);
  const state = STATES.find((s) => s === (request.nextUrl.searchParams.get("state") ?? "idle"));
  if (!bot || !state) return new Response("No such avatar", { status: 404 });
  return new Response(svgSource(bot.config, state, 512), {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400", "Access-Control-Allow-Origin": "*" },
  });
}
