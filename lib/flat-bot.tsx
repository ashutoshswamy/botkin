"use client";
import { useEffect, useRef } from "react";
import { blendPose, drawFlat, poseAt, withGaze, type BotConfig, type BotState } from "./bot";

export type BotProps = {
  config: BotConfig;
  state?: BotState;
  /** Head and eyes track the pointer. */
  follow?: boolean;
  /** Seconds to offset the loop, so several bots do not move in unison. */
  offset?: number;
  /** Draw once and do not animate. */
  still?: boolean;
  className?: string;
  label?: string;
};

export function FlatBot({ config, state = "idle", follow = false, offset = 0, still = false, className, label }: BotProps) {
  const svg = useRef<SVGSVGElement>(null);
  const change = useRef({ from: state, to: state, at: -10 });

  useEffect(() => {
    if (still) return;
    const el = svg.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const aim = { x: 0, y: 0, on: 0 }, gaze = { x: 0, y: 0, on: 0 };
    let raf = 0, visible = true, last = 0, drawn = "";

    const onMove = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      const reach = Math.max(innerWidth, innerHeight) * 0.45;
      aim.x = Math.max(-1, Math.min(1, (e.clientX - b.x - b.width / 2) / reach));
      aim.y = Math.max(-1, Math.min(1, (e.clientY - b.y - b.height / 2) / reach));
      aim.on = 1;
    };
    const onLeave = () => { aim.on = 0; };

    const now = performance.now() / 1000;
    if (change.current.to !== state) change.current = { from: change.current.to, to: state, at: now };

    const frame = (ms: number) => {
      raf = requestAnimationFrame(frame);
      const s = ms / 1000;
      if (!visible || s - last < 0.015) return;
      const ease = 1 - Math.exp(-Math.min(0.1, s - last) * 9);
      last = s;
      const c = change.current;
      let pose = calm.matches ? poseAt(state, 0.6) : blendPose(c.from, c.to, s + offset, s - c.at);
      if (follow && !calm.matches && state !== "asleep") {
        for (const key of ["x", "y", "on"] as const) gaze[key] += (aim[key] - gaze[key]) * ease;
        pose = withGaze(pose, gaze.x, gaze.y, gaze.on * (state === "thinking" ? 0.35 : 0.9));
      }
      const next = drawFlat(config, pose);
      if (next !== drawn) el.innerHTML = drawn = next; // pixel bots often hold still
    };
    raf = requestAnimationFrame(frame);

    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    seen.observe(el);
    if (follow) {
      addEventListener("pointermove", onMove);
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [config, state, follow, offset, still]);

  return (
    <svg
      ref={svg}
      viewBox="-120 -120 240 240"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: drawFlat(config, poseAt(state, 0.6)) }}
    />
  );
}
