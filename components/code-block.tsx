"use client";
import { useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";

/** Shows HTML made by lib/highlight.ts. `fill` values must be plain words: they are put into markup as they are. */
export function CodeBlock({ html, fill = {}, copy = false }: { html: string; fill?: Record<string, string>; copy?: boolean }) {
  const body = useRef<HTMLDivElement>(null);
  const [note, setNote] = useState("");
  const filled = Object.entries(fill).reduce((h, [from, to]) => h.replaceAll(from, to), html);
  const take = async () => {
    try { await navigator.clipboard.writeText(body.current!.textContent!); setNote("Copied"); }
    catch { setNote("Copy blocked"); }
    setTimeout(() => setNote(""), 2200);
  };
  return (
    <div className="code-block">
      <div ref={body} dangerouslySetInnerHTML={{ __html: filled }} />
      {copy && (
        <button className="quiet" onClick={take}>
          {note === "Copied" ? <CheckIcon size={16} weight="bold" /> : <CopyIcon size={16} weight="bold" />}
          <span role="status">{note || "Copy"}</span>
        </button>
      )}
    </div>
  );
}
