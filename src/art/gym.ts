// The rooms of the gym, each one its own scene. Everything is drawn back to front.
import { again, draw, glass, letters, on, once, plant, rim, room, shadow, table, unit, type Art } from './kit';
import { block, DARKWOOD, EDGE, inSpot, IVORY, line, NAVY, poly, STEEL, WHITE, WOOD, type Material, type Point, type Spot } from './iso';

const H = 3;
/** Dark walls, as in a gym at night. */
const WALLS = { left: '#262f37', right: '#313c45', trim: ['#1c4a5c', '#28606f'] } as const;
const RUBBER = { ...WALLS, floor: '#30373c', tile: '#3a4248' };
const IRON: Material = { z: '#55636c', y: '#3a4650', x: '#2a343c' };
const PAD: Material = { z: '#2f5068', y: '#1f3a4c', x: '#1a3242' };
const LEGS: Material = { z: '#c9d8d8', y: '#8fa9b0', x: '#6f939e' };
const LIGHT: Material = { z: '#fff5d6', y: '#fbe6b0', x: '#e9cf9f' };

const pane = (s: Spot, [u, b, z]: Point, [w, h]: readonly [number, number], fill: string, extra = '') =>
  poly([inSpot(s, u, b, z), inSpot(s, u + w, b, z), inSpot(s, u + w, b, z + h), inSpot(s, u, b, z + h)], fill, extra);
/** A flat surface seen from above. */
const top = (s: Spot, [u, b, z]: Point, [w, d]: readonly [number, number], fill: string) =>
  poly([inSpot(s, u, b, z), inSpot(s, u + w, b, z), inSpot(s, u + w, b + d, z), inSpot(s, u, b + d, z)], fill);
/** A padded bench, `len` long. */
const benchOf = (s: Spot, len = 1.4) =>
  shadow(s, [len, 0.5, 0]) + block(s, [len - 0.24, 0.12, 0], [0.1, 0.26, 0.4], LEGS) + block(s, [0.14, 0.12, 0], [0.1, 0.26, 0.4], LEGS) + block(s, [0, 0, 0.4], [len, 0.5, 0.12], PAD, '#57a0bd');
/** A strip of light along a wall. */
const strip = (s: Spot, u: number, w: number, z = 2.55) => block(s, [u, 0, z], [w, 0.06, 0.08], LIGHT);
/** Trees and sky through a window. */
const outside = (s: Spot, u: number, w: number, z: number, h: number) =>
  pane(s, [u, 0, z], [w, h], '#6f9fb4') +
  pane(s, [u, 0, z], [w, h * 0.45], '#3f6f62') +
  Array.from({ length: Math.round(w / 0.45) }, (_, i) => on(s.face, inSpot(s, u + 0.25 + i * 0.45, 0, z + h * 0.32), `<circle r="${18 + (i % 3) * 5}" cy="-14" fill="${['#4f8256', '#5d9163', '#3f6f4a'][i % 3]}"/>`)).join('');
const windows = (s: Spot, u: number, w: number, z = 0.5, h = 2) =>
  outside(s, u, w, z, h) +
  Array.from({ length: Math.round(w / 0.9) + 1 }, (_, i) => block(s, [u + (i * w) / Math.round(w / 0.9) - 0.03, -0.01, z], [0.06, 0.02, h], IRON)).join('') +
  block(s, [u, -0.02, z - 0.06], [w, 0.04, 0.06], IRON) +
  block(s, [u, -0.02, z + h], [w, 0.04, 0.06], IRON) +
  glass(s, [u, -0.03, z], [w, h], '#55636c');

// --- Reception ---

export const reception = once((): Art => {
  const { put, shelf, finish } = draw('gym-reception');
  const [W, D] = [8.4, 6.8];

  const shop = () => {
    const s: Spot = { face: 'y', at: [0.45, 0.9] };
    const size: Point = [2.3, 0.85, 2.3];
    const z = [0.12, 0.84, 1.54];
    return shelf(
      'shop',
      s,
      size,
      unit(
        s,
        size,
        z,
        (i) =>
          [
            put(s, 'スポーツドリンク', { at: [1.08, 0.12, z[0]!], room: [2.1, 0.64], count: 6, gap: 0.34, scale: 0.98, thick: 0.2 }),
            put(s, 'プロテイン', { at: [1.08, 0.12, z[1]!], room: [2.1, 0.6], count: 3, gap: 0.66, scale: 1.02, thick: 0.4 }),
            put(s, 'タオル', { at: [1.08, 0.1, z[2]!], room: [2.1, 0.5], count: 3, gap: 0.68, scale: 0.98, thick: 0.5 }),
          ][i]!,
        DARKWOOD,
        '#5f4836',
      ),
      0.15,
    );
  };

  /** The wooden wall with the gym's sign. */
  const sign = () => {
    const s: Spot = { face: 'y', at: [2.95, 0.06] };
    return (
      block(s, [0, 0, 0], [2.4, 0.05, 2.86], WOOD) +
      Array.from({ length: 11 }, (_, i) => line([inSpot(s, 0.12 + i * 0.216, 0, 0.05), inSpot(s, 0.12 + i * 0.216, 0, 2.8)], '#8f5e35', 4)).join('') +
      block(s, [0.45, -0.04, 1.15], [1.5, 0.04, 0.95], { z: '#0b2233', y: '#0b2233', x: '#04121d' }, EDGE) +
      on('y', inSpot(s, 1.2, -0.05, 1.62), '<path d="M-36 -34V-6M-27 -38V-2M27 -38V-2M36 -34V-6M-27 -20H27" stroke="#f6ecd8" stroke-width="7" stroke-linecap="round" fill="none"/>') +
      letters(s, [1.2, -0.05, 1.27], 26, 'GYM')
    );
  };

  const gate = () => {
    const s: Spot = { face: 'y', at: [5.6, 2.9] };
    const wall: Spot = { face: 'y', at: [5.6, 0.1] };
    const mat: Spot = { face: 'y', at: [5.6, 1.45] };
    const front: Spot = { face: 'y', at: [5.6, 2.6] };
    return shelf(
      'gate',
      s,
      [2.6, 2.9, 2.6],
      block(wall, [0.08, 0, 0], [2.44, 0.05, 2.46], NAVY, EDGE) +
        put(wall, '自動ドア', { at: [1.3, -0.01, 0], room: [2.1, 2.3], scale: 1.15, thick: 0.02 }) +
        put(mat, 'マット', { at: [1.3, 0.05, 0], room: [1.6, 0.92], flat: true, scale: 1.12, thick: 0.02 }) +
        put(front, 'ゲート', { at: [1.3, 0, 0], room: [2.3, 1.15], count: 3, gap: 0.9, scale: 1.05, thick: 0.55 }),
      0.4,
    );
  };

  const desk = () => {
    const s: Spot = { face: 'x', at: [1.45, 5.5] };
    const z = 1;
    return shelf(
      'desk',
      s,
      [3.3, 1.4, 1.95],
      put(s, 'スタッフ', { at: [1.1, 1.05, 0], room: [0.8, 1.9], scale: 1.05, thick: 0.1 }) +
        shadow(s, [3.3, 0.75, 0]) +
        block(s, [0.05, 0.05, 0], [3.2, 0.65, z - 0.1], DARKWOOD) +
        line([inSpot(s, 0.1, 0.05, 0.1), inSpot(s, 3.2, 0.05, 0.1)], '#f0cf8e', 5) +
        block(s, [0, 0, z - 0.1], [3.3, 0.72, 0.1], { ...IVORY, z: '#e6cfa0' }, '#f6ecd8') +
        put(s, '会員証', { at: [0.45, 0.3, z], room: [0.66, 0.5], scale: 0.95, thick: 0.04 }) +
        put(s, '申込書', { at: [1.85, 0.25, z], room: [0.6, 0.66], scale: 0.95, thick: 0.05 }) +
        put(s, 'パソコン', { at: [2.65, 0.4, z], room: [0.95, 0.72], scale: 1.1, thick: 0.06 }),
      0.4,
    );
  };

  const lounge = () => {
    const s: Spot = { face: 'y', at: [3.3, 6.4] };
    const blue: Material = { z: '#57a0bd', y: '#2f6f92', x: '#255d7d' };
    return shelf(
      'lounge',
      s,
      [3.4, 1.85, 1.9],
      shadow({ face: 'y', at: [3.3, 5.45] }, [2.3, 0.85, 0]) +
        block(s, [0, 0.95, 0], [2.3, 0.85, 0.1], NAVY) +
        block(s, [0, 1.55, 0.1], [2.3, 0.25, 0.85], blue) +
        block(s, [0, 0.95, 0.1], [0.24, 0.6, 0.55], blue) +
        block(s, [0.24, 0.95, 0.1], [1.82, 0.6, 0.35], blue, '#8cc0cb') +
        block(s, [2.06, 0.95, 0.1], [0.24, 0.6, 0.55], blue) +
        put(s, '観葉植物', { at: [2.85, 1.05, 0], room: [0.9, 1.2], scale: 1.05, thick: 0.12 }) +
        table(s, [0.45, 0.12], [1.4, 0.6, 0.42], WOOD) +
        put(s, '雑誌', { at: [0.85, 0.2, 0.42], room: [0.55, 0.5], flat: true, scale: 0.95, thick: 0.02 }) +
        put(s, '水筒', { at: [1.45, 0.3, 0.42], room: [0.6, 0.8], scale: 0.95, thick: 0.24 }),
      0.3,
    );
  };

  return finish(
    room([W, D, H], { ...WALLS, floor: '#a8957a', tile: '#b5a387' }) +
      strip({ face: 'x', at: [0.05, 5.6] }, 0.2, 2.8) +
      strip({ face: 'y', at: [0, 0.05] }, 5.7, 2.2) +
      sign() +
      shop() +
      gate() +
      // Hanging lights over the desk.
      [3.4, 4.6].map((y) => line([[1.1, y, 3], [1.1, y, 2.4]], '#0b2233', 3) + block({ face: 'x', at: [1.25, y + 0.15] }, [0, 0, 2.1], [0.3, 0.3, 0.32], LIGHT)).join('') +
      desk() +
      plant({ face: 'y', at: [0.15, 6.45] }, [0, 0, 0], 1.3, NAVY) +
      lounge() +
      rim([W, D], NAVY),
    [W, D, H],
  );
});

// --- Weights ---

export const weights = once((): Art => {
  const { put, shelf, finish } = draw('gym-weights');
  const [W, D] = [8.6, 6.8];

  const rack = () => {
    const s: Spot = { face: 'y', at: [0.8, 2.7] };
    const [w, h] = [3.7, 2.7];
    const post = (u: number, b: number) => block(s, [u, b, 0], [0.12, 0.12, h], IRON);
    const bench: Spot = { face: 'x', at: [3.15, 2.55] };
    return shelf(
      'rack',
      s,
      [w, 1.9, h],
      // A tree for the plates.
      block(s, [0.1, 0.6, 0], [0.62, 0.62, 0.08], IRON) +
        block(s, [0.37, 0.85, 0.08], [0.08, 0.08, 1.4], IRON) +
        again(s, 'プレート', [0.41, 0.82, 0.78], 0.8, 0.07) +
        put(s, 'プレート', { at: [0.41, 0.8, 0.1], room: [0.68, 0.66], scale: 0.95, thick: 0.08 }) +
        shadow({ face: 'y', at: [1.7, 2.6] }, [2.6, 1.7, 0]) +
        post(0.9, 1.6) +
        post(3.3, 1.6) +
        block(s, [0.9, 1.6, h - 0.12], [2.52, 0.12, 0.12], IRON) +
        block(s, [0.9, 0.2, h - 0.12], [0.12, 1.4, 0.12], IRON) +
        put(bench, 'ベンチ', { at: [0.7, 0, 0], room: [1.4, 0.55], solid: () => benchOf(bench) }) +
        put(s, 'バーベル', { at: [2.16, 0.9, 1.22], room: [2.7, 0.62], scale: 1.04, thick: 0.05 }) +
        block(s, [3.3, 0.2, h - 0.12], [0.12, 1.4, 0.12], IRON) +
        post(0.9, 0.2) +
        post(3.3, 0.2) +
        block(s, [0.9, 0.2, h - 0.12], [2.52, 0.12, 0.12], IRON) +
        [0.9, 3.3].map((u) => block(s, [u, 0.08, 1.12], [0.12, 0.12, 0.1], { ...IRON, y: '#c9574a' })).join(''),
      0.2,
      0.4,
    );
  };

  const machine = () => {
    const s: Spot = { face: 'y', at: [5.2, 1.05] };
    const tower = (u: number) => block(s, [u, 0.15, 0], [0.5, 0.8, 2.6], IRON);
    const pulley = (u: number) => inSpot(s, u, 0.45, 2.3);
    return shelf(
      'machine',
      s,
      [2.8, 0.95, 2.95],
      shadow(s, [2.8, 0.95, 0]) +
        tower(0) +
        tower(2.3) +
        block(s, [0, 0.35, 2.6], [2.8, 0.4, 0.16], IRON) +
        line([pulley(0.5), inSpot(s, 1.4, 0.45, 1.68)], '#9fb0b6', 2) +
        line([pulley(2.3), inSpot(s, 1.4, 0.45, 1.68)], '#9fb0b6', 2) +
        put(s, 'ロープ', { at: [1.4, 0.45, 0.98], room: [0.62, 0.8], scale: 1.05, thick: 0.08 }) +
        put(s, '重り', { at: [0.25, 0.13, 0.35], room: [0.58, 0.9], scale: 0.8, thick: 0.02 }) +
        again(s, '重り', [2.55, 0.13, 0.35], 0.8, 0.02) +
        put(s, '懸垂', { at: [1.4, 0.12, 2.28], room: [1.9, 0.52], scale: 1.15, thick: 0.05 }),
      0.5,
    );
  };

  const dumbbells = () => {
    const s: Spot = { face: 'x', at: [1.85, 6.4] };
    const leg = (u: number) => block(s, [u, 0.05, 0], [0.1, 0.85, 0.72], IRON);
    return shelf(
      'dumbbells',
      s,
      [2.8, 1, 1.15],
      shadow(s, [2.8, 0.95, 0]) +
        leg(2.7) +
        block(s, [0, 0.05, 0.05], [2.8, 0.85, 0.07], IRON) +
        put(s, 'ケトルベル', { at: [1.4, 0.4, 0.12], room: [2.6, 0.5], count: 4, gap: 0.64, scale: 0.85, thick: 0.38 }) +
        block(s, [0, 0.3, 0.62], [2.8, 0.6, 0.08], IRON, '#8fa9b0') +
        again(s, 'ダンベル', [0.96, 0.62, 0.7], 0.66, 0.16) +
        again(s, 'ダンベル', [1.84, 0.62, 0.7], 0.66, 0.16) +
        put(s, 'ダンベル', { at: [1.4, 0.38, 0.7], room: [2.6, 0.42], count: 4, gap: 0.66, scale: 0.66, thick: 0.16 }) +
        leg(0),
      0.2,
    );
  };

  const rest = () => {
    const s: Spot = { face: 'y', at: [5.8, 6.3] };
    const z = 0.62;
    return shelf(
      'break',
      s,
      [1.7, 1, 1.25],
      table(s, [0.1, 0.1], [1.4, 0.8, z], WOOD) +
        put(s, '水筒', { at: [0.4, 0.5, z], room: [0.6, 0.8], scale: 0.95, thick: 0.24 }) +
        put(s, 'タオル', { at: [0.95, 0.4, z], room: [0.6, 0.36], scale: 0.75, thick: 0.3 }) +
        put(s, '手袋', { at: [1.32, 0.25, z], room: [0.46, 0.44], scale: 0.8, thick: 0.06 }),
      0.2,
    );
  };

  return finish(
    room([W, D, H], RUBBER) +
      windows({ face: 'x', at: [0.05, 5.2] }, 0.3, 3.6) +
      strip({ face: 'y', at: [0, 0.05] }, 0.6, 2.6) +
      strip({ face: 'y', at: [0, 0.05] }, 4.8, 2.6) +
      machine() +
      plant({ face: 'y', at: [8.05, 0.65] }, [0, 0, 0], 1.2) +
      rack() +
      // A second bench, for sitting.
      benchOf({ face: 'y', at: [4.7, 4.3] }, 1.5) +
      dumbbells() +
      plant({ face: 'y', at: [0.15, 6.45] }, [0, 0, 0], 1.1, NAVY) +
      rest() +
      rim([W, D], NAVY),
    [W, D, H],
  );
});

// --- Cardio ---

export const cardio = once((): Art => {
  const { put, shelf, finish } = draw('gym-cardio');
  const [W, D] = [8.6, 7];

  const wall = () => {
    const s: Spot = { face: 'y', at: [0.2, 0.9] };
    const b = 0.78;
    const w: Spot = { face: 'y', at: [0.2, 0.12] };
    return shelf(
      'wall',
      s,
      [8.2, 0.9, 2.85],
      windows(w, 0.15, 4.9) +
        put(s, 'テレビ', { at: [6.35, b - 0.02, 1.25], room: [1.45, 0.95], scale: 1, thick: 0.06 }) +
        put(s, '時計', { at: [6.35, b - 0.02, 2.3], room: [1, 0.6], scale: 0.7, thick: 0.05 }) +
        put(s, '扇風機', { at: [7.65, 0.3, 0], room: [1, 1.4], scale: 1.02, thick: 0.12 }),
      -0.3,
    );
  };

  const treadmills = () => {
    const s: Spot = { face: 'y', at: [0.5, 3.7] };
    const mill = (u: number) =>
      shadow({ face: 'y', at: [0.5 + u - 0.38, 3.6] }, [0.76, 2, 0]) +
      block(s, [u - 0.38, 0.1, 0], [0.76, 2, 0.2], IRON) +
      top(s, [u - 0.3, 0.16, 0.201], [0.6, 1.88], '#1d2a33') +
      block(s, [u - 0.38, 1.84, 0.2], [0.07, 0.1, 1.02], IRON) +
      block(s, [u + 0.31, 1.84, 0.2], [0.07, 0.1, 1.02], IRON) +
      block(s, [u - 0.38, 1.25, 1.02], [0.06, 0.62, 0.05], IRON) +
      block(s, [u + 0.32, 1.25, 1.02], [0.06, 0.62, 0.05], IRON) +
      block(s, [u - 0.42, 1.72, 1.18], [0.84, 0.3, 0.32], IRON, '#8fa9b0') +
      line([inSpot(s, u - 0.34, 0.1, 0.1), inSpot(s, u + 0.34, 0.1, 0.1)], '#e9cf9f', 3);
    return shelf(
      'treadmills',
      s,
      [3.6, 2.2, 1.9],
      put(s, 'ランニングマシン', { at: [1.8, 0.1, 0], room: [3.5, 1.5], count: 3, gap: 1.2, solid: mill }) +
        put(s, '画面', { at: [1.8, 1.71, 1.2], room: [0.7, 0.45], scale: 0.7, thick: 0.02 }) +
        put(s, 'イヤホン', { at: [3, 1.86, 1.5], room: [0.7, 0.5], scale: 0.8, thick: 0.1 }),
      0.1,
    );
  };

  const bikes = () => {
    const s: Spot = { face: 'y', at: [4.7, 3.95] };
    const bike: Spot = { face: 'x', at: [5.6, 3.7] };
    const trainer: Spot = { face: 'x', at: [7.45, 3.85] };
    return shelf(
      'bikes',
      s,
      [3.6, 2, 1.8],
      shadow({ face: 'x', at: [5.6, 3.7] }, [1.24, 0.45, 0]) +
        put(bike, 'エアロバイク', { at: [0.62, 0, 0], room: [1.24, 1.12], scale: 1, thick: 0.3 }) +
        put(bike, 'ペダル', { at: [0.52, -0.03, 0.08], room: [0.62, 0.55], scale: 0.8, thick: 0.03 }) +
        shadow(trainer, [1.34, 0.5, 0]) +
        put(trainer, 'クロストレーナー', { at: [0.67, 0, 0], room: [1.34, 1.26], scale: 1, thick: 0.32 }),
      0.1,
    );
  };

  const mats = () => {
    const s: Spot = { face: 'y', at: [0.5, 6.7] };
    return shelf(
      'mats',
      s,
      [4, 2.2, 0.9],
      line([inSpot(s, 0.05, 0.05, 0), inSpot(s, 3.95, 0.05, 0), inSpot(s, 3.95, 2.1, 0), inSpot(s, 0.05, 2.1, 0), inSpot(s, 0.05, 0.05, 0)], '#a8784a', 5) +
        put(s, 'バランスボール', { at: [3.3, 1.35, 0], room: [0.76, 0.76], scale: 1.05, thick: 0.14 }) +
        put(s, 'ヨガマット', { at: [1.1, 0.2, 0], room: [1.8, 1.5], count: 2, gap: 0.95, flat: true, scale: 0.85, thick: 0.02 }) +
        put(s, 'フォームローラー', { at: [2.8, 0.35, 0], room: [0.9, 0.36], scale: 1, thick: 0.3 }),
      0,
    );
  };

  return finish(
    room([W, D, H], RUBBER) +
      windows({ face: 'x', at: [0.05, 6.6] }, 0.3, 3.4) +
      strip({ face: 'x', at: [0.05, 2.6] }, 0.2, 2.2) +
      wall() +
      plant({ face: 'x', at: [0.6, 2.4] }, [0, 0, 0], 1.25, NAVY) +
      treadmills() +
      bikes() +
      mats() +
      plant({ face: 'y', at: [7.8, 6.3] }, [0, 0, 0], 1.3) +
      rim([W, D], NAVY),
    [W, D, H],
  );
});

// --- Locker room ---

export const lockers = once((): Art => {
  const { put, shelf, finish } = draw('gym-locker');
  const [W, D] = [8, 6.8];

  const bank = () => {
    const s: Spot = { face: 'x', at: [0.75, 5.3] };
    const wall: Spot = { face: 'x', at: [0.1, 5.3] };
    return shelf(
      'lockers',
      s,
      [3.6, 0.72, 2.2],
      block(wall, [2.7, 0, 1.92], [0.8, 0.05, 0.06], STEEL) +
        put(wall, 'バスタオル', { at: [3.1, -0.01, 0.95], room: [0.8, 0.98], scale: 1, thick: 0.04 }) +
        shadow(s, [2.6, 0.62, 0]) +
        put(s, 'ロッカー', { at: [1.3, 0, 0], room: [2.5, 2], count: 4, gap: 0.62, scale: 1, thick: 0.62 }) +
        put(s, '鍵', { at: [0.99, -0.02, 0.98], room: [0.6, 0.6], scale: 0.7, thick: 0.03 }),
      0.1,
    );
  };

  const showers = () => {
    const s: Spot = { face: 'y', at: [2, 1.6] };
    const head = (u: number) => line([inSpot(s, u, 1.55, 1.4), inSpot(s, u, 1.55, 2.2), inSpot(s, u, 1.3, 2.25)], '#b4cbd0', 5) + block(s, [u - 0.14, 1.18, 2.12], [0.28, 0.2, 0.06], STEEL);
    return shelf(
      'shower',
      s,
      [3.7, 1.6, 2.6],
      top(s, [0.05, 0.05, 0.005], [3.6, 1.5], '#9fb6b8') +
        pane(s, [0, 1.55, 0], [3.7, 2.5], '#cfd8d4') +
        [0.5, 1, 1.5, 2].map((z) => line([inSpot(s, 0, 1.55, z), inSpot(s, 3.7, 1.55, z)], '#b8c4c0', 2)).join('') +
        head(0.9) +
        head(2.75) +
        block(s, [1.8, 0.05, 0], [0.08, 1.5, 2.3], { z: '#dfe8e8', y: '#bccacb', x: '#a9bcbe' }) +
        block(s, [0.3, 1.32, 1.08], [1.2, 0.22, 0.05], STEEL) +
        put(s, 'シャンプー', { at: [0.6, 1.36, 1.13], room: [0.6, 0.75], scale: 1, thick: 0.18 }) +
        put(s, 'ボディソープ', { at: [1.2, 1.36, 1.13], room: [0.6, 0.75], scale: 1, thick: 0.18 }) +
        block(s, [2.2, 1.32, 1.08], [1.2, 0.22, 0.05], STEEL) +
        again(s, 'シャンプー', [2.5, 1.36, 1.13], 1, 0.18) +
        on('z', inSpot(s, 0.9, 0.7, 0.01), '<ellipse rx="10" ry="10" fill="#6f8a90"/>') +
        on('z', inSpot(s, 2.75, 0.7, 0.01), '<ellipse rx="10" ry="10" fill="#6f8a90"/>') +
        [0, 1.84, 3.64].map((u) => block(s, [u, 0, 0], [0.06, 0.06, 2.36], IRON)).join('') +
        block(s, [0, 0, 2.3], [3.7, 0.06, 0.06], IRON) +
        glass(s, [0.06, 0, 0.04], [1.78, 2.26], '#55636c') +
        glass(s, [1.9, 0, 0.04], [1.74, 2.26], '#55636c'),
      0.3,
    );
  };

  const sinks = () => {
    const s: Spot = { face: 'y', at: [5.9, 1.95] };
    const z = 0.85;
    return shelf(
      'sink',
      s,
      [1.95, 1.95, 2.6],
      put(s, '鏡', { at: [0.97, 1.88, 1.2], room: [1.6, 1.1], scale: 1.1, thick: 0.03 }) +
        shadow({ face: 'y', at: [5.9, 0.95] }, [1.95, 0.9, 0]) +
        block(s, [0.05, 1.05, 0], [1.85, 0.85, z - 0.1], NAVY) +
        [0.1, 1].map((u) => pane(s, [u, 1.05, 0.1], [0.82, 0.6], '#1c4a5c')).join('') +
        block(s, [0, 1, z - 0.1], [1.95, 0.92, 0.1], WHITE, '#fffaf0') +
        on('z', inSpot(s, 0.97, 1.5, z), '<ellipse rx="46" ry="24" fill="#b9c9cb"/><ellipse rx="38" ry="18" fill="#dfe8e8"/>') +
        block(s, [0.93, 1.8, z], [0.08, 0.06, 0.3], STEEL) +
        block(s, [0.93, 1.6, z + 0.24], [0.08, 0.22, 0.06], STEEL) +
        put(s, 'ドライヤー', { at: [0.4, 1.2, z], room: [0.6, 0.52], scale: 0.8, thick: 0.14 }) +
        put(s, 'くし', { at: [1.55, 1.15, z], room: [0.6, 0.3], scale: 0.85, thick: 0.08 }) +
        put(s, '体重計', { at: [0.97, 0.12, 0], room: [0.7, 0.7], flat: true, scale: 0.95, thick: 0.06 }),
      0.3,
    );
  };

  const bench = () => {
    const s: Spot = { face: 'y', at: [2.9, 4.9] };
    const leg = (u: number) => block(s, [u, 0.42, 0], [0.12, 0.42, 0.42], { z: '#2a343c', y: '#1d2a33', x: '#16222a' });
    return shelf(
      'bench',
      s,
      [3.4, 1, 1],
      shadow({ face: 'y', at: [2.9, 4.5] }, [2.3, 0.5, 0]) +
        leg(0.2) +
        leg(1.98) +
        block(s, [0.05, 0.36, 0.42], [2.2, 0.56, 0.08], WOOD, '#f3d9a4') +
        [0.5, 0.64, 0.78].map((b) => line([inSpot(s, 0.06, b, 0.5), inSpot(s, 2.24, b, 0.5)], '#ad7843', 2)).join('') +
        put(s, '着替え', { at: [0.7, 0.55, 0.5], room: [0.66, 0.42], scale: 0.9, thick: 0.4 }) +
        put(s, 'かご', { at: [2.9, 0.5, 0], room: [0.8, 0.55], scale: 0.85, thick: 0.3 }) +
        put(s, '運動靴', { at: [1.5, 0.08, 0], room: [1.05, 0.32], count: 2, gap: 0.5, scale: 0.7, thick: 0.2 }),
      0.1,
    );
  };

  const floor = { ...WALLS, floor: '#b9a98c', tile: '#c7b89c', step: 0.5 };
  return finish(
    room([W, D, H], floor) +
      strip({ face: 'y', at: [0, 0.05] }, 0.5, 1.3) +
      strip({ face: 'x', at: [0.05, 6.2] }, 0.2, 0.7) +
      showers() +
      sinks() +
      bank() +
      bench() +
      plant({ face: 'y', at: [7.2, 6.2] }, [0, 0, 0], 1.25) +
      rim([W, D], NAVY),
    [W, D, H],
  );
});
