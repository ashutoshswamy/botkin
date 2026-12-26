"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { anatomy, blendPose, bowSpot, DROP, eyeSpecs, faceScale, headband, hexagon, isPixel, lidColor, mouthSpot, onFace, pixelCells, poseAt, visorPart, withGaze, type BotConfig, type BotState, type Part, type Pose } from "./bot";

// One unit here is one unit in the flat drawing; only y is flipped.
const SPHERE = new THREE.SphereGeometry(1, 64, 48);
const TUBE = new THREE.CylinderGeometry(1, 1, 1, 32);
const Z = new THREE.Vector3(0, 0, 1);

function ghostGeometry() {
  const g = new THREE.SphereGeometry(1, 96, 72).rotateY(Math.PI / 2);
  const v = g.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i), y = v.getY(i), z = v.getZ(i);
    if (y >= 0) { v.setXYZ(i, x * 54, y * 54 + 12, z * 54); continue; }
    const r = Math.hypot(x, z) || 1e-6;
    const k = Math.acos(Math.min(1, r)) / (Math.PI / 2);
    const wall = Math.min(1, k / 0.62), under = Math.max(0, (k - 0.62) / 0.38);
    const radius = (54 + 3 * wall) * Math.cos((under * Math.PI) / 2);
    const hem = 6 * Math.cos(6 * Math.atan2(z, x)) * wall * wall * (1 - under);
    const drop = -wall * 62 - 6 * Math.sin(under * Math.PI) + 8 * under;
    v.setXYZ(i, (x / r) * radius, 12 + drop + hem, (z / r) * radius);
  }
  g.computeVertexNormals();
  return g;
}

function hexagonGeometry() {
  const shape = new THREE.Shape(hexagon(50).map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: 40, bevelThickness: 16, bevelSize: 14, bevelSegments: 10, curveSegments: 1 }).translate(0, 0, -20);
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  const smooth = mergeVertices(g, 0.01);
  smooth.computeVertexNormals();
  return smooth;
}

function earGeometry() {
  const pts = [new THREE.Vector2(0, -18), new THREE.Vector2(24, -18)];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * (Math.PI / 2 - 0.4) + 0.4;
    pts.push(new THREE.Vector2(7 * Math.cos(a), 25 + 7 * Math.sin(a)));
  }
  return new THREE.LatheGeometry(pts, 48);
}

function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(10,14,30,.5)");
  r.addColorStop(0.45, "rgba(10,14,30,.22)");
  r.addColorStop(1, "rgba(10,14,30,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Owns one canvas. Call render() with a pose whenever you want a frame. */
export function createBot3D(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.55;
  const key = new THREE.DirectionalLight(0xffffff, 2.3);
  key.position.set(-120, 220, 260);
  const rim = new THREE.DirectionalLight(0xffffff, 1.1);
  rim.position.set(200, 80, -160);
  scene.add(key, rim);

  const camera = new THREE.PerspectiveCamera(20, 1, 10, 2000);
  camera.position.set(0, 30, 725);
  camera.lookAt(0, 6, 0);

  const shadowMap = shadowTexture();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -76;
  scene.add(shadow);

  let root = new THREE.Group();
  let built = "";
  let update: (p: Pose) => void = () => {};
  let trash: { dispose(): void }[] = [];

  function build(c: BotConfig) {
    scene.remove(root);
    trash.forEach((t) => t.dispose());
    trash = [];
    const own = <T extends { dispose(): void }>(x: T) => { trash.push(x); return x; };

    const skin = (color: string) => own(new THREE.MeshPhysicalMaterial(
      c.finish === "gloss" ? { color, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }
        : c.finish === "felt" ? { color, roughness: 1, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#fff"), 0.55) }
          : { color, roughness: 0.62 },
    ));
    const mats = {
      color: skin(c.color),
      accent: skin(c.accent),
      ink: own(new THREE.MeshPhysicalMaterial({ color: c.ink, roughness: 0.28, clearcoat: 0.6 })),
      white: own(new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.25, clearcoat: 0.6 })),
      glow: own(new THREE.MeshBasicMaterial({ color: c.accent, toneMapped: false })),
    };

    root = new THREE.Group();
    const lean = new THREE.Group(); // floor pivot: hop, lean, squash
    const head = new THREE.Group(); // yaw and pitch
    head.position.y = 64;
    lean.add(head);
    root.add(lean);
    scene.add(root);

    const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = head) => {
      const o = new THREE.Mesh(g, m);
      parent.add(o);
      return o;
    };
    const place = (o: THREE.Object3D, q: Part) => { o.position.set(q.x, -q.y, q.z); o.scale.set(q.rx, q.ry, q.rz); };
    const rod = (from: THREE.Vector3, to: THREE.Vector3, r: number, m: THREE.Material, parent: THREE.Object3D) => {
      const o = mesh(TUBE, m, parent);
      const d = to.clone().sub(from);
      o.position.copy(from).addScaledVector(d, 0.5);
      o.scale.set(r, d.length(), r);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      for (const end of [from, to]) { const cap = mesh(SPHERE, m, parent); cap.position.copy(end); cap.scale.setScalar(r); }
    };

    const stand = (p: Pose, side: number) => {
      lean.position.set(p.x, -p.y - 64, 0);
      lean.rotation.z = (-p.rot * Math.PI) / 180;
      lean.scale.set(p.sx, p.sy, p.sx);
      head.rotation.set(p.pitch, p.yaw, 0);
      const height = Math.max(0, -p.y);
      const spread = (side + 26) * 2.1 * p.sx * (1 - height / 90);
      shadow.scale.set(c.body === "dots" ? 230 : spread, 90, 1);
      shadow.position.x = p.x;
      (shadow.material as THREE.MeshBasicMaterial).opacity = 1 - height / 45;
    };

    if (isPixel(c)) {
      const cubes = own(new THREE.InstancedMesh(own(new RoundedBoxGeometry(1, 1, 1, 2, 0.07)), skin("#ffffff"), 400));
      cubes.frustumCulled = false;
      head.add(cubes);
      const m = new THREE.Matrix4(), tint = new THREE.Color();
      update = (p) => {
        stand(p, 54);
        const cells = pixelCells(c, p, false);
        cubes.count = cells.length;
        cells.forEach((q, i) => {
          cubes.setMatrixAt(i, m.makeScale(8, 8, q.depth).setPosition(q.x, -q.y, 0));
          cubes.setColorAt(i, tint.set(q.fill));
        });
        cubes.instanceMatrix.needsUpdate = true;
        cubes.instanceColor!.needsUpdate = true;
      };
      return;
    }

    // Body
    const rest = anatomy(c.body);
    const blobs = rest.parts.map((q) => { const o = mesh(SPHERE, mats[q.fill]); place(o, q); return o; });
    if (c.body === "block") mesh(own(new RoundedBoxGeometry(116, 108, 88, 10, 32)), mats.color).position.y = -4;
    if (c.body === "hexagon") mesh(own(hexagonGeometry()), mats.color);
    if (c.body === "drop") mesh(own(new THREE.LatheGeometry(DROP.map(([r, y]) => new THREE.Vector2(Math.max(r, 0), -y)).reverse(), 72)), mats.color);
    if (c.body === "ghost") mesh(own(ghostGeometry()), mats.color);
    if (c.body === "cat") {
      const g = own(earGeometry());
      for (const s of [-1, 1]) {
        const ear = mesh(g, mats.color);
        ear.position.set(s * 38, 30, -4);
        ear.rotation.z = -s * 0.31;
        ear.scale.z = 0.55;
        const inner = mesh(g, mats.accent, ear);
        inner.scale.setScalar(0.58);
        inner.position.set(0, 0, 11);
      }
    }

    // Face
    const visor = c.eyes === "visor";
    if (visor) place(mesh(SPHERE, mats.ink), visorPart(rest));
    const eyeMat = visor ? mats.glow : c.eyes === "wide" ? mats.white : mats.ink;
    const lidMat = visor ? mats.glow : lidColor(c) === c.ink ? mats.ink : mats.white;
    const arc = own(new THREE.TorusGeometry(10, 3.5, 16, 40, Math.PI));
    const eyes = c.eyes === "none" ? [] : [0, 1].map(() => {
      const g = new THREE.Group();
      head.add(g);
      // A capsule from three pieces, so it can change length without distorting its caps.
      const open = new THREE.Group();
      g.add(open);
      const caps = [mesh(SPHERE, eyeMat, open), mesh(SPHERE, eyeMat, open)];
      const mid = mesh(TUBE, eyeMat, open);
      const pupil = c.eyes === "wide" ? mesh(SPHERE, mats.ink, g) : null;
      const happy = mesh(arc, lidMat, g);
      return { g, open, caps, mid, pupil, happy };
    });

    // Mouth
    let mouth: { g: THREE.Group; open: THREE.Mesh; line: THREE.Mesh } | null = null;
    if (c.mouth === "smile") {
      const g = new THREE.Group();
      head.add(g);
      mouth = { g, open: mesh(SPHERE, mats.ink, g), line: mesh(own(new THREE.TorusGeometry(9, 2.3, 12, 32, Math.PI * 0.62)), mats.ink, g) };
      mouth.line.geometry.rotateZ(Math.PI * 1.19).translate(0, 7, 0);
    }

    // Extras
    const k0 = faceScale(rest);
    const crown = new THREE.Group();
    crown.scale.setScalar(0.4 + 0.6 * k0);
    head.add(crown);
    const at = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
    if (c.extra === "antenna") {
      rod(at(0, -8), at(0, 20), 2.5, mats.ink, crown);
      const b = mesh(SPHERE, mats.accent, crown); b.position.y = 25; b.scale.setScalar(9);
    }
    if (c.extra === "sprout") {
      rod(at(0, -8), at(0, 12), 2.5, mats.accent, crown);
      for (const s of [-1, 1]) {
        const leaf = mesh(SPHERE, mats.accent, crown);
        leaf.position.set(s * 13, 20, 0); leaf.scale.set(15, 4, 9); leaf.rotation.set(0.5, 0, s * 0.49);
      }
    }
    if (c.extra === "hat") {
      const cone = mesh(own(new THREE.ConeGeometry(23, 42, 48)), mats.accent, crown); cone.position.y = 13;
      crown.scale.multiplyScalar(0.82);
      const pom = mesh(SPHERE, mats.ink, crown); pom.position.y = 37; pom.scale.setScalar(8);
    }
    const wear = new THREE.Group(); // follows the face, not the crown
    head.add(wear);
    if (c.extra === "headphones") {
      const side = rest.side + 1;
      const curve = new THREE.CatmullRomCurve3(headband(rest).map(([x, y]) => at(x, rest.face.y - y)));
      mesh(own(new THREE.TubeGeometry(curve, 96, 4 * k0, 16)), mats.ink, wear);
      for (const s of [-1, 1]) { const cup = mesh(SPHERE, mats.accent, wear); cup.position.x = s * side; cup.scale.set(10 * k0, 19 * k0, 19 * k0); }
    }
    if (c.extra === "bowtie") {
      const b = bowSpot(rest), bow = new THREE.Group();
      bow.position.set(b.x, rest.face.y - b.y, b.z + 4);
      bow.scale.setScalar(k0);
      wear.add(bow);
      const wing = own(new THREE.ConeGeometry(13, 24, 32));
      for (const s of [-1, 1]) {
        const o = mesh(wing, mats.accent, bow);
        o.position.x = s * 12; o.rotation.z = (s * Math.PI) / 2; o.scale.z = 0.6;
      }
      mesh(SPHERE, mats.ink, bow).scale.setScalar(7);
    }
    if (c.extra === "glasses") {
      const r = 19 * k0 * Math.min(1.1, c.eyeGap);
      const ring = own(new THREE.TorusGeometry(r, 2.5 * k0, 16, 48));
      const pts = [-1, 1].map((s) => {
        const o = onFace(rest, s * 18 * c.eyeGap * k0, -4 * k0);
        const m = mesh(ring, mats.accent, wear);
        m.position.set(o.x, rest.face.y - o.y, o.z + 5 * k0);
        m.quaternion.setFromUnitVectors(Z, new THREE.Vector3(o.nx, 0, o.nz).normalize().lerp(Z, 0.4).normalize());
        return m.position;
      });
      rod(at(pts[0].x + r * 0.96, pts[0].y, pts[0].z + 3 * k0), at(pts[1].x - r * 0.96, pts[1].y, pts[1].z + 3 * k0), 2.3 * k0, mats.accent, wear);
    }

    const normal = new THREE.Vector3();
    update = (p) => {
      const a = anatomy(c.body, p);
      stand(p, a.side);
      a.parts.forEach((q, i) => place(blobs[i], q));
      const k = faceScale(a);

      crown.position.y = -a.top;
      crown.rotation.z = ((p.rot * 1.4 + p.yaw * 14) * Math.PI) / 180;
      wear.position.y = -a.face.y;

      eyeSpecs(c, a, p).forEach((e, i) => {
        const o = eyes[i];
        o.g.position.set(e.x, -e.y, e.z);
        o.g.quaternion.setFromUnitVectors(Z, normal.set(e.nx, -e.ny, e.nz));
        o.g.rotateZ((-e.tilt * Math.PI) / 180);
        const smiling = p.smile > 0.5;
        o.open.visible = !smiling;
        o.happy.visible = smiling && p.lid > 0.05;
        o.happy.scale.set(c.eyeSize * k, c.eyeSize * k, 0.6 * k);
        o.happy.position.y = -5 * c.eyeSize * k;
        const tall = e.h >= e.w;
        const r = Math.min(e.w, e.h) / 2, len = Math.abs(e.h - e.w), depth = c.eyes === "wide" ? 5 * k : 2.6 * k;
        o.open.rotation.z = tall ? 0 : Math.PI / 2;
        const shut = c.eyes === "wide" && p.lid <= 0.2;
        for (const m of [...o.caps, o.mid]) m.material = shut ? lidMat : eyeMat;
        o.caps.forEach((m, j) => { m.position.y = (j ? 1 : -1) * (len / 2); m.scale.set(r, r, depth); });
        o.mid.scale.set(r, Math.max(len, 0.001), depth);
        if (o.pupil) {
          o.pupil.visible = !smiling && p.lid > 0.2;
          o.pupil.position.set(p.lookX * e.w * 0.18, -p.lookY * e.h * 0.18, 4 * k);
          o.pupil.scale.set(r * 0.54, r * 0.54, 2.6 * k);
        }
      });

      if (mouth) {
        const m = mouthSpot(a);
        mouth.g.position.set(m.x, -m.y, m.z + 2.5 * k);
        mouth.g.quaternion.setFromUnitVectors(Z, normal.set(m.nx, -m.ny, m.nz));
        mouth.open.visible = p.mouth > 0.08;
        mouth.line.visible = !mouth.open.visible;
        mouth.open.scale.set((7 + p.mouth * 2) * k, (2.5 + p.mouth * 9) * k, 2.4 * k);
        mouth.line.scale.set(k, k * (p.slant > 0.5 ? -1 : 1), k);
      }
    };
  }

  return {
    render(c: BotConfig, p: Pose, size: number, ratio = 1) {
      const k = JSON.stringify(c);
      if (k !== built) { built = k; build(c); }
      const px = Math.round(size * ratio);
      if (canvas.width !== px) renderer.setSize(px, px, false);
      update(p);
      renderer.render(scene, camera);
    },
    dispose() {
      trash.forEach((t) => t.dispose());
      shadow.geometry.dispose();
      (shadow.material as THREE.Material).dispose();
      shadowMap.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // browsers allow about 16 at once
    },
  };
}

export type Bot3DProps = {
  config: BotConfig;
  state?: BotState;
  /** Head and eyes track the pointer. */
  follow?: boolean;
  /** Seconds to offset the loop, so several bots do not move in unison. */
  offset?: number;
  className?: string;
  label?: string;
  /** Called when WebGL is unavailable, so you can show something else. */
  onUnavailable?: () => void;
};

export function Bot3D({ config, state = "idle", follow = false, offset = 0, className, label, onUnavailable }: Bot3DProps) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef({ config, state, follow, offset, from: state, at: -10 });
  const fail = useRef(onUnavailable);

  useEffect(() => {
    const l = live.current;
    if (l.state !== state) { l.from = l.state; l.at = performance.now() / 1000; }
    Object.assign(l, { config, state, follow, offset });
    fail.current = onUnavailable;
  });

  useEffect(() => {
    const el = host.current!;
    // A fresh canvas per mount: a disposed WebGL context cannot be reused.
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%";
    let bot: ReturnType<typeof createBot3D>;
    try { bot = createBot3D(canvas); } catch { fail.current?.(); return; }
    el.append(canvas);

    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const aim = { x: 0, y: 0, on: 0 }, gaze = { x: 0, y: 0, on: 0 };
    let raf = 0, visible = true, last = 0, size = el.clientWidth;

    const onMove = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      const reach = Math.max(innerWidth, innerHeight) * 0.45;
      aim.x = Math.max(-1, Math.min(1, (e.clientX - b.x - b.width / 2) / reach));
      aim.y = Math.max(-1, Math.min(1, (e.clientY - b.y - b.height / 2) / reach));
      aim.on = 1;
    };
    const onLeave = () => { aim.on = 0; };
    const frame = (ms: number) => {
      raf = requestAnimationFrame(frame);
      const s = ms / 1000;
      if (!visible || !size) return;
      const ease = 1 - Math.exp(-Math.min(0.1, s - last) * 9);
      last = s;
      const l = live.current;
      let pose = still.matches ? poseAt(l.state, 0.6) : blendPose(l.from, l.state, s + l.offset, s - l.at);
      if (l.follow && !still.matches && l.state !== "asleep") {
        for (const key of ["x", "y", "on"] as const) gaze[key] += (aim[key] - gaze[key]) * ease;
        pose = withGaze(pose, gaze.x, gaze.y, gaze.on * (l.state === "thinking" ? 0.35 : 0.9));
      }
      bot.render(l.config, pose, size, Math.min(devicePixelRatio, 2));
    };
    raf = requestAnimationFrame(frame);

    const sized = new ResizeObserver(() => { size = el.clientWidth; });
    sized.observe(el);
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    seen.observe(el);
    addEventListener("pointermove", onMove);
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      sized.disconnect();
      seen.disconnect();
      removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      bot.dispose();
      canvas.remove();
    };
  }, []);

  return <div ref={host} className={className} style={{ aspectRatio: "1" }} role={label ? "img" : undefined} aria-label={label} />;
}
