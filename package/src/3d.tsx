"use client";
import { useState } from "react";
import { Bot3D } from "../../lib/bot-3d.tsx";
import { FlatBot } from "../../lib/flat-bot.tsx";
import { resolve, type BotProps } from "./resolve.ts";

/** An animated 3D bot. Draws the flat one where WebGL is not available. */
export function Bot(props: BotProps) {
  const { state = "idle", size = 96, follow = true, offset, className } = props;
  const [flat, setFlat] = useState(false);
  const shared = { ...resolve(props), state, follow, offset };
  return (
    <div className={className} style={{ width: size, height: size }}>
      {flat ? <FlatBot {...shared} /> : <Bot3D {...shared} onUnavailable={() => setFlat(true)} />}
    </div>
  );
}
