// The rooms of the hotel, each one its own scene. Everything is drawn back to front.
import { chair, draw, even, glass, letters, on, once, plant, rim, room, shadow, table, unit, type Art } from './kit';
import { block, DARKWOOD, EDGE, inSpot, IVORY, line, NAVY, poly, STEEL, TEAL, WHITE, WOOD, type Point, type Spot } from './iso';

const H = 3;
/** Warm walls and a light floor, for every room but the wet ones. */
const WARM = { left: '#5b4c40', right: '#75624f', trim: ['#2d5566', '#3b7180'], floor: '#8a7257', tile: '#987f62' } as const;
const COOL = { left: '#2b5563', right: '#376b78', trim: ['#1c4a5c', '#28606f'], floor: '#557f86', tile: '#648f95' } as const;

const PLATE = '<circle r="26" fill="#fdf8ec"/><circle r="18" fill="none" stroke="#3d86a8" stroke-width="2.5"/>';
const pane = (s: Spot, [u, b, z]: Point, [w, h]: readonly [number, number], fill: string, extra = '') =>
  poly([inSpot(s, u, b, z), inSpot(s, u + w, b, z), inSpot(s, u + w, b, z + h), inSpot(s, u, b, z + h)], fill, extra);
/** A flat surface seen from above. */
const top = (s: Spot, [u, b, z]: Point, [w, d]: readonly [number, number], fill: string) =>
  poly([inSpot(s, u, b, z), inSpot(s, u + w, b, z), inSpot(s, u + w, b + d, z), inSpot(s, u, b + d, z)], fill);
/** A picture in a wooden frame on the wall. */
const framed = (s: Spot, at: Point, w: number, h: number, inner: string) => block(s, at, [w, 0.04, h], WOOD) + pane(s, [at[0] + 0.06, at[1], at[2] + 0.06], [w - 0.12, h - 0.12], inner);
const rug = (x: number, y: number, w: number, d: number, fill: string, edge: string) =>
  poly([[x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]], edge) + poly([[x + 0.12, y + 0.12, 0], [x + w - 0.12, y + 0.12, 0], [x + w - 0.12, y + d - 0.12, 0], [x + 0.12, y + d - 0.12, 0]], fill);

// --- Reception ---

export const reception = once((): Art => {
  const { put, shelf, finish } = draw('hotel-reception');
  const [W, D] = [8.8, 6.9];

  const desk = () => {
    const s: Spot = { face: 'y', at: [1.9, 2.5] };
    const wall: Spot = { face: 'y', at: [1.9, 0.08] };
    const p = (u: number, b: number, z: number) => inSpot(s, u, b, z);
    const z = 1.02;
    return shelf(
      'desk',
      s,
      [4.1, 1.4, 1.9],
      block(wall, [0, 0, 0], [4.1, 0.08, 2.7], DARKWOOD, EDGE) +
        Array.from({ length: 15 }, (_, i) => line([inSpot(wall, 0.2 + i * 0.265, 0, 0.05), inSpot(wall, 0.2 + i * 0.265, 0, 2.66)], '#4e3220', 4)).join('') +
        letters(wall, [2.9, -0.02, 2.02], 46, 'ホテル') +
        letters(wall, [2.9, -0.02, 1.76], 19, 'HOTEL', EDGE) +
        put(s, 'スタッフ', { at: [1.3, 1.35, 0], room: [0.8, 1.9], scale: 1.08, thick: 0.1 }) +
        shadow(s, [4.1, 0.95, 0]) +
        block(s, [0.06, 0.06, 0], [3.98, 0.9, z - 0.1], DARKWOOD) +
        [0.8, 1.6, 2.4, 3.2].map((u) => line([p(u, 0.06, 0.1), p(u, 0.06, 0.84)], '#4e3220', 3)).join('') +
        line([p(0.1, 0.06, 0.08), p(4, 0.06, 0.08)], '#f0cf8e', 5) +
        block(s, [0, 0, z - 0.1], [4.1, 0.98, 0.1], { ...IVORY, z: '#e6cfa0' }, '#f6ecd8') +
        ['パスポート', '鍵', 'ベル', '電話', 'パソコン'].map((word, i) => put(s, word, { at: [[0.42, 1.14, 1.86, 2.6, 3.52][i]!, 0.32, z], room: [[0.68, 0.7, 0.7, 0.74, 1.02][i]!, 0.68], scale: word === 'パソコン' ? 1.18 : 1.08, thick: word === 'パスポート' ? 0.05 : word === '鍵' ? 0.04 : word === 'パソコン' ? 0.06 : word === 'ベル' ? 0.08 : 0.22 })).join(''),
      0.5,
    );
  };

  const vending = () => {
    const s: Spot = { face: 'y', at: [6.2, 0.95] };
    const size: Point = [2.4, 0.85, 2.15];
    const body = (u: number, color: typeof NAVY, words: string[]) =>
      block(s, [u, 0, 0], [1.16, 0.85, 2.15], color, EDGE) +
      pane(s, [u + 0.08, 0, 0.62], [1, 1.45], '#0b2233') +
      pane(s, [u + 0.1, 0, 0.64], [0.96, 1.41], '#d7eef0') +
      [0.66, 1.13, 1.6].map((z) => pane(s, [u + 0.1, 0, z - 0.02], [0.96, 0.05], '#527886')).join('') +
      words.map((word, i) => put(s, word, { at: [u + 0.58, -0.01, 1.63 - i * 0.47], room: [1.08, 0.45], count: word === 'お金' ? 1 : 4, gap: 0.235, scale: word === 'お金' ? 0.95 : ['コーヒー', 'ジュース'].includes(word) ? 0.74 : 0.7, thick: 0.02 })).join('') +
      pane(s, [u + 0.16, 0, 0.16], [0.84, 0.26], '#0b2233') +
      pane(s, [u + 0.16, 0, 0.16], [0.84, 0.05], '#527886');
    return shelf('vending', s, size, shadow(s, size) + body(0, { z: '#4b969b', y: '#2f6f92', x: '#1f5878' }, ['水', 'お茶', 'コーラ']) + body(1.24, WHITE, ['コーヒー', 'ジュース', 'お金']), 0.3, -0.5);
  };

  const lobby = () => {
    const s: Spot = { face: 'x', at: [2.3, 6.4] };
    const flat: Spot = { face: 'y', at: [1.94, 5.9] };
    const wall = 2.24;
    return shelf(
      'lobby',
      s,
      [3.5, 2.3, 2.6],
      put(s, '地図', { at: [0.95, wall, 1.45], room: [1.6, 1.04], scale: 1.3, thick: 0.04 }) +
        put(s, '時計', { at: [2.4, wall, 1.66], room: [0.84, 0.8], scale: 1.15, thick: 0.06 }) +
        put(s, 'ソファ', { at: [1.15, 1.25, 0], room: [1.9, 0.95], scale: 1.24, thick: 0.75 }) +
        put(s, 'スーツケース', { at: [2.75, 1.3, 0], room: [0.84, 1.1], scale: 1.12, thick: 0.34 }) +
        put(s, 'テーブル', { at: [1.15, 0.1, 0], room: [1.7, 0.48], scale: 1.32, thick: 0.75 }) +
        put(flat, '新聞', { at: [0, 0.02, 0.6], room: [0.74, 0.62], flat: true, scale: 1.1, thick: 0.02 }) +
        put(s, '花', { at: [1.62, 0.42, 0.6], room: [0.76, 0.9], scale: 0.92, thick: 0.1 }),
      0.35,
    );
  };

  /** A second sofa, seen from behind. It opens the same section as the lobby. */
  const couch = () => {
    const s: Spot = { face: 'y', at: [3.9, 5.5] };
    const blue = { z: '#57a0bd', y: '#2f6f92', x: '#255d7d' };
    return `<g data-a="scene" data-v="lobby">${shadow(s, [2.2, 0.95, 0]) + block(s, [0, 0.2, 0.08], [0.24, 0.75, 0.52], blue) + block(s, [0.24, 0.2, 0.08], [1.72, 0.75, 0.34], blue) + block(s, [1.96, 0.2, 0.08], [0.24, 0.75, 0.52], blue) + block(s, [0, 0, 0.08], [2.2, 0.24, 0.78], blue, '#8cc0cb')}</g>`;
  };

  const wall: Spot = { face: 'x', at: [0.04, 3] };
  return finish(
    room([W, D, H], WARM, 0.9) +
      plant({ face: 'y', at: [0.3, 1.1] }, [0, 0, 0], 1.3) +
      desk() +
      vending() +
      // The way to the rooms.
      block(wall, [0, 0, 0], [1.3, 0.06, 2.2], DARKWOOD, EDGE) +
      pane(wall, [0.12, 0, 0], [1.06, 2.08], '#2a2320') +
      letters(wall, [0.65, -0.02, 2.32], 22, '客室 →', EDGE) +
      rug(1.2, 3.1, 5.6, 3.3, '#2d5566', '#c3a473') +
      lobby() +
      couch() +
      glass({ face: 'y', at: [0, D + 0.12] }, [5, 0, 0.06], [1.2, 1.5]) +
      glass({ face: 'y', at: [0, D + 0.12] }, [6.2, 0, 0.06], [1.2, 1.5]) +
      poly([[4.9, D + 0.2, 0], [7.5, D + 0.2, 0], [7.5, D + 0.85, 0], [4.9, D + 0.85, 0]], '#2d5566') +
      rim([W, D], NAVY, [4.95, 7.45]) +
      plant({ face: 'y', at: [0, D + 0.12] }, [4.2, -0.66, 0], 1.15) +
      plant({ face: 'y', at: [0, D + 0.12] }, [7.7, -0.66, 0], 1.15),
    [W, D, H],
    0.9,
  );
});

// --- Guest room ---

export const guestRoom = once((): Art => {
  const { put, shelf, finish } = draw('hotel-room');
  const [W, D] = [7.6, 6.4];

  const desk = () => {
    const s: Spot = { face: 'y', at: [1.6, 0.95] };
    const z = 0.8;
    return shelf(
      'desk',
      s,
      [3.4, 0.95, 1.9],
      shadow(s, [3.4, 0.9, 0]) +
        block(s, [0.04, 0.05, 0], [0.9, 0.85, z - 0.08], DARKWOOD) +
        [0.08, 0.4].map((u) => pane(s, [0.12, 0.05, u], [0.74, 0.26], '#8d6240') + line([inSpot(s, 0.4, 0.04, u + 0.15), inSpot(s, 0.58, 0.04, u + 0.15)], EDGE, 4)).join('') +
        block(s, [3.26, 0.05, 0], [0.1, 0.85, z - 0.08], DARKWOOD) +
        pane(s, [0.94, 0.88, 0], [2.32, z - 0.08], '#4e3220') +
        block(s, [0, 0, z - 0.08], [3.4, 0.95, 0.08], WOOD, '#f3d9a4') +
        put(s, 'コンセント', { at: [2.5, 0.93, 1.36], room: [0.66, 0.64], scale: 0.95, thick: 0.02 }) +
        put(s, 'テレビ', { at: [1.44, 0.5, z], room: [1.36, 1], scale: 1.05, thick: 0.08 }) +
        put(s, 'ランプ', { at: [0.4, 0.4, z], room: [0.68, 0.9], scale: 1.15, thick: 0.2 }) +
        put(s, 'ケトル', { at: [3.04, 0.3, z], room: [0.68, 0.6], scale: 0.98, thick: 0.16 }) +
        put(s, 'リモコン', { at: [2.42, 0.2, z], room: [0.56, 0.58], scale: 0.85, thick: 0.05 }),
      0.35,
    );
  };

  const closet = () => {
    const s: Spot = { face: 'y', at: [5.45, 0.95] };
    const size: Point = [2, 0.95, 2.4];
    return shelf(
      'closet',
      s,
      size,
      unit(s, size, [0.12, 0.92], (i) =>
        i === 0
          ? put(s, '金庫', { at: [0.5, 0.1, 0.12], room: [0.86, 0.7], scale: 1.12, thick: 0.5 }) + put(s, 'スリッパ', { at: [1.38, 0.1, 0.12], room: [0.84, 0.5], scale: 1.14, thick: 0.26 })
          : line([inSpot(s, 0.04, 0.2, 2.24), inSpot(s, 1.72, 0.2, 2.24)], '#b4cbd0', 7) +
            put(s, '服', { at: [0.5, 0.14, 1.16], room: [0.88, 1.14], scale: 1.1, thick: 0.1 }) +
            put(s, 'ハンガー', { at: [1.38, 0.14, 1.78], room: [0.8, 0.6], scale: 0.98, thick: 0.03 }),
        DARKWOOD,
        '#5f4836',
      ),
      0.15,
    );
  };

  const bed = () => {
    const s: Spot = { face: 'x', at: [3.6, 4.35] };
    const size: Point = [2.3, 3.5, 1.1];
    const z = 0.62;
    return shelf(
      'bed',
      s,
      [2.3, 3.5, 2.2],
      block(s, [0.6, 3.44, 2.24], [1.1, 0.05, 0.05], WOOD) +
        put(s, '浴衣', { at: [1.15, 3.46, 1.28], room: [1.3, 1.05], scale: 1.08, thick: 0.04 }) +
        shadow(s, size) +
        block(s, [0, 3.35, 0], [2.3, 0.12, 1.15], DARKWOOD, EDGE) +
        block(s, [0.04, 0.04, 0.06], [2.22, 3.3, 0.22], DARKWOOD) +
        block(s, [0, 0, 0.26], [2.3, 3.35, z - 0.26], WHITE, '#fffaf0') +
        top(s, [0, 0.5, z + 0.002], [2.3, 0.85], '#2f6f92') +
        poly([inSpot(s, 0, 0.5, z), inSpot(s, 0, 1.35, z), inSpot(s, 0, 1.35, 0.34), inSpot(s, 0, 0.5, 0.34)], '#1f5878') +
        put(s, '枕', { at: [1.15, 2.75, z], room: [2.1, 0.56], count: 2, gap: 1, scale: 1.24, thick: 0.18 }) +
        put(s, '布団', { at: [1.15, 1.65, z], room: [2, 0.6], scale: 1.6, thick: 0.42 }) +
        put(s, '毛布', { at: [1.15, 0.62, z], room: [1.7, 0.56], scale: 1.25, thick: 0.28 }),
      0.1,
    );
  };

  const windowWall = () => {
    const s: Spot = { face: 'x', at: [0.05, 6.25] };
    const size: Point = [2.35, 0.05, 2.8];
    const building = (u: number, w: number, h: number, c: string) =>
      pane(s, [u, 0, 0.75], [w, h], c) + [0, 1, 2].flatMap((r) => [0, 1].map((k) => (r * 0.28 + 0.3 < h ? pane(s, [u + 0.06 + k * 0.16, 0, 0.92 + r * 0.26], [0.08, 0.12], (r + k) % 2 ? '#f0cf8e' : '#527886') : ''))).join('');
    return shelf(
      'window',
      s,
      size,
      block(s, [0.3, 0, 0.66], [1.75, 0.05, 1.5], WHITE, EDGE) +
        pane(s, [0.38, 0, 0.75], [1.59, 1.32], '#123a55') +
        building(0.45, 0.42, 0.7, '#0b2233') +
        building(0.95, 0.42, 1, '#0e2d42') +
        building(1.46, 0.42, 0.55, '#0b2233') +
        line([inSpot(s, 1.175, 0, 0.75), inSpot(s, 1.175, 0, 2.07)], '#e3e6e0', 5) +
        put(s, 'カーテン', { at: [1.175, -0.06, 0.3], room: [2.3, 1.96], count: 2, gap: 1.62, scale: 1.02, thick: 0.02 }) +
        put(s, 'エアコン', { at: [1.175, -0.02, 2.36], room: [1.7, 0.46], scale: 1.08, thick: 0.02 }),
      0.1,
    );
  };

  const night: Spot = { face: 'x', at: [0.75, 1.95] };
  return finish(
    room([W, D, H], { ...WARM, floor: '#6c5c50', tile: '#786759' }) +
      framed({ face: 'x', at: [0.05, 1.6] }, [0, 0, 1.4], 1, 0.8, '#3d86a8') +
      desk() +
      closet() +
      // Nightstand.
      block(night, [0, 0, 0], [0.7, 0.65, 0.6], DARKWOOD, EDGE) +
      plant(night, [0.12, 0.1, 0.6], 0.8) +
      windowWall() +
      bed() +
      rug(4.2, 3, 2.4, 2.4, '#2d5566', '#c3a473') +
      table({ face: 'y', at: [4.8, 4.7] }, [0, 0], [1.1, 1.1, 0.7], WOOD) +
      chair({ face: 'y', at: [5.05, 5.15] }, [0, 0], WOOD, NAVY, 'front') +
      rim([W, D], NAVY),
    [W, D, H],
  );
});

// --- Bathroom ---

export const bathroom = once((): Art => {
  const { put, shelf, finish } = draw('hotel-bathroom');
  const [W, D] = [6.6, 6.1];
  const CERAMIC = WHITE;

  const bath = () => {
    const s: Spot = { face: 'y', at: [0.25, 1.85] };
    const size: Point = [2.95, 1.75, 2.3];
    const z = 0.72;
    return shelf(
      'bath',
      s,
      size,
      put(s, 'シャワー', { at: [0.42, 1.6, 1], room: [0.7, 1.3], scale: 1.05, thick: 0.08 }) +
        block(s, [0.85, 1.4, 1.14], [2.05, 0.34, 0.06], STEEL, EDGE) +
        ['シャンプー', 'リンス', 'ボディソープ'].map((word, i) => put(s, word, { at: [1.2 + i * 0.68, 1.44, 1.2], room: [0.66, 0.78], scale: 1.18, thick: 0.18 })).join('') +
        shadow(s, size) +
        block(s, [0, 0, 0], [2.95, 1.75, z], CERAMIC, '#fffaf0') +
        top(s, [0.14, 0.14, z + 0.002], [2.67, 1.16], '#9db9bd') +
        top(s, [0.2, 0.14, z + 0.004], [2.55, 1.06], '#8fd0da') +
        line([inSpot(s, 0.5, 0.9, z), inSpot(s, 0.9, 0.9, z)], '#d8f1f4', 4) +
        line([inSpot(s, 1.1, 0.6, z), inSpot(s, 1.35, 0.6, z)], '#d8f1f4', 4) +
        // A board across the tub.
        block(s, [1.7, 0, z], [0.9, 1.4, 0.07], WOOD, '#f3d9a4') +
        put(s, 'お湯', { at: [2.15, 0.35, z + 0.07], room: [0.9, 0.74], scale: 1.25, thick: 0.16 }),
      0.35,
    );
  };

  const sink = () => {
    const s: Spot = { face: 'y', at: [3.55, 1.05] };
    const z = 0.88;
    const words = ['石鹸', 'コップ', '歯ブラシ', '歯磨き粉', 'ドライヤー'];
    return shelf(
      'sink',
      s,
      [2.95, 1.05, 2.55],
      put(s, '鏡', { at: [1.47, 1, 1.42], room: [2.1, 1.16], scale: 1.42, thick: 0.04 }) +
        shadow(s, [2.95, 1, 0]) +
        block(s, [0.05, 0.06, 0], [2.85, 0.95, z - 0.1], DARKWOOD) +
        [0.05, 1, 1.95].map((u) => pane(s, [u + 0.08, 0.06, 0.1], [0.8, 0.6], '#8d6240')).join('') +
        block(s, [0, 0, z - 0.1], [2.95, 1.02, 0.1], CERAMIC, '#fffaf0') +
        on('z', inSpot(s, 1.47, 0.68, z), '<ellipse rx="62" ry="30" fill="#b9c9cb"/><ellipse rx="54" ry="24" fill="#8fd0da"/>') +
        block(s, [1.43, 0.94, z], [0.09, 0.06, 0.34], STEEL) +
        block(s, [1.43, 0.7, z + 0.28], [0.09, 0.28, 0.07], STEEL) +
        words.map((word, i) => put(s, word, { at: [0.31 + i * 0.585, 0.16, z], room: [0.58, 0.68], scale: word === '石鹸' ? 1.15 : word === '歯ブラシ' ? 0.85 : 1, thick: word === 'コップ' ? 0.2 : 0.09 })).join(''),
      0.1,
    );
  };

  const toilet = () => {
    const s: Spot = { face: 'x', at: [1.75, 4.1] };
    return shelf(
      'toilet',
      s,
      [1.8, 1.7, 1.75],
      put(s, 'ボタン', { at: [1.28, 1.66, 1.28], room: [0.98, 0.5], scale: 1.04, thick: 0.03 }) +
        put(s, 'トイレットペーパー', { at: [1.45, 1.6, 0.62], room: [0.72, 0.6], scale: 1.08, thick: 0.06 }) +
        shadow(s, [1, 1.6, 0]) +
        block(s, [0.1, 1.1, 0], [0.76, 0.55, 1.02], CERAMIC, '#fffaf0') +
        block(s, [0.22, 0.2, 0], [0.52, 0.95, 0.36], CERAMIC) +
        block(s, [0.1, 0.05, 0.36], [0.76, 1.08, 0.12], CERAMIC, '#fffaf0') +
        on('z', inSpot(s, 0.48, 0.6, 0.48), '<ellipse rx="40" ry="28" fill="#b9c9cb"/><ellipse rx="33" ry="22" fill="#8fd0da"/>') +
        block(s, [0.14, 1.02, 0.48], [0.68, 0.08, 0.7], CERAMIC, '#fffaf0'),
      -0.1,
    );
  };

  const towels = () => {
    const s: Spot = { face: 'x', at: [1.5, 5.95] };
    const flat: Spot = { face: 'y', at: [0.95, 5.7] };
    return shelf(
      'towels',
      s,
      [1.75, 1.5, 1.95],
      block(s, [0.02, 1.4, 1.86], [1.7, 0.08, 0.07], STEEL) +
        put(s, 'バスタオル', { at: [0.48, 1.36, 0.78], room: [0.88, 1.14], scale: 1.16, thick: 0.05 }) +
        put(s, 'ハンドタオル', { at: [1.3, 1.36, 1.24], room: [0.72, 0.7], scale: 1.22, thick: 0.05 }) +
        put(flat, 'バスマット', { at: [0.05, 0.1, 0], room: [1.2, 0.8], flat: true, scale: 1.2, thick: 0.03 }),
      0.1,
    );
  };

  return finish(
    room([W, D, H], { ...COOL, step: 0.5 }) +
      // Tiled walls.
      [0.6, 1.2, 1.8, 2.4].map((z) => line([[0, D, z], [0, 0, z], [W, 0, z]], '#ffffff1c', 2)).join('') +
      Array.from({ length: 12 }, (_, i) => line([[(i + 1) * 0.5, 0, 0], [(i + 1) * 0.5, 0, 2.86]], '#ffffff14', 2) + line([[0, (i + 1) * 0.5, 0], [0, (i + 1) * 0.5, 2.86]], '#ffffff14', 2)).join('') +
      bath() +
      sink() +
      toilet() +
      towels() +
      table({ face: 'y', at: [4.6, 4.2] }, [0, 0], [1.1, 0.7, 0.5], WOOD) +
      plant({ face: 'y', at: [4.6, 4.2] }, [0.35, 0.15, 0.5], 0.9) +
      rim([W, D], TEAL),
    [W, D, H],
  );
});

// --- Laundry room ---

export const laundry = once((): Art => {
  const { put, shelf, finish } = draw('hotel-laundry');
  const [W, D] = [7, 6];

  const machines = () => {
    const s: Spot = { face: 'y', at: [0.4, 1.05] };
    const size: Point = [4, 0.95, 2.2];
    return shelf(
      'machines',
      s,
      size,
      shadow(s, size) +
        put(s, '洗濯機', { at: [1.5, 0, 0], room: [2.98, 1.06], count: 3, gap: 1, scale: 1.08, thick: 0.9 }) +
        put(s, '乾燥機', { at: [1.5, 0, 1.1], room: [2.98, 1.08], count: 3, gap: 1, scale: 1.08, thick: 0.9 }) +
        // Where the coins go.
        block(s, [3.12, 0.2, 0], [0.86, 0.65, 1.75], NAVY, EDGE) +
        pane(s, [3.2, 0.2, 1.3], [0.7, 0.34], '#7fc4c6') +
        letters(s, [3.55, 0.19, 1.39], 20, '¥200', '#0b2233') +
        pane(s, [3.2, 0.2, 0.62], [0.7, 0.58], '#143c55') +
        put(s, '小銭', { at: [3.55, 0.18, 0.68], room: [0.84, 0.62], scale: 1.14, thick: 0.02 }),
      0.3,
      0.7,
    );
  };

  const supplies = () => {
    const s: Spot = { face: 'y', at: [4.85, 0.95] };
    const size: Point = [1.9, 0.85, 2.2];
    const z = [0.16, 0.86, 1.52];
    const words = ['アイロン', '柔軟剤', '洗剤'];
    return shelf('shelf', s, size, unit(s, size, z, (i) => put(s, words[i]!, { at: [0.88, 0.1, z[i]!], room: [1.74, 0.62], count: i ? 3 : 2, gap: i ? 0.54 : 0.82, scale: i ? 0.98 : 1.04, thick: i ? 0.2 : 0.12 }), DARKWOOD, '#5f4836'), 0.15);
  };

  const clothes = () => {
    const s: Spot = { face: 'x', at: [1.05, 5.1] };
    const size: Point = [3.1, 0.95, 2.35];
    const post = (u: number) => block(s, [u, 0.45, 0], [0.07, 0.07, 2.3], STEEL);
    return shelf(
      'clothes',
      s,
      size,
      post(3.02) +
        post(0) +
        block(s, [0, 0.45, 2.26], [3.1, 0.07, 0.07], STEEL, EDGE) +
        [0.55, 1.55, 2.5].map((u) => line([inSpot(s, u, 0.48, 2.28), inSpot(s, u, 0.48, 2.06)], '#b4cbd0', 5)).join('') +
        put(s, 'シャツ', { at: [0.58, 0.45, 1.2], room: [1, 0.96], scale: 1.25, thick: 0.06 }) +
        put(s, 'ズボン', { at: [1.56, 0.45, 0.98], room: [0.8, 1.18], scale: 1.4, thick: 0.06 }) +
        put(s, '靴下', { at: [2.5, 0.45, 1.34], room: [0.86, 0.84], scale: 1.28, thick: 0.05 }) +
        put(s, 'かご', { at: [1, 0.02, 0], room: [1.3, 0.8], scale: 1.32, thick: 0.36 }),
      0.1,
    );
  };

  const bench: Spot = { face: 'y', at: [3.4, 4.5] };
  return finish(
    room([W, D, H], { ...COOL, left: '#274655', right: '#31586a', floor: '#6f7f80', tile: '#7e8e8f' }) +
      machines() +
      supplies() +
      framed({ face: 'x', at: [0.05, 1.7] }, [0, 0, 1.35], 0.9, 1.1, '#f3ecdc') +
      letters({ face: 'x', at: [0.05, 1.7] }, [0.45, -0.02, 2], 28, '洗濯', '#0b2233') +
      [1.55, 1.72, 1.86].map((z) => line([[0.06, 1.5, z], [0.06, 1, z]], '#7a7466', 4)).join('') +
      clothes() +
      rug(3, 3, 2.6, 2, '#2d5566', '#5fb3b3') +
      shadow(bench, [1.9, 0.7, 0]) +
      block(bench, [0.1, 0.08, 0], [0.12, 0.54, 0.42], DARKWOOD) +
      block(bench, [1.68, 0.08, 0], [0.12, 0.54, 0.42], DARKWOOD) +
      block(bench, [0, 0, 0.42], [1.9, 0.7, 0.1], WOOD, '#f3d9a4') +
      plant({ face: 'y', at: [6.1, 5.6] }, [0, 0, 0], 1.3) +
      rim([W, D], TEAL),
    [W, D, H],
  );
});

// --- Breakfast area ---

export const breakfast = once((): Art => {
  const { put, shelf, finish } = draw('hotel-breakfast');
  const [W, D] = [8, 7];

  const cabinet = (s: Spot, w: number, d: number, z: number) =>
    shadow(s, [w, d, 0]) +
    block(s, [0.04, 0.05, 0], [w - 0.08, d - 0.05, z - 0.1], DARKWOOD) +
    Array.from({ length: Math.round(w / 0.8) }, (_, i, a = Math.round(w / 0.8)) => pane(s, [0.1 + (i * (w - 0.12)) / a, 0.05, 0.1], [(w - 0.12) / a - 0.08, z - 0.3], '#8d6240')).join('') +
    block(s, [0, 0, z - 0.1], [w, d, 0.1], { ...IVORY, z: '#e6cfa0' }, '#f6ecd8');

  const buffet = () => {
    const s: Spot = { face: 'y', at: [0.35, 1.35] };
    const [w, d, z] = [4.1, 1.25, 0.85];
    const back = ['ご飯', '味噌汁', '果物'];
    const front = ['卵', 'ソーセージ', '魚', '納豆'];
    return shelf(
      'buffet',
      s,
      [w, d, 1.75],
      cabinet(s, w, d, z) +
        block(s, [0.05, 0.68, z], [w - 0.1, 0.55, 0.34], WOOD, '#f3d9a4') +
        back.map((word) => put(s, word, { at: [even(back, w, word), 0.78, z + 0.34], room: [1.3, 0.62], count: word === '果物' ? 1 : 2, gap: 0.62, scale: word === '果物' ? 1.14 : 1.08, thick: 0.12 })).join('') +
        front.map((word) => put(s, word, { at: [even(front, w, word), 0.14, z], room: [0.98, 0.5], scale: word === '魚' ? 1.08 : word === '納豆' ? 1.15 : 1.3, thick: 0.12 })).join(''),
      0.5,
    );
  };

  const bread = () => {
    const s: Spot = { face: 'y', at: [5.2, 1.35] };
    const [w, d, z] = [2.3, 1.25, 0.85];
    const back = ['トースター', '食パン'];
    const front = ['バター', 'ジャム'];
    return shelf(
      'bread',
      s,
      [w, d, 1.8],
      cabinet(s, w, d, z) +
        block(s, [0.05, 0.68, z], [w - 0.1, 0.55, 0.34], WOOD, '#f3d9a4') +
        back.map((word) => put(s, word, { at: [even(back, w, word), 0.78, z + 0.34], room: [1.1, 0.68], count: word === '食パン' ? 2 : 1, gap: 0.5, scale: 1.12, thick: 0.24 })).join('') +
        front.map((word) => put(s, word, { at: [even(front, w, word), 0.14, z], room: [1.1, 0.5], count: word === 'ジャム' ? 3 : 1, gap: 0.36, scale: word === 'ジャム' ? 0.9 : 1.35, thick: 0.2 })).join(''),
      0.35,
    );
  };

  const drinks = () => {
    const s: Spot = { face: 'x', at: [1.1, 5.1] };
    const [w, d, z] = [3, 1, 0.85];
    const words = ['ジュース', '牛乳', 'コーヒー', '紅茶'];
    return shelf(
      'drinks',
      s,
      [w, d, 1.6],
      cabinet(s, w, d, z) + words.map((word) => put(s, word, { at: [even(words, w, word), 0.22, z], room: [0.73, 0.76], count: word === '紅茶' ? 1 : 2, gap: 0.35, scale: 1.16, thick: 0.13 })).join(''),
      0.35,
    );
  };

  const eat = () => {
    const s: Spot = { face: 'y', at: [3.1, 5.9] };
    const z = 0.76;
    const words = ['ナプキン', 'フォーク', 'ナイフ', 'スプーン'];
    return shelf(
      'table',
      s,
      [3, 1.5, 1.1],
      chair(s, [0.4, 1.45], WOOD, NAVY, 'rear') +
        chair(s, [2, 1.45], WOOD, NAVY, 'rear') +
        table(s, [0, 0], [3, 1.4, z], WOOD) +
        put(s, 'ナプキン', { at: [0.5, 0.45, z], room: [0.8, 0.58], scale: 1.2, thick: 0.1 }) +
        on('z', inSpot(s, 1.35, 0.55, z), PLATE, 1.2) +
        words.slice(1).map((word, i) => put(s, word, { at: [[0.98, 1.95, 2.5][i]!, 0.18, z], room: [0.5, 0.96], flat: true, scale: 1.16, thick: 0.02 })).join(''),
      0.3,
    );
  };

  const cup = '<path d="M-22 -8H12Q16 -14 16 -20Q26 -20 26 -30Q26 -38 17 -38V-42H-28V-22Q-28 -12 -22 -8ZM-30 -4H20" fill="#f6ecd8" stroke="#f6ecd8" stroke-width="3"/><path d="M-16 -50Q-22 -58 -16 -64M-4 -50Q-10 -58 -4 -64" fill="none" stroke="#f6ecd8" stroke-width="4" stroke-linecap="round"/>';
  const wall: Spot = { face: 'x', at: [0.05, 4.4] };
  return finish(
    room([W, D, H], { ...WARM, floor: '#7d654d', tile: '#8b7158', step: 0.5 }) +
      framed({ face: 'y', at: [1.2, 0.05] }, [0, 0, 1.9], 1.5, 0.8, '#3d86a8') +
      poly([[1.3, 0.04, 2], [1.8, 0.04, 2.45], [2.2, 0.04, 2.12], [2.6, 0.04, 2]], '#fdf8ec') +
      framed(wall, [0.3, 0, 1.85], 0.9, 0.85, '#4e3220') +
      on('x', inSpot(wall, 0.77, -0.02, 1.98), cup, 0.82) +
      buffet() +
      bread() +
      drinks() +
      rug(2.5, 3.6, 4.2, 3.1, '#2d5566', '#c3a473') +
      eat() +
      `<g data-a="scene" data-v="table">${((s: Spot) => chair(s, [0.35, 1.05], WOOD, NAVY, 'rear') + table(s, [0, 0], [1.2, 1, 0.76], WOOD) + plant(s, [0.42, 0.35, 0.76], 0.6, TEAL) + chair(s, [0.35, -0.7], WOOD, NAVY, 'front'))({ face: 'y', at: [6.6, 4.4] })}</g>` +
      plant({ face: 'y', at: [0.3, 6.6] }, [0, 0, 0], 1.4) +
      rim([W, D], NAVY),
    [W, D, H],
  );
});

// --- Hallway ---

export const hallway = once((): Art => {
  const { put, shelf, finish } = draw('hotel-hallway');
  const [W, D] = [9, 4.7];

  const elevator = () => {
    const s: Spot = { face: 'y', at: [0.4, 0.14] };
    const size: Point = [2.7, 0.1, 2.75];
    const half = (u: number) => pane(s, [u, 0, 0.04], [0.73, 2.06], '#8fa9b0') + pane(s, [u + 0.08, 0, 0.12], [0.2, 1.9], '#a9c3c9');
    return shelf(
      'elevator',
      s,
      size,
      block(s, [0, 0, 0], [1.75, 0.1, 2.22], STEEL, EDGE) +
        half(0.13) +
        half(0.88) +
        line([inSpot(s, 0.87, 0, 0.04), inSpot(s, 0.87, 0, 2.1)], '#0b2233', 4) +
        put(s, '階', { at: [0.87, -0.02, 2.28], room: [1.3, 0.5], scale: 1, thick: 0.03 }) +
        block(s, [1.95, 0, 0.62], [0.7, 0.04, 1.32], NAVY, EDGE) +
        put(s, '上', { at: [2.3, -0.02, 1.34], room: [0.68, 0.62], scale: 1.12, thick: 0.04 }) +
        put(s, '下', { at: [2.3, -0.02, 0.72], room: [0.68, 0.6], scale: 1.12, thick: 0.04 }),
      -1,
    );
  };

  const door = () => {
    const s: Spot = { face: 'y', at: [3.6, 0.14] };
    return shelf(
      'door',
      s,
      [2.1, 0.1, 2.3],
      block(s, [0, 0, 0], [1.2, 0.1, 2.25], DARKWOOD, EDGE) +
        pane(s, [0.1, 0, 0.04], [1, 2.12], '#8a5a33') +
        pane(s, [0.2, 0, 1.25], [0.8, 0.75], '#7a4d2a') +
        pane(s, [0.2, 0, 0.18], [0.8, 0.9], '#7a4d2a') +
        block(s, [0.9, -0.05, 1.12], [0.16, 0.04, 0.26], STEEL) +
        line([inSpot(s, 0.98, -0.06, 1.24), inSpot(s, 0.76, -0.06, 1.24)], '#dbe6e6', 8) +
        put(s, '起こさないでください', { at: [0.62, -0.06, 0.32], room: [0.76, 1.04], scale: 0.92, thick: 0.02 }) +
        put(s, '部屋番号', { at: [1.68, 0.06, 1.5], room: [0.86, 0.5], scale: 0.92, thick: 0.03 }) +
        block(s, [1.36, 0.02, 0.76], [0.64, 0.06, 0.62], NAVY, EDGE) +
        put(s, 'カードキー', { at: [1.68, -0.02, 0.86], room: [0.8, 0.6], scale: 0.98, thick: 0.02 }),
      0.1,
      0.5,
    );
  };

  const ice = () => {
    const s: Spot = { face: 'y', at: [6.7, 0.95] };
    return shelf(
      'ice',
      s,
      [2.2, 0.85, 1.75],
      shadow(s, [2.2, 0.85, 0]) +
        block(s, [0, 0, 0], [1, 0.85, 1.72], STEEL, EDGE) +
        letters(s, [0.5, -0.01, 1.42], 22, 'ICE', '#0b2233') +
        pane(s, [0.1, 0, 0.56], [0.8, 0.78], '#12384f') +
        put(s, '氷', { at: [0.5, -0.03, 0.6], room: [0.98, 0.72], scale: 1.12, thick: 0.02 }) +
        pane(s, [0.1, 0, 0.14], [0.8, 0.3], '#8fa9b0') +
        block(s, [1.06, 0.05, 0], [1.14, 0.8, 0.76], DARKWOOD) +
        pane(s, [1.14, 0.05, 0.1], [0.46, 0.54], '#8d6240') +
        pane(s, [1.66, 0.05, 0.1], [0.46, 0.54], '#8d6240') +
        block(s, [1.02, 0, 0.76], [1.2, 0.85, 0.07], WOOD, '#f3d9a4') +
        put(s, '電子レンジ', { at: [1.62, 0.14, 0.83], room: [1.16, 0.68], scale: 1.12, thick: 0.56 }),
      0.3,
    );
  };

  const stairs = () => {
    const s: Spot = { face: 'x', at: [1.5, 4.45] };
    const [w, n] = [1.7, 7];
    const steps = Array.from({ length: n }, (_, i) => block(s, [0, 0.1 + i * 0.19, 0], [w, 1.34 - i * 0.19, 0.17 * (i + 1)], { z: '#cbb48c', y: '#8f7a5a', x: '#a8906b' }, '#e6cfa0')).reverse().join('');
    const rail = line([inSpot(s, w, 0.1, 0.9), inSpot(s, w, 1.4, 2)], '#8d6240', 9) + [0.1, 0.55, 1, 1.4].map((b) => line([inSpot(s, w, b, Math.max(0, (b - 0.1) * 0.89)), inSpot(s, w, b, 0.9 + (b - 0.1) * 0.85)], '#b4cbd0', 4)).join('');
    const wall: Spot = { face: 'x', at: [0.05, 4.45] };
    return shelf(
      'stairs',
      s,
      [3.1, 1.45, 2.75],
      block(wall, [0, 0, 0], [w, 0.04, 2.18], DARKWOOD, EDGE) +
        pane(wall, [0.1, 0, 0], [w - 0.2, 2.08], '#231d1a') +
        rail +
        steps +
        put(wall, '非常口', { at: [0.95, -0.03, 2.24], room: [1.4, 0.54], scale: 1.05, thick: 0.04 }) +
        put(s, '消火器', { at: [2.72, 1.05, 0], room: [0.74, 1], scale: 1.16, thick: 0.24 }),
      0.3,
    );
  };

  const sconce = (x: number) => block({ face: 'y', at: [x, 0.14] }, [0, 0, 1.7], [0.16, 0.12, 0.4], { z: '#fff5d6', y: '#fbe6b0', x: '#e9cf9f' });
  return finish(
    room([W, D, H], { ...WARM, floor: '#6c5c50', tile: '#786759' }) +
      elevator() +
      sconce(3.3) +
      door() +
      sconce(5.95) +
      ice() +
      rug(2.4, 1.7, 5.9, 1.6, '#2d5566', '#c3a473') +
      stairs() +
      block({ face: 'y', at: [4, 4.4] }, [0, 0, 0], [1.5, 0.5, 0.62], DARKWOOD, EDGE) +
      plant({ face: 'y', at: [4, 4.4] }, [0.5, 0.05, 0.62], 0.9) +
      rim([W, D], NAVY),
    [W, D, H],
  );
});
