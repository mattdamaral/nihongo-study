// The convenience store: one drawing, with the shelves and products tappable right where they're drawn.
import { draw, even, glass, once, plant, shadow, unit, type Art } from './kit';
import { block, EDGE, inSpot, IVORY, line, NAVY, onFace, poly, STEEL, TEAL, type Point, type Spot } from './iso';

const SIZE = 10;
const WALL = 3;

const { put, shelf, finish } = draw('konbini');

// --- Furniture ---

function drinks(): string {
  const s: Spot = { face: 'x', at: [1.1, 6.3] };
  const size: Point = [5, 1.1, 2.85];
  const rows = [['牛乳', 'ビール'], ['ジュース', 'コーヒー'], ['水', 'お茶', 'コーラ']];
  const art = unit(
    s,
    size,
    [0.2, 1.06, 1.92],
    (i) =>
      rows[i]!.map((word) => {
        const n = rows[i]!.length;
        return put(s, word, { at: [even(rows[i]!, 4.75, word, 0.22), 0.22, [0.2, 1.06, 1.92][i]!], room: [4.75 / n - 0.06, 0.78], count: n === 3 ? 4 : 6, gap: n === 3 ? 0.37 : 0.38, scale: 1.12 });
      }).join(''),
    NAVY,
    '#3b7f8c',
  );
  return shelf('drinks', s, size, art + [0, 1, 2].map((i) => glass(s, [(i * 5) / 3, 0, 0.1], [5 / 3, 2.7])).join('') + [0, 1, 2].map((i) => line([inSpot(s, (i * 5) / 3 + 0.12, 0, 1.2), inSpot(s, (i * 5) / 3 + 0.12, 0, 1.75)], '#f6ecd8', 5)).join(''), 0.25);
}

function daily(): string {
  const s: Spot = { face: 'x', at: [0.95, 9.3] };
  const size: Point = [2.45, 0.95, 2.1];
  const rows = [['電池', '歯ブラシ'], ['マスク', 'ティッシュ'], ['雑誌']];
  const z = [0.16, 0.8, 1.42];
  const art = unit(s, size, z, (i) =>
    rows[i]!.map((word, k) => {
      const one = rows[i]!.length === 1;
      return put(s, word, { at: [one ? 1.27 : 0.72 + k * 1.1, 0.16, z[i]!], room: [one ? 2.2 : 1.06, 0.6], count: one ? 4 : word === '歯ブラシ' ? 3 : 2, gap: word === '歯ブラシ' ? 0.3 : 0.48, scale: word === '歯ブラシ' ? 0.86 : word === 'ティッシュ' || word === 'マスク' ? 0.82 : 0.86, thick: 0.12 });
    }).join(''),
  );
  // The umbrella stand, past the near end.
  const rack = block(s, [-0.6, 0.1, 0], [0.5, 0.45, 0.42], NAVY, EDGE);
  return shelf('daily', { ...s, at: [0.95, 9.9] }, [3.05, 0.95, 2.1], art + put(s, '傘', { at: [-0.35, 0.32, 0.24], room: [0.56, 1.05], count: 3, gap: 0.15, scale: 1.05, thick: 0.05 }) + rack, 0.3);
}

function bread(): string {
  const s: Spot = { face: 'y', at: [1.2, 0.95] };
  const size: Point = [2.5, 0.95, 2.15];
  const rows = [['あんパン'], ['メロンパン', 'カレーパン'], ['食パン', 'パン']];
  const z = [0.2, 0.82, 1.45];
  return shelf(
    'bread',
    s,
    size,
    unit(s, size, z, (i) => rows[i]!.map((word) => put(s, word, { at: [even(rows[i]!, 2.3, word, 0.04), 0.16, z[i]!], room: [2.3 / rows[i]!.length - 0.04, 0.56], count: rows[i]!.length === 1 ? 4 : 2, gap: 0.55, scale: word === 'カレーパン' || word === 'パン' ? 0.86 : 1 })).join(''), TEAL, '#7b5730'),
    0.2,
  );
}

function atm(): string {
  const s: Spot = { face: 'y', at: [3.95, 0.85] };
  const size: Point = [2.95, 0.85, 1.85];
  const p = (u: number, z: number) => inSpot(s, u, 0, z);
  const machine =
    shadow(s, [1.05, 0.85, 0]) +
    block(s, [0, 0, 0], [1.05, 0.85, 1.85], TEAL, EDGE) +
    poly([p(0.12, 1.28), p(0.93, 1.28), p(0.93, 1.72), p(0.12, 1.72)], '#0b2233') +
    `<text transform="${onFace('y', p(0.525, 1.38))}" font-size="30" font-weight="900" fill="#e9cf9f" text-anchor="middle">ATM</text>` +
    poly([p(0.1, 0.72), p(0.95, 0.72), p(0.95, 1.2), p(0.1, 1.2)], '#143c55') +
    poly([p(0.2, 0.74), p(0.85, 0.74), p(0.85, 0.8), p(0.2, 0.8)], '#04121d') +
    poly([p(0.1, 0.16), p(0.95, 0.16), p(0.95, 0.62), p(0.1, 0.62)], '#143c55') +
    poly([p(0.15, 0.18), p(0.9, 0.18), p(0.9, 0.24), p(0.15, 0.24)], '#04121d');
  return shelf(
    'atm',
    s,
    size,
    machine +
      put(s, 'カード', { at: [0.525, -0.02, 0.77], room: [1.05, 0.52], scale: 1.15, thick: 0.02 }) +
      put(s, '現金', { at: [0.525, -0.02, 0.2], room: [1.05, 0.5], scale: 1.1, thick: 0.02 }) +
      shadow({ ...s, at: [5.15, 0.85] }, [1, 0.6, 0]) +
      put(s, 'コピー機', { at: [1.7, 0.05, 0], room: [1.02, 1.2], thick: 0.5 }) +
      shadow({ ...s, at: [6.27, 0.85] }, [0.6, 0.4, 0]) +
      put(s, 'ゴミ箱', { at: [2.6, 0.05, 0], room: [0.7, 0.95], thick: 0.42, scale: 1.05 }),
  );
}

function register(): string {
  const s: Spot = { face: 'y', at: [5.5, 3.5] };
  const size: Point = [4.3, 0.95, 1.75];
  const p = (u: number, b: number, z: number) => inSpot(s, u, b, z);
  const top = 1.05;
  // Behind the counter: the clerk and a wall shelf.
  const clerk = put(s, '店員', { at: [3.2, 1.35, 0], room: [0.75, 1.95], scale: 1.1, thick: 0.1 });
  const counter =
    shadow(s, [4.3, 0.95, 0]) +
    block(s, [0, 0, 0], [4.3, 0.95, top - 0.1], NAVY) +
    block(s, [-0.04, -0.06, top - 0.1], [4.38, 1.04, 0.1], { ...IVORY, z: '#e6cfa0' }, '#f6ecd8') +
    line([p(0.1, 0, 0.2), p(4.2, 0, 0.2)], '#5fb3b3', 4);
  // The warmer: a lit glass box holding the steamed buns and fried chicken.
  const warmer =
    block(s, [0.1, 0.12, top], [1.62, 0.66, 0.08], TEAL) +
    poly([p(0.1, 0.78, top), p(1.72, 0.78, top), p(1.72, 0.78, 1.72), p(0.1, 0.78, 1.72)], '#8a6335') +
    poly([p(0.1, 0.12, top), p(0.1, 0.78, top), p(0.1, 0.78, 1.72), p(0.1, 0.12, 1.72)], '#6e4c28') +
    put(s, '肉まん', { at: [0.51, 0.3, top + 0.08], room: [0.8, 0.58], count: 2, gap: 0.36, scale: 0.86 }) +
    put(s, '唐揚げ', { at: [1.31, 0.3, top + 0.08], room: [0.8, 0.58], count: 2, gap: 0.37, scale: 0.92, thick: 0.1 }) +
    glass(s, [0.1, 0.12, top], [1.62, 0.67]) +
    block(s, [0.1, 0.12, 1.72], [1.62, 0.66, 0.1], TEAL, EDGE);
  return shelf(
    'register',
    s,
    size,
    clerk +
      counter +
      warmer +
      put(s, 'おでん', { at: [2.1, 0.2, top], room: [0.72, 0.5], scale: 0.98, thick: 0.42 }) +
      put(s, 'レジ', { at: [3.58, 0.3, top], room: [0.72, 0.66], scale: 1.02, thick: 0.4 }) +
      put(s, 'お箸', { at: [2.84, 0.3, top], room: [0.74, 0.7], scale: 1.02, thick: 0.14 }) +
      put(s, '袋', { at: [1.15, -0.04, 0.22], room: [1.1, 0.66], count: 2, gap: 0.52, scale: 1.02, thick: 0.04 }) +
      put(s, 'レシート', { at: [3.9, -0.07, top - 0.55], room: [0.74, 0.62], scale: 1.05, thick: 0.02 }),
    0.2,
  );
}

function snacks(): string {
  const s: Spot = { face: 'y', at: [2.75, 5.15] };
  const size: Point = [3.1, 0.95, 2.05];
  const rows = [['飴', 'ガム', 'お菓子'], ['クッキー', 'せんべい'], ['ポテトチップス', 'チョコレート']];
  const z = [0.16, 0.8, 1.42];
  const three = { 飴: 0.46, ガム: 0.5, お菓子: 0.42 } as Record<string, number>;
  return shelf(
    'snacks',
    s,
    size,
    unit(s, size, z, (i) =>
      rows[i]!.map((word) => put(s, word, { at: [even(rows[i]!, 2.9, word, 0.04), 0.16, z[i]!], room: [2.9 / rows[i]!.length - 0.04, 0.6], count: three[word] ? 2 : word === 'チョコレート' ? 4 : 3, gap: three[word] ?? (word === 'チョコレート' ? 0.37 : 0.48), scale: word === 'クッキー' ? 0.78 : 0.92 })).join(''),
    ),
    0.2,
  );
}

function noodles(): string {
  const s: Spot = { face: 'y', at: [2.85, 8.2] };
  const size: Point = [3.1, 0.95, 1.95];
  const rows = [['味噌汁'], ['焼きそば', 'うどん'], ['カップ麺', 'ラーメン']];
  const z = [0.16, 0.76, 1.34];
  return shelf(
    'noodles',
    s,
    size,
    unit(s, size, z, (i) => rows[i]!.map((word) => put(s, word, { at: [even(rows[i]!, 2.9, word, 0.04), 0.16, z[i]!], room: [2.9 / rows[i]!.length - 0.04, 0.55], count: i === 0 ? 6 : word === 'カップ麺' ? 3 : 2, gap: i === 0 ? 0.48 : word === 'カップ麺' ? 0.46 : 0.64, scale: 0.98 })).join('')),
  );
}

function bento(): string {
  const s: Spot = { face: 'y', at: [6.9, 6.75] };
  const size: Point = [2.85, 1.35, 1.8];
  const p = (u: number, b: number, z: number) => inSpot(s, u, b, z);
  const deck = 0.62;
  const shelfZ = 1.16;
  const third = (i: number) => ((i + 0.5) * 2.85) / 3;
  const art =
    shadow(s, size) +
    block(s, [0, 0, 0], [2.85, 1.35, deck], NAVY, EDGE) +
    line([p(0.08, 0, 0.14), p(2.77, 0, 0.14)], '#5fb3b3', 4) +
    poly([p(0, 0, deck), p(2.85, 0, deck), p(2.85, 1.35, deck), p(0, 1.35, deck)], '#b88c52') +
    poly([p(0, 1.35, deck), p(2.85, 1.35, deck), p(2.85, 1.35, 1.8), p(0, 1.35, 1.8)], '#9a7140') +
    poly([p(0, 0, deck), p(0, 1.35, deck), p(0, 1.35, 1.8), p(0, 0.25, 1.8)], '#7b5730') +
    ['お弁当', '寿司', 'そば'].map((word, i) => put(s, word, { at: [third(i), 0.1, deck], room: [0.93, 0.74], flat: true, thick: 0.08, scale: 1.02 })).join('') +
    block(s, [0, 0.86, shelfZ - 0.06], [2.85, 0.49, 0.06], { ...IVORY, z: '#c9a56b' }) +
    ['おにぎり', 'サンドイッチ', 'サラダ'].map((word, i) => put(s, word, { at: [third(i), 1.02, shelfZ], room: [0.93, 0.58], count: 2, gap: 0.45, scale: word === 'おにぎり' ? 0.88 : 0.82, thick: 0.15 })).join('') +
    // The slanted glass front, the end pane and the glass roof.
    `<g class="glass">${poly([p(0, 0, deck), p(2.85, 0, deck), p(2.85, 0.45, 1.8), p(0, 0.45, 1.8)], '#cfeef0', 'opacity=".08"')}${poly([p(0.5, 0.45, 1.8), p(0.95, 0.45, 1.8), p(0.5, 0, deck), p(0.05, 0, deck)], '#fff', 'opacity=".08"')}${poly([p(2.85, 0, deck), p(2.85, 1.35, deck), p(2.85, 1.35, 1.8), p(2.85, 0.45, 1.8)], '#cfeef0', 'opacity=".12"')}${line([p(0, 0, deck), p(0, 0.45, 1.8), p(2.85, 0.45, 1.8), p(2.85, 0, deck), p(0, 0, deck)], EDGE, 3)}${line([p(2.85, 0.45, 1.8), p(2.85, 1.35, 1.8), p(2.85, 1.35, deck), p(2.85, 0, deck)], EDGE, 3)}</g>` +
    `<g class="glass">${poly([p(0, 0.45, 1.8), p(2.85, 0.45, 1.8), p(2.85, 1.35, 1.8), p(0, 1.35, 1.8)], '#cfeef0', 'opacity=".1"')}${line([p(0, 0.45, 1.8), p(0, 1.35, 1.8), p(2.85, 1.35, 1.8)], EDGE, 3)}</g>`;
  return shelf('bento', s, size, art);
}

function frozen(): string {
  const s: Spot = { face: 'y', at: [7.2, 9.45] };
  const size: Point = [2.55, 1.35, 1.25];
  const p = (u: number, b: number, z: number) => inSpot(s, u, b, z);
  const rim = 0.8;
  const art =
    shadow(s, size) +
    poly([p(0, 1.35, 0), p(2.55, 1.35, 0), p(2.55, 1.35, rim), p(0, 1.35, rim)], '#7fb3bd') +
    poly([p(0, 0, 0), p(0, 1.35, 0), p(0, 1.35, rim), p(0, 0, rim)], '#5f98a8') +
    poly([p(0, 0.1, 0.45), p(2.55, 0.1, 0.45), p(2.55, 1.35, 0.45), p(0, 1.35, 0.45)], '#dff0ef') +
    ['アイスクリーム', '氷', '冷凍食品'].map((word, i) => put(s, word, { at: [0.44 + i * 0.81, 0.4, word === '冷凍食品' ? 0.62 : 0.52], room: [0.82, 0.74], count: 2, gap: 0.4, scale: word === '冷凍食品' ? 0.84 : 0.92 })).join('') +
    block(s, [0, 0, 0], [2.55, 0.1, rim], { ...STEEL, y: '#e4ecea' }, EDGE) +
    block(s, [2.45, 0.1, 0], [0.1, 1.25, rim], STEEL, EDGE) +
    poly([p(0, 0, 0.3), p(2.55, 0, 0.3), p(2.55, 0, 0.42), p(0, 0, 0.42)], '#3d86a8') +
    `<text transform="${onFace('y', p(1.27, 0, 0.5))}" font-size="22" font-weight="900" fill="#3d86a8" text-anchor="middle">アイス</text>`;
  return shelf('frozen', s, size, art, -0.15);
}

// --- The room ---

function room(): string {
  const tiles = Array.from({ length: SIZE - 1 }, (_, i) => line([[i + 1, 0, 0], [i + 1, SIZE, 0]], '#1d4a63', 1.5) + line([[0, i + 1, 0], [SIZE, i + 1, 0]], '#1d4a63', 1.5)).join('');
  const band = (z: number, h: number, left: string, right: string) =>
    poly([[0, SIZE, z], [0, 0, z], [0, 0, z + h], [0, SIZE, z + h]], left) + poly([[0, 0, z], [SIZE, 0, z], [SIZE, 0, z + h], [0, 0, z + h]], right);
  const poster = (x: number, color: string) =>
    poly([[x, 0, 2.15], [x + 0.62, 0, 2.15], [x + 0.62, 0, 2.62], [x, 0, 2.62]], color) + line([[x + 0.12, 0, 2.3], [x + 0.5, 0, 2.3]], '#f6ecd8', 4);
  return (
    poly([[0, 0, 0], [SIZE, 0, 0], [SIZE, 11.1, 0], [0, 11.1, 0]], '#0c2a3d') +
    poly([[0, 0, 0], [SIZE, 0, 0], [SIZE, SIZE, 0], [0, SIZE, 0]], '#15405a') +
    poly([[1.2, 1, 0], [SIZE, 1, 0], [SIZE, SIZE, 0], [1.2, SIZE, 0]], '#194964') +
    tiles +
    band(0, WALL, '#12384f', '#174459') +
    band(2.86, 0.14, '#2d7480', '#3b8d92') +
    line([[0, SIZE, WALL], [0, 0, WALL], [SIZE, 0, WALL]], EDGE, 5) +
    line([[0, SIZE, 2.86], [0, 0, 2.86], [SIZE, 0, 2.86]], EDGE, 2) +
    line([[0, 0, 0], [0, 0, 2.86]], '#0e2d42', 3) +
    poster(4.5, '#c9574a') +
    poster(5.5, '#5fb3b3') +
    // Shelves of goods behind the counter.
    [1.35, 2].map((z) => block({ face: 'y', at: [7, 0.3] }, [0, 0, z], [2.8, 0.3, 0.06], IVORY) + Array.from({ length: 12 }, (_, i) => block({ face: 'y', at: [7, 0.26] }, [0.08 + i * 0.225, 0, z + 0.06], [0.17, 0.16, 0.32 + ((i * 7) % 3) * 0.05], [TEAL, IVORY, STEEL, NAVY][(i * 5 + (z > 1.5 ? 1 : 0)) % 4]!)).join('')).join('')
  );
}

/** The low front wall, the sliding doors and the plants, in front of everything. */
function front(): string {
  const s: Spot = { face: 'y', at: [0, SIZE + 0.12] };
  const p = (u: number, z: number, b = 0) => inSpot(s, u, b, z);
  const from = 3.2;
  const to = 5.6;
  const door = (u: number) => glass(s, [u, 0, 0.08], [1.2, 1.9]) + line([p(u + (u === from ? 1.08 : 0.12), 0.8), p(u + (u === from ? 1.08 : 0.12), 1.2)], '#f6ecd8', 5);
  return (
    block(s, [0, 0, 0], [from, 0.12, 0.3], NAVY, EDGE) +
    poly([[SIZE, 0, 0], [SIZE, SIZE, 0], [SIZE, SIZE, 0.06], [SIZE, 0, 0.06]], '#0e2d42') +
    line([[SIZE, 0, 0.06], [SIZE, SIZE, 0.06]], EDGE, 3) +
    poly([[from, SIZE + 0.2, 0], [to, SIZE + 0.2, 0], [to, SIZE + 0.95, 0], [from, SIZE + 0.95, 0]], '#c3a473') +
    poly([[from + 0.1, SIZE + 0.28, 0], [to - 0.1, SIZE + 0.28, 0], [to - 0.1, SIZE + 0.87, 0], [from + 0.1, SIZE + 0.87, 0]], '#8a6f49') +
    block(s, [from - 0.1, 0, 0], [0.1, 0.12, 2], TEAL) +
    door(from) +
    door(from + 1.2) +
    block(s, [to, 0, 0], [0.1, 0.12, 2], TEAL) +
    block(s, [from - 0.2, -0.06, 2], [to - from + 0.4, 0.3, 0.46], TEAL, EDGE) +
    `<text transform="${onFace('y', p(from + 1.2, 2.09, -0.06))}" font-size="34" font-weight="900" letter-spacing="5" fill="#f6ecd8" text-anchor="middle">コンビニ</text>` +
    block(s, [to + 0.1, 0, 0], [SIZE - to - 0.1, 0.12, 0.3], NAVY, EDGE) +
    plant(s, [2.4, -0.62, 0]) +
    plant(s, [6, -0.62, 0])
  );
}

/** A stack of shopping baskets by the door. */
const baskets = () => {
  const s: Spot = { face: 'y', at: [6.25, 8.6] };
  return shadow(s, [0.6, 0.5, 0]) + [0, 1, 2, 3].map((i) => block(s, [0, 0, 0.02 + i * 0.12], [0.6, 0.5, 0.1], i % 2 ? TEAL : STEEL, EDGE)).join('');
};

export const konbini = once(
  (): Art =>
    // Back to front.
    finish(room() + drinks() + bread() + atm() + register() + snacks() + daily() + noodles() + bento() + baskets() + frozen() + front(), [SIZE, SIZE, WALL], 1.1),
);
