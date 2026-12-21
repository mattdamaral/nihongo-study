// The beach: one open scene, the sea on the left and the sand on the right. Drawn back to front.
import { again, draw, letters, once, shadow, type Art } from './kit';
import { block, DARKWOOD, EDGE, inSpot, line, NAVY, poly, STEEL, WHITE, WOOD, type Material, type Point, type Spot } from './iso';

const W = 11;
const D = 9;

const SAND = '#e6c88a';
const RED: Material = { z: '#d9735a', y: '#b5402f', x: '#963528' };
const STONE: Material = { z: '#d8d0bf', y: '#c9c2b4', x: '#aaa294' };
const LIGHT: Material = { z: '#fff5d6', y: '#fbe6b0', x: '#e9cf9f' };

const { put, shelf, finish } = draw('beach');

const pane = (s: Spot, [u, b, z]: Point, [w, h]: readonly [number, number], fill: string) =>
  poly([inSpot(s, u, b, z), inSpot(s, u + w, b, z), inSpot(s, u + w, b, z + h), inSpot(s, u, b, z + h)], fill);
const top = (s: Spot, [u, b, z]: Point, [w, d]: readonly [number, number], fill: string) =>
  poly([inSpot(s, u, b, z), inSpot(s, u + w, b, z), inSpot(s, u + w, b + d, z), inSpot(s, u, b + d, z)], fill);

/** Where the water meets the sand, at each step along y. */
const shore = (y: number) => 3.25 + 0.22 * Math.sin(y * 1.1);
const along = (dx: number) => Array.from({ length: 19 }, (_, i): Point => [shore((i * D) / 18) + dx, (i * D) / 18, 0]);

function ground(): string {
  const edge = along(0);
  const dots = [[4.2, 2.6], [5.6, 1.2], [6.1, 7.2], [7.4, 6.6], [8.8, 3.9], [4.8, 5.4], [9.9, 7.1], [5.2, 3.1], [7.9, 4.4], [3.9, 7.9]];
  return (
    // The sides of the slab, and the top.
    poly([[0, D, 0], [shore(D), D, 0], [shore(D), D, -0.4], [0, D, -0.4]], '#1f5878') +
    poly([[shore(D), D, 0], [W, D, 0], [W, D, -0.4], [shore(D), D, -0.4]], '#a8864e') +
    poly([[W, 0, 0], [W, D, 0], [W, D, -0.4], [W, 0, -0.4]], '#8a6a3b') +
    poly([[0, 0, 0], ...edge, [0, D, 0]], '#2f7fa3') +
    poly([...along(-1.3), ...along(0).reverse()], '#3d9fc0') +
    poly([...along(-0.55), ...along(0).reverse()], '#7fcfd8') +
    poly([...edge, [W, D, 0], [W, 0, 0]], SAND) +
    poly([...along(0), ...along(0.4).reverse()], '#d4b277') +
    line(along(-0.06), '#ffffff', 4, 'opacity=".9"') +
    line(along(-0.5), '#ffffff', 2.4, 'opacity=".5"') +
    line(along(-1.2), '#ffffff', 2, 'opacity=".25"') +
    dots.map(([x, y]) => poly([[x!, y!, 0], [x! + 0.08, y!, 0], [x! + 0.08, y! + 0.05, 0], [x!, y! + 0.05, 0]], '#c9a86a')).join('')
  );
}

/** A round bush. */
const bush = (x: number, y: number, size = 1) =>
  `<g transform="translate(${(x - y) * 86.6} ${(x + y) * 56}) scale(${size})">${[[-22, -16, 22], [18, -18, 24], [0, -34, 24], [-6, -12, 18], [10, -8, 16]].map(([cx, cy, r], i) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${['#3f6f4a', '#4f8256', '#5d9163', '#47774f', '#6fa573'][i]}"/>`).join('')}</g>`;

/** A beach umbrella: a pole and a striped cone. */
function umbrella(x: number, y: number, r = 1, z = 1.9): string {
  const n = 10;
  const rim = Array.from({ length: n }, (_, i): Point => [x + r * Math.cos((i * 2 * Math.PI) / n), y + r * Math.sin((i * 2 * Math.PI) / n), z]);
  const tip: Point = [x, y, z + 0.38];
  // The far side first.
  const parts = rim.map((p, i) => ({ i, p, q: rim[(i + 1) % n]!, depth: p[0] + p[1] + rim[(i + 1) % n]![0] + rim[(i + 1) % n]![1] })).sort((a, b) => a.depth - b.depth);
  return (
    line([[x, y, 0], [x, y, z + 0.3]], '#dbe6e6', 5) +
    parts.map(({ i, p, q }) => poly([p, q, tip], i % 2 ? '#fdf8ec' : '#2f6f92')).join('') +
    line([...rim, rim[0]!], '#163f58', 1.6)
  );
}

function sea(): string {
  const s: Spot = { face: 'x', at: [3, 6.6] };
  return shelf(
    'sea',
    s,
    [5.6, 2.8, 1.4],
    put(s, 'ヨット', { at: [4.2, 2.1, 0], room: [1.1, 1.2], scale: 1.05, thick: 0.25 }) +
      line([inSpot(s, 1.1, 1.35, 0.1), inSpot(s, 3.7, 1.35, 0.1)], '#f0c765', 2.4) +
      put(s, 'ブイ', { at: [2.4, 1.35, 0], room: [3.2, 0.42], count: 4, gap: 0.85, scale: 0.75, thick: 0.28 }) +
      put(s, '浮き輪', { at: [3.6, 0.55, 0], room: [0.8, 0.8], flat: true, scale: 1, thick: 0.1 }) +
      put(s, '波', { at: [1.5, 0.45, 0], room: [1.2, 0.56], scale: 1, thick: 0.35 }),
    0.5,
  );
}

function lifeguard(): string {
  const s: Spot = { face: 'y', at: [3.5, 2.9] };
  const leg = (u: number, b: number) => block(s, [u, b, 0], [0.1, 0.1, 1.5], WHITE);
  return shelf(
    'lifeguard',
    s,
    [1.7, 2.2, 3.6],
    shadow({ face: 'y', at: [3.6, 2.15] }, [1.4, 1.3, 0]) +
      leg(0.25, 1.85) +
      leg(1.35, 1.85) +
      leg(0.25, 0.75) +
      leg(1.35, 0.75) +
      block(s, [0.15, 0.75, 1.5], [1.4, 1.3, 0.1], WOOD, EDGE) +
      block(s, [0.3, 1.15, 1.6], [1.1, 0.8, 0.85], WHITE) +
      pane(s, [0.62, 1.14, 1.95], [0.46, 0.12], '#c9574a') +
      pane(s, [0.79, 1.14, 1.8], [0.12, 0.42], '#c9574a') +
      block(s, [0.2, 1.05, 2.45], [1.3, 1, 0.1], RED) +
      put(s, '旗', { at: [1.25, 1.55, 2.55], room: [0.7, 0.98], scale: 0.8, thick: 0.03 }) +
      put(s, 'ライフガード', { at: [0.6, 0.95, 1.6], room: [0.68, 1.04], scale: 0.58, thick: 0.08 }) +
      [0.17, 0.85, 1.53].map((u) => line([inSpot(s, u, 0.77, 1.6), inSpot(s, u, 0.77, 1.95)], '#fdf8ec', 3)).join('') +
      line([inSpot(s, 0.17, 0.77, 1.95), inSpot(s, 1.53, 0.77, 1.95)], '#fdf8ec', 4) +
      put(s, '双眼鏡', { at: [1.2, 0.74, 1.95], room: [0.7, 0.42], scale: 0.8, thick: 0.08 }) +
      // The ladder.
      [1.08, 1.42].map((u) => line([inSpot(s, u, 0.75, 1.5), inSpot(s, u, 0.1, 0)], '#dbe6e6', 4)).join('') +
      [0.3, 0.6, 0.9, 1.2].map((z) => line([inSpot(s, 1.08, 0.1 + (z * 0.65) / 1.5, z), inSpot(s, 1.42, 0.1 + (z * 0.65) / 1.5, z)], '#dbe6e6', 3)).join('') +
      put(s, '救急箱', { at: [0.4, 0.3, 0], room: [0.7, 0.5], scale: 0.85, thick: 0.3 }),
    0.6,
  );
}

function hut(): string {
  const s: Spot = { face: 'y', at: [6.8, 3.3] };
  const deck = 0.35;
  const counter = deck + 0.95;
  const stripes = Array.from({ length: 8 }, (_, i) => {
    const [u, w] = [0.4 + i * 0.425, 0.425];
    return poly([inSpot(s, u, 1.3, 2.62), inSpot(s, u + w, 1.3, 2.62), inSpot(s, u + w, 2.95, 3.05), inSpot(s, u, 2.95, 3.05)], i % 2 ? '#fdf8ec' : '#2f6f92') + pane(s, [u, 1.3, 2.4], [w, 0.22], i % 2 ? '#e3e6e0' : '#1f5878');
  }).join('');
  return shelf(
    'hut',
    s,
    [4, 3.1, 3.1],
    block(s, [0, 0, 0], [4, 3.1, deck], WOOD) +
      Array.from({ length: 13 }, (_, i) => line([inSpot(s, 0.3 + i * 0.3, 0, deck), inSpot(s, 0.3 + i * 0.3, 3.1, deck)], '#ad7843', 1.6)).join('') +
      block(s, [0.4, 2.7, deck], [3.4, 0.3, 2.2], DARKWOOD) +
      block(s, [0.7, 2.6, 1.55], [2.8, 0.1, 0.05], WOOD) +
      again(s, 'ラムネ', [1, 2.62, 1.6], 0.7, 0.1) +
      again(s, 'ラムネ', [1.3, 2.62, 1.6], 0.7, 0.1) +
      again(s, 'かき氷', [2.4, 2.62, 1.6], 0.7, 0.1) +
      again(s, 'かき氷', [2.8, 2.62, 1.6], 0.7, 0.1) +
      block(s, [0.5, 1.55, deck], [3.2, 0.5, counter - deck - 0.06], WOOD) +
      [1.3, 2.1, 2.9].map((u) => line([inSpot(s, u, 1.55, deck + 0.08), inSpot(s, u, 1.55, counter - 0.12)], '#8f5e35', 3)).join('') +
      block(s, [0.45, 1.5, counter - 0.06], [3.3, 0.6, 0.06], { z: '#f6e6c6', y: '#dcc193', x: '#c3a473' }, '#f6ecd8') +
      put(s, 'かき氷', { at: [1.2, 1.75, counter], room: [0.85, 0.66], scale: 0.95, thick: 0.2 }) +
      put(s, '焼きそば', { at: [2.1, 1.7, counter], room: [0.85, 0.5], scale: 1.05, thick: 0.4 }) +
      put(s, 'ラムネ', { at: [3, 1.75, counter], room: [0.85, 0.7], count: 2, gap: 0.3, scale: 0.95, thick: 0.12 }) +
      [0.45, 3.65].map((u) => block(s, [u, 1.45, deck], [0.1, 0.1, 2.27], DARKWOOD)).join('') +
      stripes +
      [0.5, 3.7].map((u) => block(s, [u - 0.08, 1.4, 2.1], [0.18, 0.18, 0.26], LIGHT)).join('') +
      letters(s, [2.1, 1.28, 2.43], 17, '海の家', '#0b2233') +
      put(s, 'メニュー', { at: [0.4, 0.45, deck], room: [0.8, 1.05], scale: 1, thick: 0.25 }) +
      // Rope along the edge of the deck.
      [2.6, 3.25, 3.9].map((u) => block(s, [u, 0.05, deck], [0.08, 0.08, 0.5], DARKWOOD)).join('') +
      line([inSpot(s, 2.64, 0.06, deck + 0.45), inSpot(s, 3.29, 0.06, deck + 0.35), inSpot(s, 3.94, 0.06, deck + 0.45)], '#e9cf9f', 3),
    0.5,
  );
}

function umbrellas(): string {
  const s: Spot = { face: 'y', at: [4.2, 6.3] };
  const CHAIR: Material = { z: '#57a0bd', y: '#2f6f92', x: '#255d7d' };
  const lounger = (u: number) => {
    const back = (k: number): Point => inSpot(s, u + k * 0.56 - 0.28, 2.25, 0.95);
    return (
      shadow({ face: 'y', at: [4.2 + u - 0.28, 6.3 - 0.8] }, [0.56, 1.5, 0]) +
      [0.85, 1.85].map((b) => block(s, [u - 0.28, b, 0], [0.05, 0.05, 0.26], STEEL) + block(s, [u + 0.23, b, 0], [0.05, 0.05, 0.26], STEEL)).join('') +
      poly([inSpot(s, u - 0.28, 1.9, 0.32), inSpot(s, u + 0.28, 1.9, 0.32), back(1), back(0)], CHAIR.y) +
      line([back(0), back(1)], '#fdf8ec', 2) +
      block(s, [u - 0.28, 0.8, 0.26], [0.56, 1.1, 0.06], CHAIR) +
      [1.05, 1.3, 1.55].map((b) => line([inSpot(s, u - 0.26, b, 0.32), inSpot(s, u + 0.26, b, 0.32)], '#fdf8ec', 1.6)).join('')
    );
  };
  return shelf(
    'parasols',
    s,
    [3.1, 2.9, 2.5],
    put(s, 'タオル', { at: [2.5, 0.25, 0], room: [0.9, 0.6], flat: true, scale: 1.3, thick: 0.01 }) +
      put(s, 'ビーチチェア', { at: [0.85, 0.8, 0], room: [1.5, 0.95], count: 2, gap: 0.8, solid: lounger }) +
      put(s, '帽子', { at: [1.25, 1.05, 0.32], room: [0.7, 0.5], scale: 0.7, thick: 0.25 }) +
      put(s, 'サングラス', { at: [2.45, 0.32, 0.01], room: [0.62, 0.45], flat: true, scale: 0.8, thick: 0.03 }) +
      put(s, '日焼け止め', { at: [2.95, 0.95, 0], room: [0.62, 0.7], scale: 0.85, thick: 0.12 }) +
      umbrella(...(inSpot(s, 0.85, 1.25, 0).slice(0, 2) as [number, number]), 0.95) +
      umbrella(...(inSpot(s, 2.6, 1.9, 0).slice(0, 2) as [number, number]), 0.8, 1.7),
    0.6,
    -0.4,
  );
}

function showers(): string {
  const s: Spot = { face: 'y', at: [8.3, 6.5] };
  return shelf(
    'showers',
    s,
    [2.5, 2.5, 2.7],
    top(s, [0, 0, 0.01], [2.5, 2.5], '#c9c2b4') +
      [0.5, 1, 1.5, 2].map((u) => line([inSpot(s, u, 0, 0.01), inSpot(s, u, 2.5, 0.01)], '#b3aa98', 1.6)).join('') +
      shadow({ face: 'y', at: [8.75, 4.9] }, [2.05, 0.9, 0]) +
      block(s, [0.45, 1.6, 0], [2.05, 0.9, 2.3], STONE) +
      block(s, [0.35, 1.5, 2.3], [2.25, 1.1, 0.15], NAVY, EDGE) +
      put(s, '更衣室', { at: [0.97, 1.58, 0.12], room: [0.92, 1.42], scale: 1, thick: 0.02 }) +
      again(s, '更衣室', [1.98, 1.58, 0.12], 1, 0.02) +
      [0.47, 1.48, 2.48].map((u) => block(s, [u - 0.05, 1.45, 1.75], [0.12, 0.12, 0.2], LIGHT)).join('') +
      // A shower in the open.
      block(s, [0.12, 1, 0], [0.1, 0.1, 2], STEEL) +
      line([inSpot(s, 0.17, 1.05, 1.98), inSpot(s, 0.17, 0.7, 1.98)], '#b4cbd0', 5) +
      block(s, [0.05, 0.55, 1.88], [0.24, 0.24, 0.06], STEEL) +
      on0(s, [0.17, 0.67, 0.012]) +
      put(s, '水着', { at: [0.17, 0.98, 0.95], room: [0.62, 0.8], scale: 0.8, thick: 0.03 }) +
      put(s, 'サンダル', { at: [1.3, 0.25, 0.01], room: [0.5, 0.6], flat: true, scale: 0.8, thick: 0.04 }),
    0.6,
  );
}

/** The drain under the open shower. */
const on0 = (s: Spot, [u, b, z]: Point) => top(s, [u - 0.1, b - 0.1, z], [0.2, 0.2], '#8f877a');

function sand(): string {
  const s: Spot = { face: 'y', at: [3.6, 8.8] };
  return shelf(
    'sand',
    s,
    [2.8, 2.3, 1.1],
    put(s, '砂の城', { at: [1.2, 1.2, 0], room: [0.96, 0.84], scale: 1, thick: 0.55 }) +
      put(s, 'ビーチボール', { at: [0.4, 0.35, 0], room: [0.62, 0.62], scale: 0.85, thick: 0.12 }) +
      put(s, 'バケツ', { at: [2.2, 1.3, 0], room: [0.66, 0.6], scale: 0.9, thick: 0.3 }) +
      put(s, '貝殻', { at: [1.3, 0.25, 0], room: [0.6, 0.45], scale: 0.65, thick: 0.05 }) +
      put(s, 'スコップ', { at: [2.25, 0.45, 0], room: [0.6, 0.7], scale: 0.8, thick: 0.06 }),
    0.2,
  );
}

function rental(): string {
  const s: Spot = { face: 'y', at: [6.7, 9] };
  return shelf(
    'rental',
    s,
    [4.1, 2.1, 1.9],
    put(s, 'カヤック', { at: [0.75, 0.12, 0], room: [1.4, 1.9], count: 2, gap: 0.75, flat: true, scale: 0.85, thick: 0.18 }) +
      put(s, 'パドル', { at: [1.6, 0.1, 0], room: [0.3, 1.45], flat: true, scale: 0.8, thick: 0.04 }) +
      [2, 3.45].map((u) => block(s, [u, 1.62, 0], [0.1, 0.1, 1.5], DARKWOOD)).join('') +
      block(s, [1.95, 1.6, 1.3], [1.65, 0.1, 0.32], WOOD, EDGE) +
      letters(s, [2.78, 1.58, 1.37], 19, 'レンタル', '#0b2233') +
      put(s, 'サーフボード', { at: [2.75, 1.52, 0], room: [1.3, 1.62], count: 3, gap: 0.42, scale: 0.95, thick: 0.06 }) +
      block(s, [3.7, 1.7, 0], [0.1, 0.1, 1.4], DARKWOOD) +
      block(s, [3.45, 1.65, 1.32], [0.6, 0.06, 0.06], DARKWOOD) +
      put(s, 'ライフジャケット', { at: [3.75, 1.6, 0.6], room: [0.74, 0.8], scale: 0.85, thick: 0.12 }),
    0.2,
  );
}

export const beach = once((): Art =>
  finish(
    ground() +
      bush(10.6, 0.4, 1.3) +
      bush(10.7, 3.6, 1.1) +
      sea() +
      lifeguard() +
      bush(6.2, 0.5, 1.1) +
      hut() +
      umbrellas() +
      showers() +
      bush(10.8, 7.2, 1.2) +
      sand() +
      rental(),
    [W, D, 1.3],
    0.5,
  ),
);
