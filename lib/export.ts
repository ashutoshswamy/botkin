import { drawFlat, LOOP, poseAt, type BotConfig, type BotState } from "./bot";

export type Mode = "3d" | "flat";

export function download(data: Blob | string, filename: string, type = "text/plain") {
  const url = URL.createObjectURL(typeof data === "string" ? new Blob([data], { type }) : data);
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Returns a function that paints the bot at a given loop time onto a 2D canvas. */
async function painter(c: BotConfig, state: BotState, mode: Mode, size: number) {
  if (mode === "3d") {
    const { createBot3D } = await import("./bot-3d");
    const canvas = document.createElement("canvas");
    const bot = createBot3D(canvas);
    return {
      paint: async (g: CanvasRenderingContext2D, t: number) => { bot.render(c, poseAt(state, t), size); g.drawImage(canvas, 0, 0); },
      dispose: () => bot.dispose(),
    };
  }
  return {
    paint: async (g: CanvasRenderingContext2D, t: number) => {
      const img = new Image();
      img.src = "data:image/svg+xml," + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-120 -120 240 240" width="${size}" height="${size}">${drawFlat(c, poseAt(state, t))}</svg>`);
      await img.decode();
      g.drawImage(img, 0, 0);
    },
    dispose: () => {},
  };
}

function board(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  return { canvas, g: canvas.getContext("2d")! };
}

export async function png(c: BotConfig, state: BotState, mode: Mode) {
  const { canvas, g } = board(1024);
  const p = await painter(c, state, mode, 1024);
  try { await p.paint(g, 0.6); } finally { p.dispose(); }
  return new Promise<Blob>((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("PNG encoding failed"))), "image/png"));
}

/** Records exactly one loop, in real time. */
export async function video(c: BotConfig, state: BotState, mode: Mode, page: string, onProgress: (secondsLeft: number) => void) {
  const size = 720;
  const type = ["video/mp4;codecs=avc1.42E01F", "video/mp4", "video/webm"].find((m) => window.MediaRecorder?.isTypeSupported(m));
  if (!type) throw new Error("This browser cannot record video");
  const { canvas, g } = board(size);
  const p = await painter(c, state, mode, size);
  const draw = async (t: number) => {
    const next = board(size); // paint off screen, so a half-drawn frame is never captured
    next.g.fillStyle = page;
    next.g.fillRect(0, 0, size, size);
    await p.paint(next.g, t);
    g.drawImage(next.canvas, 0, 0);
  };
  try {
    await draw(0);
    const recorder = new MediaRecorder(canvas.captureStream(60), { mimeType: type, videoBitsPerSecond: 8_000_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    const stopped = new Promise<void>((ok, no) => { recorder.onstop = () => ok(); recorder.onerror = () => no(new Error("Recording failed")); });
    recorder.start();
    const start = performance.now();
    for (let t = 0; t < LOOP; t = (performance.now() - start) / 1000) {
      await draw(t);
      onProgress(Math.ceil(LOOP - t));
      await new Promise(requestAnimationFrame);
    }
    recorder.stop();
    await stopped;
    return { blob: new Blob(chunks, { type }), ext: type.includes("mp4") ? "mp4" : "webm" };
  } finally {
    p.dispose();
  }
}
