// Bot core: what a bot looks like, how it moves, and how it draws flat.
// No imports on purpose: this file is pasted verbatim into exported components.

export const BODIES = ["round", "dots", "mouse", "block", "ghost", "cloud", "cat", "flower", "bunny", "bear", "duck", "octopus", "hexagon", "drop", "pebble", "dotling", "pill", "egg", "star", "leaf", "stack", "bubbles", "beads", "puff", "frog", "pig", "dog", "koala", "penguin", "lion"] as const;
export const PIXEL_BODIES = ["pixelball", "pixelbot", "pixelcat", "pixelghost", "pixelalien", "pixelshroom", "pixelheart", "pixelbunny", "pixelduck", "pixelskull", "pixelfrog", "pixelslime", "pixeltv", "pixelcactus"] as const;
export const EYES = ["capsule", "slit", "dot", "wide", "visor", "none"] as const;
export const MOUTHS = ["none", "smile"] as const;
export const EXTRAS = ["none", "antenna", "headphones", "sprout", "hat", "glasses", "bowtie"] as const;
export const FINISHES = ["matte", "gloss", "felt"] as const;
export const STATES = ["idle", "listening", "thinking", "speaking", "done", "error", "asleep"] as const;

export type BotState = (typeof STATES)[number];
export type BotConfig = {
  body: (typeof BODIES)[number] | (typeof PIXEL_BODIES)[number];
  eyes: (typeof EYES)[number];
  mouth: (typeof MOUTHS)[number];
  extra: (typeof EXTRAS)[number];
  finish: (typeof FINISHES)[number];
  color: string;
  accent: string;
  ink: string;
  eyeSize: number;
  eyeGap: number;
};

/** Every state loops seamlessly over this many seconds. */
export const LOOP = 6;

// ---------------------------------------------------------------- motion

export type Pose = {
  x: number; y: number; rot: number; sx: number; sy: number;
  yaw: number; pitch: number; lookX: number; lookY: number;
  lid: number; eye: number; smile: number; slant: number; mouth: number; spin: number;
  y0: number; y1: number; y2: number; s0: number; s1: number; s2: number;
};

const REST: Pose = {
  x: 0, y: 0, rot: 0, sx: 1, sy: 1, yaw: 0, pitch: 0, lookX: 0, lookY: 0,
  lid: 1, eye: 1, smile: 0, slant: 0, mouth: 0, spin: 0,
  y0: 0, y1: 0, y2: 0, s0: 1, s1: 1, s2: 1,
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v: number) => { const k = clamp(v); return k * k * (3 - 2 * k); };
/** Hold 0, glide to 1 at `a`, glide back at `b`. */
const hold = (t: number, a: number, b: number, d = 0.45) => smooth((t - a) / d) - smooth((t - b) / d);
/** Closes fast, reopens slower. Returns lid openness. */
const blink = (t: number, at: number) => 1 - smooth((t - at) / 0.1) + smooth((t - at - 0.14) / 0.18);
const blinks = (t: number, ...at: number[]) => at.reduce((m, a) => Math.min(m, blink(t, a)), 1);

export function poseAt(state: BotState, time: number): Pose {
  const t = ((time % LOOP) + LOOP) % LOOP;
  // n is a whole number of cycles per loop, so every wave closes on itself.
  const w = (n: number, phase = 0) => Math.sin(Math.PI * 2 * ((n * t) / LOOP + phase));
  const breath = 0.014 * w(2);
  const p: Pose = { ...REST, sy: 1 + breath, sx: 1 - breath * 0.6 };

  switch (state) {
    case "idle": {
      const glance = hold(t, 1.2, 2.5) - hold(t, 3.7, 5);
      p.yaw = 0.42 * glance + 0.05 * w(1);
      p.pitch = 0.04 * w(2, 0.3);
      p.lookX = 0.5 * glance;
      p.rot = 1.6 * w(1, 0.2) + 2 * glance;
      p.lid = blinks(t, 1.2, 3.7, 4.0);
      p.y0 = 4 * w(2, 0); p.y1 = 4 * w(2, -0.14); p.y2 = 4 * w(2, -0.28);
      break;
    }
    case "listening": {
      const nod = hold(t, 1.4, 1.65, 0.25) + hold(t, 4.3, 4.55, 0.25);
      p.rot = 8 + 1.5 * w(2, 0.1);
      p.yaw = 0.16 + 0.04 * w(1);
      p.pitch = -0.08 + 0.26 * nod;
      p.eye = 1.16;
      p.lid = blinks(t, 2.4, 5.2);
      p.s0 = 0.86 + 0.24 * Math.abs(w(5)); p.s1 = 0.9 + 0.34 * Math.abs(w(4, 0.2)); p.s2 = 0.86 + 0.24 * Math.abs(w(6, 0.35));
      break;
    }
    case "thinking": {
      p.yaw = 0.34 * w(1);
      p.pitch = -0.3 + 0.04 * w(3);
      p.lookX = 0.7 * w(1, 0.03);
      p.lookY = -0.8;
      p.rot = -5 * w(1, -0.05);
      p.eye = 0.9;
      p.lid = Math.min(0.86, blinks(t, 1.4, 4.4));
      p.spin = (360 * t) / LOOP;
      const hop = (i: number) => -24 * Math.max(0, w(4, -0.15 * i));
      p.y0 = hop(0); p.y1 = hop(1); p.y2 = hop(2);
      break;
    }
    case "speaking": {
      const talk = 0.35 + 0.65 * Math.abs(0.6 * w(9) + 0.4 * w(13, 0.2));
      const quiet = 1 - 0.85 * hold(t, 2.7, 3.1, 0.15);
      p.mouth = talk * quiet;
      p.sy += 0.05 * p.mouth - 0.02; p.sx -= 0.03 * p.mouth - 0.01;
      p.yaw = 0.2 * w(1); p.rot = 3 * w(2, 0.1);
      p.lid = blinks(t, 0.9, 2.8, 5.1);
      p.s0 = 0.7 + 0.5 * Math.abs(w(7)) * quiet; p.s1 = 0.7 + 0.65 * Math.abs(w(9, 0.1)) * quiet; p.s2 = 0.7 + 0.5 * Math.abs(w(8, 0.3)) * quiet;
      break;
    }
    case "done": {
      // Two hops, then a proud hold. Runs twice per loop.
      const u = t % (LOOP / 2);
      const hopAt = (a: number, d: number, h: number) => { const k = (u - a) / d; return k > 0 && k < 1 ? 4 * h * k * (1 - k) : 0; };
      const land = (a: number) => (u > a ? Math.exp(-(u - a) * 9) * Math.sin(Math.min((u - a) * 16, Math.PI)) : 0);
      const up = hopAt(0.15, 0.42, 18) + hopAt(0.68, 0.34, 10);
      const squash = 0.2 * land(0.57) + 0.14 * land(1.02) + 0.09 * hold(u, 0, 0.1, 0.08);
      p.y = -up;
      p.sy = 1 + breath - squash + up * 0.002; p.sx = 1 + squash * 0.7 - up * 0.001;
      p.rot = 6 * Math.sin(u * Math.PI * 2) * hold(u, 0.1, 1.2, 0.3);
      p.smile = 1; p.mouth = 0.5 * hold(u, 0.1, 1.4, 0.2);
      p.spin = 90 * smooth(u / 1.2) + (t >= LOOP / 2 ? 90 : 0);
      p.y0 = -14 * hold(u, 0.2, 0.4, 0.2); p.y1 = -14 * hold(u, 0.32, 0.52, 0.2); p.y2 = -14 * hold(u, 0.44, 0.64, 0.2);
      break;
    }
    case "error": {
      const u = t % (LOOP / 2);
      p.x = 9 * Math.sin(u * 34) * Math.exp(-u * 4.5) * smooth(u / 0.06) * (1 - smooth((u - 1.4) / 0.4));
      p.rot = -4 + 1.2 * w(2);
      p.yaw = p.x * 0.02; p.pitch = 0.2;
      p.slant = 1; p.eye = 0.95; p.lid = Math.min(0.8, blinks(t, 1.7, 4.7));
      p.sy -= 0.03; p.sx += 0.02;
      p.y0 = 8; p.y2 = 8; p.s0 = 0.9; p.s2 = 0.9;
      break;
    }
    case "asleep": {
      const deep = 0.035 * w(2);
      p.sy = 0.94 + deep; p.sx = 1.03 - deep * 0.6;
      p.rot = 7 + 1.2 * w(1); p.pitch = 0.3 + 0.04 * w(2, 0.05); p.yaw = 0.12;
      p.lid = 0;
      p.y0 = 14 + 2 * w(2); p.y1 = 14 + 2 * w(2, -0.08); p.y2 = 14 + 2 * w(2, -0.16);
      p.s0 = p.s1 = p.s2 = 0.88 + deep;
      break;
    }
  }
  return p;
}

/** Glide from one state's pose to another. `since` = seconds since the change. */
export function blendPose(from: BotState, to: BotState, time: number, since: number): Pose {
  const b = poseAt(to, time);
  if (from === to || since >= 0.5) return b;
  const a = poseAt(from, time);
  const k = 1 - Math.pow(1 - clamp(since / 0.5), 3);
  const out = { ...b };
  for (const key of Object.keys(b) as (keyof Pose)[]) out[key] = a[key] + (b[key] - a[key]) * k;
  // Eye shapes swap behind a blink instead of popping. Spin wraps, so it never blends.
  out.smile = since < 0.12 ? a.smile : b.smile;
  out.spin = b.spin;
  out.lid *= blink(since, 0);
  return out;
}

/** Turn the head toward a pointer. gx, gy are -1..1. */
export function withGaze(p: Pose, gx: number, gy: number, amount = 1): Pose {
  return {
    ...p,
    yaw: p.yaw * (1 - amount * 0.7) + gx * 0.55 * amount,
    pitch: p.pitch * (1 - amount * 0.5) + gy * 0.38 * amount,
    lookX: p.lookX * (1 - amount) + gx * amount,
    lookY: p.lookY * (1 - amount) + gy * amount,
  };
}

// ---------------------------------------------------------------- anatomy
// Units: a 240 box centred on 0,0. +x right, +y down, +z toward the viewer.

export type Part = { x: number; y: number; z: number; rx: number; ry: number; rz: number; fill: "color" | "accent" | "ink" };
export type Anatomy = {
  parts: Part[];
  /** Ellipsoid the face sits on. `flat` = a flat front at rz. */
  face: { y: number; rx: number; ry: number; rz: number; flat?: boolean };
  top: number;
  side: number;
  /** Mouth offset below the face centre, and how far a muzzle lifts it. */
  mouth?: { y: number; lift: number };
};

const ball = (x: number, y: number, z: number, r: number, rz = r, fill: Part["fill"] = "color", ry = r): Part =>
  ({ x, y, z, rx: r, ry, rz, fill });

const PETALS = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);

/** Teardrop outline from tip to base, as [radius, y]. */
export const DROP: [number, number][] = Array.from({ length: 49 }, (_, i) => {
  const a = (i / 48) * Math.PI;
  return [73 * Math.sin(a) * Math.sin(a / 2) ** 0.8, -5 - 69 * Math.cos(a)];
});

/** Hexagon with rounded corners, point up. */
export function hexagon(r: number): [number, number][] {
  const corner = (i: number) => { const a = (i * Math.PI) / 3 - Math.PI / 2; return [r * Math.cos(a), r * Math.sin(a)]; };
  return Array.from({ length: 6 }, (_, i) => {
    const [a, b, d] = [corner(i - 1), corner(i), corner(i + 1)];
    return Array.from({ length: 9 }, (_, j): [number, number] => {
      const t = j / 8, q = (axis: number) => {
        const from = b[axis] + (a[axis] - b[axis]) * 0.32, to = b[axis] + (d[axis] - b[axis]) * 0.32;
        return (1 - t) ** 2 * from + 2 * t * (1 - t) * b[axis] + t * t * to;
      };
      return [q(0), q(1)];
    });
  }).flat();
}

export function anatomy(body: BotConfig["body"], p: Pose = REST): Anatomy {
  switch (body) {
    case "round":
      return { parts: [ball(0, 0, 0, 64)], face: { y: 0, rx: 64, ry: 64, rz: 64 }, top: -64, side: 64 };
    case "dots":
      return {
        parts: [ball(-58, p.y0, 0, 25 * p.s0), ball(0, p.y1, 0, 25 * p.s1), ball(58, p.y2, 0, 25 * p.s2)],
        face: { y: p.y1, rx: 25 * p.s1, ry: 25 * p.s1, rz: 25 * p.s1 }, top: p.y1 - 25 * p.s1, side: 25 * p.s1,
      };
    case "mouse":
      return {
        parts: [
          ball(-46, -40, -14, 31, 11), ball(46, -40, -14, 31, 11),
          ball(-46, -40, -7, 20, 8, "accent"), ball(46, -40, -7, 20, 8, "accent"),
          ball(0, 12, 0, 58, 54, "color", 52), ball(0, 30, 52, 7, 6, "ink", 5.5),
        ],
        face: { y: 12, rx: 58, ry: 52, rz: 54 }, top: -40, side: 58, mouth: { y: 32, lift: 0 },
      };
    case "block":
      return { parts: [], face: { y: 4, rx: 58, ry: 54, rz: 44, flat: true }, top: -50, side: 58 };
    case "ghost":
      return { parts: [], face: { y: -10, rx: 56, ry: 200, rz: 56 }, top: -66, side: 54 };
    case "cloud":
      return {
        parts: [
          ball(-44, 24, -4, 32), ball(46, 22, -4, 34), ball(-24, -18, -6, 38), ball(24, -12, -8, 36),
          ball(0, 14, 0, 50, 52, "color", 44),
        ],
        face: { y: 12, rx: 50, ry: 44, rz: 52 }, top: -52, side: 74,
      };
    case "cat":
      return { parts: [ball(0, 10, 0, 62, 56, "color", 52)], face: { y: 10, rx: 62, ry: 52, rz: 56 }, top: -40, side: 62 };
    case "flower":
      return {
        parts: [
          ...PETALS.map((a) => {
            const r = a + (p.spin * Math.PI) / 180;
            return ball(Math.cos(r) * 50, Math.sin(r) * 50, -8, 25, 13, "accent");
          }),
          ball(0, 0, 0, 46, 36),
        ],
        face: { y: 0, rx: 46, ry: 46, rz: 36 }, top: -70, side: 70,
      };
    case "bunny":
      return {
        parts: [
          ball(-23, -50, -8, 15, 9, "color", 38), ball(23, -50, -8, 15, 9, "color", 38),
          ball(-23, -48, -3, 8, 7, "accent", 27), ball(23, -48, -3, 8, 7, "accent", 27),
          ball(0, 16, 0, 55, 52, "color", 48), ball(0, 28, 50, 6, 5, "accent", 4.5),
        ],
        face: { y: 16, rx: 55, ry: 48, rz: 52 }, top: -32, side: 55, mouth: { y: 25, lift: 0 },
      };
    case "bear":
      return {
        parts: [
          ball(-42, -36, -8, 20, 12), ball(42, -36, -8, 20, 12),
          ball(-42, -36, -1, 11, 8, "accent"), ball(42, -36, -1, 11, 8, "accent"),
          ball(0, 9, 0, 61, 56, "color", 55), ball(0, 32, 42, 25, 18, "accent", 18), ball(0, 24, 58, 8, 5, "ink", 5.5),
        ],
        face: { y: 9, rx: 61, ry: 55, rz: 56 }, top: -46, side: 61, mouth: { y: 28, lift: 11 },
      };
    case "duck":
      return {
        parts: [
          ball(-6, -62, -4, 7, 7, "color", 12), ball(6, -60, -4, 6, 6, "color", 9),
          ball(-59, 22, -4, 13, 24, "color", 22), ball(59, 22, -4, 13, 24, "color", 22),
          ball(0, 2, 0, 61, 60), ball(0, 29 + p.mouth * 8, 50, 17, 15, "accent", 6), ball(0, 21, 54, 24, 19, "accent", 8),
        ],
        face: { y: 0, rx: 61, ry: 62, rz: 60 }, top: -58, side: 64, mouth: { y: 44, lift: 0 },
      };
    case "octopus":
      return {
        parts: [
          ball(0, -8, 0, 57, 55, "color", 54),
          ...PETALS.map((a) => ball(Math.cos(a + 0.39) * 45, 44, Math.sin(a + 0.39) * 36, 17, 17, "color", 19)),
        ],
        face: { y: -8, rx: 57, ry: 54, rz: 55 }, top: -62, side: 57,
      };
    case "hexagon":
      return { parts: [], face: { y: 0, rx: 60, ry: 58, rz: 36, flat: true }, top: -64, side: 58 };
    case "drop":
      return { parts: [], face: { y: 18, rx: 58, ry: 75, rz: 58 }, top: -70, side: 58 };
    case "pebble":
      return { parts: [ball(0, 8, 0, 74, 62, "color", 55)], face: { y: 8, rx: 74, ry: 55, rz: 62 }, top: -45, side: 74 };
    case "dotling":
      return {
        parts: [
          ball(-24, 56, 12, 17, 21, "accent", 9), ball(24, 56, 12, 17, 21, "accent", 9),
          ball(-59, 16, 8, 12, 12, "color", 16), ball(59, 16, 8, 12, 12, "color", 16),
          ball(0, -4, 0, 58, 55),
        ],
        face: { y: -4, rx: 58, ry: 58, rz: 55 }, top: -60, side: 58,
      };
    case "pill":
      return { parts: [-24, -16, -8, 0, 8, 16, 24].map((y) => ball(0, y, 0, 46)), face: { y: -10, rx: 48, ry: 200, rz: 46 }, top: -70, side: 46 };
    case "egg":
      return { parts: [ball(0, 0, 0, 54, 52, "color", 66)], face: { y: 4, rx: 54, ry: 62, rz: 52 }, top: -66, side: 54 };
    case "star":
      return {
        parts: [
          ...Array.from({ length: 5 }, (_, i) => { const a = ((i * 72 - 90) * Math.PI) / 180; return ball(Math.cos(a) * 45, Math.sin(a) * 45 + 3, -4, 24, 22); }),
          ball(0, 3, 0, 48, 42),
        ],
        face: { y: 3, rx: 50, ry: 48, rz: 42 }, top: -64, side: 62,
      };
    case "leaf":
      return {
        parts: [...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => ball(x * 29, y * 29, -2, 35, 34)), ball(0, 0, 0, 44, 42)],
        face: { y: 0, rx: 54, ry: 60, rz: 42 }, top: -52, side: 62,
      };
    case "stack":
      return {
        parts: [ball(0, 40, 0, 40, 36, "accent", 26), ball(0, -14, 0, 50, 48)],
        face: { y: -14, rx: 50, ry: 50, rz: 48 }, top: -62, side: 50,
      };
    case "bubbles":
      return {
        parts: [
          ...[-1, 1].flatMap((x) => [ball(x * 54, 34, -6, 27, 26, "accent"), ball(x * 84, 48, -14, 15, 15)]),
          ball(0, 8, 0, 54, 52),
        ],
        face: { y: 8, rx: 54, ry: 54, rz: 52 }, top: -46, side: 54,
      };
    case "beads":
      return {
        parts: [
          ...[-64, -32, 0, 32, 64].map((d) => { const a = ((d - 90) * Math.PI) / 180; return ball(Math.cos(a) * 62, Math.sin(a) * 62 + 10, 0, d ? 12 : 15, 12, "accent"); }),
          ball(0, 10, 0, 54, 52),
        ],
        face: { y: 10, rx: 54, ry: 54, rz: 52 }, top: -62, side: 54,
      };
    case "puff":
      return {
        parts: [...PETALS.map((a) => ball(Math.cos(a) * 42, Math.sin(a) * 42, -4, 23, 24)), ball(0, 0, 0, 48, 46)],
        face: { y: 0, rx: 52, ry: 52, rz: 46 }, top: -62, side: 62,
      };
    case "frog":
      return {
        parts: [
          ball(-24, -34, 12, 23, 22), ball(24, -34, 12, 23, 22),
          ball(-46, 54, 10, 20, 22, "color", 10), ball(46, 54, 10, 20, 22, "color", 10),
          ball(0, 14, 0, 66, 52, "color", 48), ball(0, 34, 18, 44, 36, "accent", 26),
        ],
        face: { y: -32, rx: 66, ry: 66, rz: 37 }, top: -54, side: 46, mouth: { y: 42, lift: 26 },
      };
    case "pig":
      return {
        parts: [
          ball(-38, -40, -4, 17, 9, "accent", 19), ball(38, -40, -4, 17, 9, "accent", 19),
          ball(0, 8, 0, 63, 56, "color", 55), ball(0, 23, 50, 21, 12, "accent", 14),
          ball(-7, 23, 62, 3.5, 2.5, "ink", 5), ball(7, 23, 62, 3.5, 2.5, "ink", 5),
        ],
        face: { y: 8, rx: 63, ry: 55, rz: 56 }, top: -46, side: 63, mouth: { y: 34, lift: 0 },
      };
    case "dog":
      return {
        parts: [
          ball(-57, -4, 4, 17, 16, "accent", 38), ball(57, -4, 4, 17, 16, "accent", 38),
          ball(0, 6, 0, 58, 54, "color", 57), ball(0, 32, 42, 25, 18, "accent", 18), ball(0, 22, 58, 9, 5, "ink", 6.5),
        ],
        face: { y: 6, rx: 58, ry: 57, rz: 54 }, top: -50, side: 62, mouth: { y: 32, lift: 11 },
      };
    case "koala":
      return {
        parts: [
          ball(-54, -26, -8, 28, 13), ball(54, -26, -8, 28, 13),
          ball(-54, -26, 0, 17, 9, "accent"), ball(54, -26, 0, 17, 9, "accent"),
          ball(0, 9, 0, 58, 54, "color", 54), ball(0, 17, 52, 9, 6, "ink", 13),
        ],
        face: { y: 9, rx: 58, ry: 54, rz: 54 }, top: -44, side: 58, mouth: { y: 32, lift: 0 },
      };
    case "penguin":
      return {
        parts: [
          ball(-57, 16, -2, 11, 18, "color", 30), ball(57, 16, -2, 11, 18, "color", 30),
          ball(0, 0, 0, 57, 50, "color", 65), ball(0, 11, 11, 45, 43, "accent", 48), ball(0, 13, 55, 10, 8, "ink", 6),
        ],
        face: { y: 2, rx: 54, ry: 62, rz: 55 }, top: -64, side: 56, mouth: { y: 30, lift: 0 },
      };
    case "lion":
      return {
        parts: [
          ...Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return ball(Math.cos(a) * 49, Math.sin(a) * 47, -10, 20, 14, "accent"); }),
          ball(0, 2, 0, 51, 46, "color", 48), ball(0, 13, 45, 8, 5, "ink", 5.5),
        ],
        face: { y: 2, rx: 51, ry: 48, rz: 46 }, top: -64, side: 64, mouth: { y: 26, lift: 0 },
      };
    default: // pixel bodies draw from SPRITES
      return { parts: [], face: { y: 0, rx: 60, ry: 60, rz: 40 }, top: -64, side: 64 };
  }
}

export type EyeSpec = { x: number; y: number; z: number; nx: number; ny: number; nz: number; w: number; h: number; tilt: number };

const EYE_SHAPE = { capsule: [13, 34], slit: [12, 34], dot: [18, 18], wide: [34, 34], visor: [11, 24], none: [0, 0] } as const;
const VISOR = { rx: 0.76, ry: 0.4, y: -2 };

/** How much smaller than a full-size head this body's face is. */
export const faceScale = (a: Anatomy) => a.face.rx / 60;

export function visorPart(a: Anatomy): Part {
  const f = a.face;
  const ry = Math.min(f.ry, f.rx) * VISOR.ry;
  return { x: 0, y: f.y + VISOR.y, z: f.rz * (f.flat ? 0.86 : 0.62), rx: f.rx * VISOR.rx, ry, rz: f.rz * (f.flat ? 0.3 : 0.5), fill: "ink" };
}

/** Point and outward normal on the face at an offset from its centre. */
export function onFace(a: Anatomy, x: number, y: number, visor = false): Pick<EyeSpec, "x" | "y" | "z" | "nx" | "ny" | "nz"> {
  const f = a.face;
  if (f.flat && !visor) return { x, y: f.y + y, z: f.rz, nx: 0, ny: 0, nz: 1 };
  const v = visor ? visorPart(a) : { y: f.y, z: 0, rx: f.rx, ry: f.ry, rz: f.rz };
  const u = clamp(x / v.rx, -0.9, 0.9);
  const q = clamp((f.y + y - v.y) / v.ry, -0.9, 0.9);
  const c = Math.sqrt(Math.max(0.05, 1 - u * u - q * q));
  const n = [u / v.rx, q / v.ry, c / v.rz];
  const len = Math.hypot(...n);
  return { x: u * v.rx, y: v.y + q * v.ry, z: v.z + c * v.rz, nx: n[0] / len, ny: n[1] / len, nz: n[2] / len };
}

export function mouthSpot(a: Anatomy) {
  const k = faceScale(a), { y, lift } = a.mouth ?? { y: 24, lift: 0 };
  const m = onFace(a, 0, y * k);
  return { ...m, z: m.z + lift };
}

export const bowSpot = (a: Anatomy) => onFace(a, 0, Math.min(a.face.ry, a.face.rx) * 0.74);

/** Headband outline from ear to ear. Squarer on flat-fronted bodies, so it clears the corners. */
export function headband(a: Anatomy): [number, number][] {
  const side = a.side + 1, rise = a.face.y - a.top + 9 * faceScale(a), bend = a.face.flat ? 0.5 : 1;
  return Array.from({ length: 33 }, (_, i) => {
    const t = (i / 32) * Math.PI, x = Math.cos(t);
    return [-Math.sign(x) * Math.abs(x) ** bend * side, a.face.y - Math.sin(t) ** bend * rise];
  });
}

/** Closed and smiling eyes are drawn as lines. White eyes on a dark body need light ones. */
export function lidColor(c: BotConfig) {
  if (c.eyes === "visor") return c.accent;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.color.slice(i, i + 2), 16));
  return c.eyes === "wide" && r * 0.3 + g * 0.59 + b * 0.11 < 70 ? "#ffffff" : c.ink;
}

export function eyeSpecs(c: BotConfig, a: Anatomy, p: Pose): EyeSpec[] {
  if (c.eyes === "none") return [];
  const k = faceScale(a);
  const [w, h] = EYE_SHAPE[c.eyes];
  const size = c.eyeSize * p.eye * k;
  const visor = c.eyes === "visor";
  return [-1, 1].map((s) => {
    const x = (s * 18 * c.eyeGap + p.lookX * (c.eyes === "wide" ? 1 : 3)) * k * (visor ? 0.95 : 1);
    const y = (-4 + p.lookY * 4) * k;
    const lid = clamp(p.lid);
    return {
      ...onFace(a, x, y, visor),
      w: w * size * (1 + (1 - lid) * (c.eyes === "capsule" || c.eyes === "slit" || visor ? 0.8 : c.eyes === "wide" ? -0.35 : 0.1)),
      h: Math.max(5 * k, h * size * lid),
      tilt: s * 16 * p.slant + (c.eyes === "slit" ? 15 * lid * (1 - p.smile) : 0),
    };
  });
}

// ---------------------------------------------------------------- pixel bots
// Sixteen rows of a left half; the right half mirrors it.
// # body colour, a second colour, k eye colour, w white, . empty. `eyes` is the row the eyes centre on.

const CELL = 8;
const SPRITES: Partial<Record<BotConfig["body"], { eyes: number; rows: string }>> = {
  pixelball: { eyes: 7, rows: ".....### ...##### ..###### .####### .####### ######## ######## ######## ######## ######## ######## .####### .####### ..###### ...##### .....###" },
  pixelbot: { eyes: 8, rows: "......aa .......k .......k ..###### .####### .####### a#kkkkkk a#kkkkkk a#kkkkkk a#kkkkkk a#kkkkkk .####### .####### ..###### ...##... ...##..." },
  pixelcat: { eyes: 8, rows: ".#...... .##..... .#a#.... .#aa#### .####### ######## ######## ######## ######## ######## #######a ######## ######## .####### ..###### ...#####" },
  pixelghost: { eyes: 6, rows: "......## ....#### ...##### ..###### .####### .####### .####### .####### .####### .####### .####### .####### .####### .####### .###..## ..#....#" },
  pixelalien: { eyes: 7, rows: "..a..... ..##.... ...#.... ..###### .####### ######## ######## ######## ######## ######## #.###### #.###### a.###..# ..##.... .##..... .aa....." },
  pixelshroom: { eyes: 10, rows: ".....### ...##### ..##ww## .###ww## .####### ##w####w ######## ######## ..aaaaaa ..aaaaaa ..aaaaaa ..aaaaaa ..aaaaaa ..aaaaaa ..aaaaaa ...aaaaa" },
  pixelheart: { eyes: 7, rows: "........ ..###... .#####.. #######. ######## ######## ######## ######## ######## .####### .####### ..###### ...##### ....#### .....### ......##" },
  pixelbunny: { eyes: 9, rows: "..##.... ..#a#... ..#a#... ..#a#... ..#a#... ..####.. .####### ######## ######## ######## ######## ######## ######## .####### ..###### ...#####" },
  pixelduck: { eyes: 5, rows: "......## ....#### ...##### ..###### ..###### ..###### ..###### ..###aaa ..##aaaa ..###aaa .####### ######## ######## ######## .####### ...aaa.." },
  pixelskull: { eyes: 6, rows: "....#### ..###### .####### ######## ######## ######## ######## ######## ######## .####### ..###### ..###### ..##k##k ..##k##k ..##k##k ........" },
  pixelfrog: { eyes: 3, rows: "..####.. .######. .######. .######. ######## ######## ######## ######## ######## ######## ##aaaaaa ##aaaaaa .#aaaaaa ..###### .####.## ####...." },
  pixelslime: { eyes: 10, rows: "........ ........ ........ ........ ......## ....#### ...##### ..#ww### .##w#### .####### ######## ######## ######## ######## ######## #.##.###" },
  pixeltv: { eyes: 8, rows: "...a.... ....a... .....a.. ######## ######## ##kkkkkk ##kkkkkk ##kkkkkk ##kkkkkk ##kkkkkk ##kkkkkk ##kkkkkk ##kkkkkk ######## ######## ..##...." },
  pixelcactus: { eyes: 5, rows: "......aa ....#### ...##### ...##### ...##### ...##### #..##### ##.##### ##.##### ######## .####### ...##### ...##### ..aaaaaa ...aaaaa ...aaaaa" },
};
export const isPixel = (c: BotConfig) => c.body in SPRITES;

/** One square of a pixel bot: centre x and y, how deep the cube is in 3D, and its colour. */
export type Cell = { x: number; y: number; depth: number; fill: string };

/** `snap` moves the bot in whole pixels, for flat drawing. 3D turns and leans the whole model instead. */
export function pixelCells(c: BotConfig, p: Pose, snap: boolean): Cell[] {
  const { eyes: eyeRow, rows } = SPRITES[c.body]!;
  const art = rows.split(" ").map((r) => r + [...r].reverse().join(""));
  const filled = (x: number, y: number) => (art[y]?.[x] ?? ".") !== ".";
  const paint: Record<string, string> = { "#": c.color, a: c.accent, k: c.ink, w: "#ffffff" };
  const grid = new Map<string, { x: number; y: number; depth: number; fill: string }>();
  const put = (x: number, y: number, fill: string, lift = 0) => {
    const under = grid.get(`${x},${y}`);
    grid.set(`${x},${y}`, { x, y, fill, depth: (under?.depth ?? 16) + lift });
  };
  const both = (x: number, y: number, fill: string, lift = 0) => { put(x, y, fill, lift); put(15 - x, y, fill, lift); };

  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (filled(x, y)) {
    // Deeper toward the middle, so the 3D model is pillowed instead of a slab.
    let inset = 1;
    while (inset < 5 && filled(x - inset, y) && filled(x + inset, y) && filled(x, y - inset) && filled(x, y + inset)) inset++;
    grid.set(`${x},${y}`, { x, y, depth: 16 + inset * 11, fill: paint[art[y][x]] });
  }

  const top = art.findIndex((r) => r[7] !== ".");
  const side = [...art[eyeRow]].findIndex((v) => v !== ".");

  if (c.extra === "antenna") { both(7, top - 1, c.ink); both(7, top - 2, c.ink); for (const y of [3, 4]) { both(7, top - y, c.accent); both(6, top - y, c.accent); } }
  if (c.extra === "sprout") { both(7, top - 1, c.accent); both(6, top - 2, c.accent); both(5, top - 2, c.accent); both(5, top - 3, c.accent); both(4, top - 3, c.accent); }
  if (c.extra === "hat") { for (let i = 0; i < 4; i++) for (let x = 4 + i; x < 8; x++) both(x, top - 1 - i, c.accent); both(7, top - 5, c.ink); }
  if (c.extra === "headphones") {
    let last = eyeRow;
    for (let x = side - 1; x < 8; x++) {
      const roof = x < side ? eyeRow : art.findIndex((r) => r[x] !== ".") - 1;
      for (let y = Math.min(roof, last); y <= Math.max(roof, last); y++) if (y === roof || !filled(x, y)) both(x, y, c.ink);
      last = roof;
    }
    for (let y = eyeRow - 1; y < eyeRow + 3; y++) { both(side - 1, y, c.accent, 14); both(side, y, c.accent, 4); }
  }

  // Face
  const dx = Math.round(p.lookX + (snap ? p.yaw * 2.4 : 0)), dy = Math.round(p.lookY + (snap ? p.pitch * 3 : 0));
  const onScreen = (x: number, y: number) => art[y]?.[x] === "k";
  if (c.eyes === "visor") for (let y = eyeRow - 2; y < eyeRow + 2; y++) for (let x = Math.max(side + 1, 2); x < 8; x++) both(x, y, c.ink, 4);
  if (c.eyes !== "none") {
    const [w0, h0] = { capsule: [2, 4], slit: [2, 4], dot: [2, 2], wide: [4, 4], visor: [2, 2] }[c.eyes];
    const w = Math.max(1, Math.round(w0 * c.eyeSize)), h = Math.max(1, Math.round(h0 * c.eyeSize * Math.min(1, p.eye) * p.lid));
    const x0 = Math.round(8 + 3 * c.eyeGap - w / 2);
    for (const s of [0, 1]) {
      const eye = (x: number, y: number, fill?: string) => {
        const px = (s ? x : 15 - x) + dx, py = y + dy;
        if (filled(px, py)) put(px, py, fill ?? (c.eyes === "visor" || onScreen(px, py) ? c.accent : lidColor(c)), 6);
      };
      if (p.smile > 0.5 && p.lid > 0.1) {
        const m = Math.round(8 + 3 * c.eyeGap) - 2;
        eye(m, eyeRow); eye(m + 1, eyeRow - 1); eye(m + 2, eyeRow - 1); eye(m + 3, eyeRow);
        continue;
      }
      const y0 = eyeRow - Math.floor(h / 2);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        // A worried eye loses its outer top corner. A slit leans one pixel to the right.
        if (p.slant > 0.5 && h > 1 && y === 0 && x === w - 1) continue;
        const lean = c.eyes === "slit" && h > 2 && y < h / 2 ? (s ? 1 : -1) : 0;
        eye(x0 + x + lean, y0 + y, c.eyes === "wide" && h > 1 ? "#ffffff" : undefined);
      }
      if (c.eyes === "wide" && h > 1) {
        const px = Math.round(p.lookX) * (s ? 1 : -1);
        for (let y = 0; y < Math.min(2, h); y++) for (let x = 0; x < 2; x++) eye(x0 + Math.floor(w / 2) - 1 + x + px, y0 + Math.floor((h - 1) / 2) + y, c.ink);
      }
    }
  }
  if (c.mouth === "smile") {
    const y = Math.min(14, eyeRow + 4 + dy);
    const lip = (x: number, row: number) => { if (filled(x + dx, row)) put(x + dx, row, onScreen(x + dx, row) ? c.accent : c.ink, 6); };
    if (p.mouth > 0.08) for (let r = 0; r < (p.mouth > 0.5 ? 2 : 1); r++) { lip(7, y + r); lip(8, y + r); }
    else { const flip = p.slant > 0.5 ? 1 : 0; lip(6, y + flip); lip(9, y + flip); lip(7, y + 1 - flip); lip(8, y + 1 - flip); }
  }
  if (c.extra === "glasses") {
    const x0 = Math.round(8 + 3 * c.eyeGap) - 3;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (i % 5 === 0 || j % 5 === 0) both(x0 + i, eyeRow - 3 + j, c.accent, 14);
  }
  if (c.extra === "bowtie") {
    const y = Math.min(13, eyeRow + 6);
    for (const r of [-1, 0, 1]) { both(4, y + r, c.accent, 12); both(5, y + r, c.accent, 12); }
    both(6, y, c.accent, 12); both(7, y, c.ink, 16);
  }

  const sink = !snap ? 0 : p.sy < 0.93 ? 2 : p.sy < 0.994 ? 1 : 0;
  const tilt = snap ? Math.tan((p.rot * Math.PI) / 180) : 0;
  const cells = [...grid.values()].sort((a, b) => a.y - b.y).map(({ x, y, depth, fill }) => {
    const row = y < 13 ? y + sink : y;
    return { x: (x - 7.5 + Math.round(tilt * (15 - y))) * CELL, y: (row - 7.5) * CELL, depth, fill };
  });
  return cells;
}

// ---------------------------------------------------------------- flat drawing

const n = (v: number) => +v.toFixed(2);

/** Inner markup for a 240 x 240 SVG, viewBox="-120 -120 240 240". */
export function drawFlat(c: BotConfig, p: Pose): string {
  if (isPixel(c)) {
    const step = (v: number) => Math.round(v / CELL) * CELL;
    // Neighbours of one colour share a rect, which keeps the markup small.
    const runs: { x: number; y: number; w: number; fill: string }[] = [];
    for (const q of pixelCells(c, p, true).sort((a, b) => a.y - b.y || a.x - b.x)) {
      const last = runs[runs.length - 1];
      if (last?.y === q.y && last.fill === q.fill && last.x + last.w === q.x) last.w += CELL;
      else runs.push({ x: q.x, y: q.y, w: CELL, fill: q.fill });
    }
    // crispEdges stops hairline seams between squares at small sizes.
    const squares = runs.map((q) => `<rect x="${q.x - CELL / 2}" y="${q.y - CELL / 2}" width="${q.w}" height="${CELL}" fill="${q.fill}"/>`);
    return `<g shape-rendering="crispEdges" transform="translate(${step(p.x)} ${step(p.y)})">${squares.join("")}</g>`;
  }
  const a = anatomy(c.body, p);
  const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), cp = Math.cos(p.pitch), sp = Math.sin(p.pitch);
  const project = (x: number, y: number, z: number) => {
    const z1 = z * cy - x * sy;
    return { x: x * cy + z * sy, y: y * cp + z1 * sp, z: z1 * cp - y * sp };
  };
  const fill = (f: Part["fill"]) => c[f];
  const ellipse = (o: Part) => {
    const q = project(o.x, o.y, o.z);
    // A thin part (an ear) narrows as it turns; a ball does not.
    const rx = Math.hypot(o.rx * cy, o.rz * sy), ry = Math.hypot(o.ry * cp, o.rz * sp);
    return `<ellipse cx="${n(q.x)}" cy="${n(q.y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill(o.fill)}"/>`;
  };

  let back = "", body = "", front = "";
  const crown = project(0, a.top, 0);
  const k = faceScale(a);

  if (c.body === "cat") {
    for (const s of [-1, 1]) {
      const q = project(s * 38, -26, -4);
      const ear = (z: number, f: string) => `<path transform="translate(${n(q.x)} ${n(q.y)}) rotate(${s * 18}) scale(${z})" d="M-17 14L0-26L17 14Z" fill="${f}" stroke="${f}" stroke-width="12" stroke-linejoin="round"/>`;
      back += ear(1, c.color) + ear(0.5, c.accent);
    }
  }
  if (c.body === "block") body += `<rect x="-58" y="-50" width="116" height="108" rx="32" fill="${c.color}"/>`;
  const outline = (points: number[][]) => `<path d="M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}Z" fill="${c.color}"/>`;
  if (c.body === "hexagon") body += outline(hexagon(66));
  if (c.body === "drop") body += outline([...DROP, ...DROP.map(([x, y]) => [-x, y]).reverse()]);
  if (c.body === "ghost") {
    const s = n(p.rot * 0.5);
    body += `<path d="M-54-12a54 54 0 0 1 108 0L${56 - s} 54q-9 16-18.7 0q-9.3-13-18.6 0q-9.3 16-18.7 0q-9.3-13-18.7 0q-9.3 16-18.6 0q-9.4-13-18.7 0Z" fill="${c.color}"/>`;
  }
  const parts = [...a.parts].sort((m, q) => project(m.x, m.y, m.z).z - project(q.x, q.y, q.z).z);
  // The mouse's nose always sits on top of its head.
  body += [...parts.filter((q) => q.fill !== "ink"), ...parts.filter((q) => q.fill === "ink")].map(ellipse).join("");

  if (c.eyes === "visor") front += ellipse(visorPart(a));
  const eyeFill = lidColor(c);
  const specs = eyeSpecs(c, a, p);
  const eyePoints = specs.map((e) => {
    const q = project(e.x, e.y, e.z);
    const facing = project(e.nx, e.ny, e.nz).z;
    return { ...e, px: q.x, py: q.y, squeeze: clamp(facing * 1.08, 0.25, 1) };
  });
  for (const e of eyePoints) {
    const at = `translate(${n(e.px)} ${n(e.py)}) rotate(${n(e.tilt)}) scale(${n(e.squeeze)} 1)`;
    if (p.smile > 0.5) {
      const r = 10 * c.eyeSize * k;
      front += `<path transform="${at}" d="M${n(-r)} ${n(r * 0.5)}A${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(r * 0.5)}" fill="none" stroke="${eyeFill}" stroke-width="${n(7 * k)}" stroke-linecap="round" opacity="${p.lid > 0.05 ? 1 : 0}"/>`;
    } else if (c.eyes === "wide" && p.lid > 0.2) {
      const r = Math.min(e.w, e.h) * 0.27;
      front += `<g transform="${at}"><ellipse rx="${n(e.w / 2)}" ry="${n(e.h / 2)}" fill="#fff"/><circle cx="${n(p.lookX * e.w * 0.18)}" cy="${n(p.lookY * e.h * 0.18)}" r="${n(r)}" fill="${c.ink}"/></g>`;
    } else {
      front += `<rect transform="${at}" x="${n(-e.w / 2)}" y="${n(-e.h / 2)}" width="${n(e.w)}" height="${n(e.h)}" rx="${n(Math.min(e.w, e.h) / 2)}" fill="${eyeFill}"/>`;
    }
  }

  if (c.mouth === "smile") {
    const m = mouthSpot(a);
    const q = project(m.x, m.y, m.z);
    front += p.mouth > 0.08
      ? `<ellipse cx="${n(q.x)}" cy="${n(q.y)}" rx="${n((7 + p.mouth * 2) * k)}" ry="${n((2.5 + p.mouth * 9) * k)}" fill="${c.ink}"/>`
      : `<path transform="translate(${n(q.x)} ${n(q.y)}) scale(1 ${p.slant > 0.5 ? -1 : 1})" d="M${n(-8 * k)} ${n(-2 * k)}q${n(8 * k)} ${n(8 * k)} ${n(16 * k)} 0" fill="none" stroke="${c.ink}" stroke-width="${n(4.5 * k)}" stroke-linecap="round"/>`;
  }

  const lag = n(-p.rot * 1.4 - p.yaw * 14);
  const onCrown = (inner: string) => `<g transform="translate(${n(crown.x)} ${n(crown.y)}) rotate(${lag}) scale(${n(0.4 + 0.6 * k)})">${inner}</g>`;
  if (c.extra === "antenna") back += onCrown(`<path d="M0 8V-20" stroke="${c.ink}" stroke-width="5" stroke-linecap="round"/><circle cy="-25" r="9" fill="${c.accent}"/>`);
  if (c.extra === "sprout") back += onCrown(`<path d="M0 8V-12" stroke="${c.accent}" stroke-width="5" stroke-linecap="round"/><ellipse cx="-13" cy="-19" rx="15" ry="8" transform="rotate(28 -13 -19)" fill="${c.accent}"/><ellipse cx="13" cy="-21" rx="15" ry="8" transform="rotate(-28 13 -21)" fill="${c.accent}"/>`);
  if (c.extra === "hat") front += onCrown(`<g transform="scale(.82)"><path d="M-20 6L0-34L20 6Q0 13-20 6Z" fill="${c.accent}" stroke="${c.accent}" stroke-width="5" stroke-linejoin="round"/><circle cy="-37" r="8" fill="${c.ink}"/></g>`);
  if (c.extra === "bowtie") {
    const b = bowSpot(a), q = project(b.x, b.y, b.z + 4);
    front += `<g transform="translate(${n(q.x)} ${n(q.y)}) scale(${n(k)})"><path d="M0 0L-19-10V10ZM0 0L19-10V10Z" fill="${c.accent}" stroke="${c.accent}" stroke-width="6" stroke-linejoin="round"/><circle r="6" fill="${c.ink}"/></g>`;
  }
  if (c.extra === "headphones") {
    const side = a.side + 1;
    const l = project(-side, a.face.y, 0), r = project(side, a.face.y, 0);
    const band = headband(a).map(([x, y]) => { const q = project(x, y, 0); return `${n(q.x)} ${n(q.y)}`; });
    back += `<path d="M${band.join("L")}" fill="none" stroke="${c.ink}" stroke-width="${n(8 * k)}"/>`;
    front += [l, r].map((q) => `<rect x="${n(q.x - 10 * k)}" y="${n(q.y - 19 * k)}" width="${n(20 * k)}" height="${n(38 * k)}" rx="${n(10 * k)}" fill="${c.accent}"/>`).join("");
  }
  if (c.extra === "glasses") {
    const g = [-1, 1].map((s) => { const o = onFace(a, s * 18 * c.eyeGap * k, -4 * k); return project(o.x, o.y, o.z + 3); });
    const r = 19 * k * Math.min(1.1, c.eyeGap);
    front += g.map((q) => `<circle cx="${n(q.x)}" cy="${n(q.y)}" r="${n(r)}" fill="none" stroke="${c.accent}" stroke-width="${n(5 * k)}"/>`).join("")
      + `<path d="M${n(g[0].x + r)} ${n(g[0].y)}L${n(g[1].x - r)} ${n(g[1].y)}" stroke="${c.accent}" stroke-width="${n(5 * k)}" stroke-linecap="round"/>`;
  }

  // Squash and lean pivot on the floor, not the centre.
  return `<g transform="translate(${n(p.x)} ${n(p.y + 64)}) rotate(${n(p.rot)}) scale(${n(p.sx)} ${n(p.sy)}) translate(0 -64)">${back}${body}${front}</g>`;
}

/** One still frame as a complete SVG file. */
export const svgSource = (c: BotConfig, state: BotState, size = 1024) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-120 -120 240 240" width="${size}" height="${size}">${drawFlat(c, poseAt(state, 0.6))}</svg>`;
