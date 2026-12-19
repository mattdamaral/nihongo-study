// Draws the moon-and-waves icon into the PWA icons. Run with: npm run icons
// Uses only Node built-ins (zlib for PNG compression) so no image library is needed.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const OUT = new URL('../public/icons/', import.meta.url);
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

/** Same shapes as favicon.svg, on a 64-unit square; later circles paint over earlier ones. */
const CIRCLES: [number, number, number, string][] = [
  [32, 27, 15, '#f3e6c8'],
  [18, 60, 22, '#4f9da3'],
  [18, 60, 17, '#0f3a55'],
  [18, 60, 12, '#4f9da3'],
  [48, 62, 22, '#e3c48d'],
  [48, 62, 17, '#0f3a55'],
  [48, 62, 12, '#e3c48d'],
];
const SAMPLES = 4;

function colorAt(x: number, y: number): number[] {
  let color = '#061826';
  for (const [cx, cy, r, c] of CIRCLES) if (Math.hypot(x - cx, y - cy) <= r) color = c;
  return hex(color);
}

function renderPng(size: number): Buffer {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0];
      for (let s = 0; s < SAMPLES ** 2; s++) {
        const sx = x + ((s % SAMPLES) + 0.5) / SAMPLES;
        const sy = y + (Math.floor(s / SAMPLES) + 0.5) / SAMPLES;
        colorAt((sx * 64) / size, (sy * 64) / size).forEach((v, i) => (sum[i]! += v));
      }
      raw.set(sum.map((v) => Math.round(v / SAMPLES ** 2)), y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

writeFileSync(new URL('icon-192.png', OUT), renderPng(192));
writeFileSync(new URL('icon-512.png', OUT), renderPng(512));
writeFileSync(new URL('apple-touch-icon.png', OUT), renderPng(180));
