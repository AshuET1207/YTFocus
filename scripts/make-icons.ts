import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const SIZES = [16, 32, 48, 128];
const SS = 4; // supersampling for smooth edges

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

// Blue rounded square with a white "play" triangle.
const R = 0.22;
const inSquare = (u: number, v: number) => {
  const dx = Math.max(R - u, u - (1 - R), 0);
  const dy = Math.max(R - v, v - (1 - R), 0);
  return dx * dx + dy * dy <= R * R;
};
const TRI: [number, number][] = [[0.38, 0.27], [0.38, 0.73], [0.76, 0.5]];
const side = (u: number, v: number, a: [number, number], b: [number, number]) =>
  (u - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (v - b[1]);
const inTriangle = (u: number, v: number) => {
  const d1 = side(u, v, TRI[0]!, TRI[1]!);
  const d2 = side(u, v, TRI[1]!, TRI[2]!);
  const d3 = side(u, v, TRI[2]!, TRI[0]!);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
};

function render(size: number): Buffer {
  const rows: Buffer[] = [];
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 4); // filter byte 0 + RGBA
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let j = 0; j < SS; j++) {
        for (let i = 0; i < SS; i++) {
          const u = (x + (i + 0.5) / SS) / size;
          const v = (y + (j + 0.5) / SS) / size;
          if (!inSquare(u, v)) continue;
          const white = inTriangle(u, v);
          r += white ? 255 : 37;
          g += white ? 255 : 99;
          b += white ? 255 : 235;
          a += 1;
        }
      }
      const o = 1 + x * 4;
      if (a > 0) {
        row[o] = Math.round(r / a);
        row[o + 1] = Math.round(g / a);
        row[o + 2] = Math.round(b / a);
      }
      row[o + 3] = Math.round((a / (SS * SS)) * 255);
    }
    rows.push(row);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(Buffer.concat(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

mkdirSync("public/icons", { recursive: true });
for (const s of SIZES) {
  writeFileSync(`public/icons/icon-${s}.png`, render(s));
  console.log(`wrote public/icons/icon-${s}.png`);
}