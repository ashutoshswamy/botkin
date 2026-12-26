import { crc32, deflateRawSync } from "node:zlib";
import { STATES } from "./bot.ts";
import { collectionSource, componentName, svgSource, type Collection, type Sources } from "./cast.ts";

/** A plain ZIP archive. Dates are fixed, so the same files always give the same bytes. */
export function zip(files: [path: string, content: string][]) {
  const body: Buffer[] = [], index: Buffer[] = [];
  let offset = 0;
  for (const [path, content] of files) {
    const name = Buffer.from(path), raw = Buffer.from(content), data = deflateRawSync(raw);
    // Shared by both headers: version, UTF-8 names, deflate, time, date (1 Jan 1980), checksum, sizes, name length, extra length.
    const meta = Buffer.alloc(26);
    [20, 0x800, 8, 0, 0x21].forEach((v, i) => meta.writeUInt16LE(v, i * 2));
    [crc32(raw), data.length, raw.length].forEach((v, i) => meta.writeUInt32LE(v, 10 + i * 4));
    meta.writeUInt16LE(name.length, 22);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(offset, 10);
    body.push(Buffer.from("PK\x03\x04"), meta, name, data);
    index.push(Buffer.from("PK\x01\x02\x14\x00"), meta, tail, name);
    offset += 30 + name.length + data.length;
  }
  const directory = Buffer.concat(index), end = Buffer.alloc(22);
  end.write("PK\x05\x06");
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...body, directory, end]);
}

/** Everything a project needs from one collection: each bot in each state as SVG, plus both components. */
export function packFiles(collection: Collection, sources: Sources, license: string): [string, string][] {
  const { name, slug, bots } = collection, tag = componentName(name);
  const [a] = bots;
  return [
    ["README.txt", `${name}: ${bots.length} animated bot avatars from Botkin

svg/<state>/<name>.svg   still pictures, for example svg/idle/${a.name.toLowerCase()}.svg
react/${tag}.tsx         animated, flat. Needs only React.
react/${tag}3D.tsx       animated, 3D. Also needs: npm i three @types/three

  import ${tag} from "./${tag}";
  <${tag} name="${a.name}" state="thinking" size={96} />

States: ${STATES.join(", ")}
Names:  ${bots.map((x) => x.name).join(", ")}

The same bots are on npm: npm i botkin

MIT licence, see LICENSE.txt. You may use the bots in your own projects, paid ones included.

To add or change a bot, edit the "bots" list in either component.
`],
    ["LICENSE.txt", license],
    [`react/${tag}.tsx`, collectionSource(collection, "flat", sources)],
    [`react/${tag}3D.tsx`, collectionSource(collection, "3d", sources)],
    ...STATES.flatMap((s) => bots.map((x): [string, string] => [`svg/${s}/${x.name.toLowerCase()}.svg`, svgSource(x.config, s, 512)])),
  ].map(([p, c]) => [`${slug}/${p}`, c]);
}
