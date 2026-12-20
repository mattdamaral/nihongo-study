// The sushi restaurant. Everything is drawn back to front.
import { chair, draw, on, once, plant, rim, room, shadow, table, unit, type Art } from './kit';
import { block, DARKWOOD, EDGE, inSpot, IVORY, line, NAVY, poly, STEEL, TEAL, WOOD, type Point, type Spot } from './iso';

const W = 9.2;
const D = 8.6;
const H = 3;

const { put, shelf, finish } = draw('sushi');

function kitchen(): string {
  const s: Spot = { face: 'y', at: [0.35, 0.95] };
  const size: Point = [4.3, 0.95, 2.5];
  const p = (u: number, b: number, z: number) => inSpot(s, u, b, z);
  const top = 0.95;
  return shelf(
    'kitchen',
    s,
    size,
    shadow(s, size) +
      // A rail on the wall for the knives, and what's under the worktop.
      poly([p(1.15, 0.94, 1.2), p(4.3, 0.94, 1.2), p(4.3, 0.94, 2.5), p(1.15, 0.94, 2.5)], '#2c6474') +
      block(s, [1.35, 0.88, 2.34], [1.5, 0.06, 0.08], STEEL) +
      put(s, '包丁', { at: [2.1, 0.84, 1.48], room: [1.5, 0.96], count: 3, gap: 0.42, thick: 0.03 }) +
      put(s, '冷蔵庫', { at: [0.53, 0.05, 0], room: [1.02, 1.86], thick: 0.8 }) +
      block(s, [1.15, 0.08, 0], [3.15, 0.87, top - 0.08], NAVY) +
      block(s, [1.12, 0.02, top - 0.08], [3.2, 0.93, 0.08], STEEL, EDGE) +
      [2.1, 3.1].map((u) => line([p(u, 0.08, 0.12), p(u, 0.08, 0.82)], '#0b2233', 3)).join('') +
      put(s, 'まな板', { at: [3.75, 0.62, top], room: [1, 0.6], scale: 1.1, thick: 0.06 }) +
      put(s, '鍋', { at: [1.68, 0.3, top], room: [0.9, 0.54], scale: 1.15, thick: 0.24 }) +
      put(s, 'ご飯', { at: [2.55, 0.22, top], room: [0.74, 0.5], scale: 1.1, thick: 0.14 }) +
      put(s, '海苔', { at: [3.3, 0.14, top], room: [0.66, 0.58], count: 1, scale: 1, thick: 0.1 }),
    0.1,
  );
}

function dishes(): string {
  const s: Spot = { face: 'y', at: [5.35, 0.85] };
  const size: Point = [3.3, 0.85, 2.3];
  const rows = [['お皿', 'お盆'], ['お椀', '湯のみ'], ['グラス']];
  const z = [0.2, 0.98, 1.7];
  return shelf(
    'dishes',
    s,
    size,
    unit(
      s,
      size,
      z,
      (i) =>
        rows[i]!.map((word, k) => {
          const one = rows[i]!.length === 1;
          return put(s, word, { at: [one ? 1.62 : 0.83 + k * 1.6, 0.16, z[i]!], room: [one ? 3.1 : 1.54, 0.6], count: one ? 7 : word === 'お盆' ? 1 : word === '湯のみ' ? 3 : 2, gap: word === '湯のみ' ? 0.46 : one ? 0.42 : 0.68, scale: word === 'お盆' ? 1.15 : word === 'お椀' ? 1.2 : word === 'お皿' ? 1.1 : 1.05, thick: one || word === '湯のみ' ? 0.22 : word === 'お椀' ? 0.2 : 0.08 });
        }).join(''),
      DARKWOOD,
      '#5a4030',
    ),
    0.1,
  );
}

function menu(): string {
  const s: Spot = { face: 'x', at: [0.12, 7] };
  const size: Point = [4.2, 0.12, 1.5];
  const board: Spot = s;
  const at = (u: number): Point => [u, -0.03, 1.36];
  return shelf(
    'menu',
    board,
    [size[0], size[1], 2.72],
    block(board, [0, 0, 1.2], size, DARKWOOD, EDGE) +
      poly([inSpot(s, 0.1, 0, 1.28), inSpot(s, 4.1, 0, 1.28), inSpot(s, 4.1, 0, 2.62), inSpot(s, 0.1, 0, 2.62)], '#3a281c') +
      put(s, 'おすすめ', { at: at(0.48), room: [0.66, 1.26], scale: 1.32, thick: 0.03 }) +
      put(s, 'おまかせ', { at: at(1.18), room: [0.66, 1.26], scale: 1.32, thick: 0.03 }) +
      ['握り', '巻き寿司', 'ちらし寿司'].map((word, i) => put(s, word, { at: [1.98 + i * 0.84, -0.03, 1.56], room: [0.8, 0.9], scale: 1.15, thick: 0.03 })).join('') +
      // Lights over the board.
      [0.8, 2.1, 3.4].map((u) => line([inSpot(s, u, 0.1, 2.85), inSpot(s, u, -0.14, 2.82)], '#0b2233', 5) + poly([inSpot(s, u - 0.1, -0.14, 2.84), inSpot(s, u + 0.1, -0.14, 2.84), inSpot(s, u + 0.16, -0.14, 2.72), inSpot(s, u - 0.16, -0.14, 2.72)], '#fbe6b0')).join(''),
    0.35,
  );
}

const BAR: Spot = { face: 'y', at: [2.5, 4.05] };
const TOP = 1;

function counter(): string {
  const s = BAR;
  const size: Point = [5.9, 1.2, 1.9];
  const p = (u: number, b: number, z: number) => inSpot(s, u, b, z);
  return shelf(
    'counter',
    { ...s, at: [5.6, 4.7] },
    [2.8, 2.1, 1.9],
    put(s, '板前', { at: [4.5, 1.5, 0], room: [0.8, 2], scale: 1.1, thick: 0.1 }) +
      shadow(s, size) +
      block(s, [0.1, 0.15, 0], [5.7, 1.05, TOP - 0.12], DARKWOOD) +
      Array.from({ length: 18 }, (_, i) => line([p(0.3 + i * 0.32, 0.15, 0.08), p(0.3 + i * 0.32, 0.15, 0.82)], '#4e3220', 3)).join('') +
      block(s, [0, 0, TOP - 0.12], [5.9, 1.2, 0.12], WOOD, '#f3d9a4') +
      // Place mats.
      [4.15, 5.15].map((u) => poly([p(u, 0.1, TOP), p(u + 0.62, 0.1, TOP), p(u + 0.62, 0.42, TOP), p(u, 0.42, TOP)], '#f6e6c6')).join('') +
      put(s, 'お酒', { at: [5.45, 0.5, TOP], room: [0.74, 0.66], scale: 1.1, thick: 0.2 }) +
      [0.35, 1.5, 2.65].map((u) => chair(s, [u, -0.6], WOOD, NAVY, 'front')).join('') +
      put(s, '椅子', { at: [4.65, -0.6, 0], room: [2, 0.98], count: 2, gap: 1.15, solid: (u) => chair(s, [u - 0.28, -0.6], WOOD, NAVY, 'front') }),
    0.35,
  );
}

function toppings(): string {
  const s: Spot = { face: 'y', at: [BAR.at[0] + 0.3, BAR.at[1] - 0.18] };
  const size: Point = [3.5, 0.86, 0.95];
  const rows = [['まぐろ', 'サーモン', 'えび', 'いか'], ['たこ', 'ほたて', 'うに', 'あなご']];
  const p = (u: number, b: number, z: number) => inSpot(s, u, b, TOP + z);
  const at: Spot = s;
  const row = (i: number, b: number, z: number) => rows[i]!.map((word, k) => put(at, word, { at: [0.44 + k * 0.87, b, TOP + z], room: [0.84, 0.42], scale: 1.18, thick: 0.12 })).join('');
  const pane = (points: Point[], opacity: number) => poly(points, '#cfeef0', `opacity="${opacity}"`);
  return shelf(
    'toppings',
    s,
    [size[0], size[1], TOP + size[2]],
    block(at, [0, 0, TOP], [3.5, 0.86, 0.07], NAVY, EDGE) +
      poly([p(0, 0.86, 0.07), p(3.5, 0.86, 0.07), p(3.5, 0.86, 0.95), p(0, 0.86, 0.95)], '#1c5a6d') +
      block(at, [0.02, 0.44, TOP + 0.07], [3.46, 0.42, 0.36], { ...STEEL, z: '#e6f2f1' }) +
      row(1, 0.5, 0.43) +
      poly([p(0.02, 0.02, 0.075), p(3.48, 0.02, 0.075), p(3.48, 0.44, 0.075), p(0.02, 0.44, 0.075)], '#e6f2f1') +
      row(0, 0.06, 0.08) +
      `<g class="glass">${pane([p(0, 0, 0.07), p(3.5, 0, 0.07), p(3.5, 0.3, 0.95), p(0, 0.3, 0.95)], 0.07)}${poly([p(0.5, 0.3, 0.95), p(0.9, 0.3, 0.95), p(0.5, 0, 0.07), p(0.1, 0, 0.07)], '#fff', 'opacity=".1"')}${pane([p(3.5, 0, 0.07), p(3.5, 0.86, 0.07), p(3.5, 0.86, 0.95), p(3.5, 0.3, 0.95)], 0.14)}${pane([p(0, 0.3, 0.95), p(3.5, 0.3, 0.95), p(3.5, 0.86, 0.95), p(0, 0.86, 0.95)], 0.12)}${line([p(0, 0, 0.07), p(0, 0.3, 0.95), p(3.5, 0.3, 0.95), p(3.5, 0, 0.07)], EDGE, 3)}${line([p(0, 0.3, 0.95), p(0, 0.86, 0.95), p(3.5, 0.86, 0.95), p(3.5, 0.3, 0.95)], EDGE, 3)}${line([p(3.5, 0.86, 0.95), p(3.5, 0.86, 0.07)], EDGE, 3)}</g>`,
    0.65,
  );
}

const PLATE = '<circle r="26" fill="#fdf8ec"/><circle r="18" fill="none" stroke="#3d86a8" stroke-width="2.5"/>';

function tableFor(): string {
  const s: Spot = { face: 'y', at: [1, 6.75] };
  const z = 0.78;
  const p = (u: number, b: number) => inSpot(s, u, b, z);
  return shelf(
    'table',
    s,
    [3.5, 1.5, 1.3],
    chair(s, [0.5, 1.55], WOOD, NAVY, 'rear') +
      chair(s, [2.4, 1.55], WOOD, NAVY, 'rear') +
      table(s, [0, 0], [3.5, 1.45, z], WOOD) +
      [0.45, 1.75, 3.05].map((u) => on('z', p(u, 1.12), PLATE)).join('') +
      put(s, 'おしぼり', { at: [0.5, 0.3, z], room: [0.72, 0.5], scale: 1.2, thick: 0.14 }) +
      put(s, 'お箸', { at: [1.2, 0.3, z], room: [0.6, 0.66], scale: 0.95, thick: 0.12 }) +
      put(s, 'わさび', { at: [1.82, 0.3, z], room: [0.6, 0.5], scale: 1.3, thick: 0.09 }) +
      put(s, 'ガリ', { at: [2.45, 0.3, z], room: [0.62, 0.5], scale: 1.3, thick: 0.09 }) +
      put(s, '醤油', { at: [3.06, 0.3, z], room: [0.58, 0.62], scale: 1.2, thick: 0.14 }),
    0.2,
    1.3,
  );
}

/** A second table, laid for two. It opens the same section as the first. */
function smallTable(): string {
  const s: Spot = { face: 'y', at: [5.7, 7.35] };
  const p = (u: number, b: number) => inSpot(s, u, b, 0.78);
  return `<g data-a="scene" data-v="table">${
    chair(s, [0.25, 1.35], WOOD, NAVY, 'rear') +
    chair(s, [1, 1.35], WOOD, NAVY, 'rear') +
    table(s, [0, 0], [1.8, 1.25, 0.78], WOOD) +
    [0.5, 1.3].map((u) => on('z', p(u, 0.95), PLATE) + on('z', p(u, 0.35), PLATE)).join('') +
    plant(s, [0.78, 0.5, 0.78], 0.5, TEAL) +
    chair(s, [0.25, -0.45], WOOD, NAVY, 'front') +
    chair(s, [1, -0.45], WOOD, NAVY, 'front')
  }</g>`;
}

function entrance(): string {
  const s: Spot = { face: 'y', at: [0.2, D + 0.12] };
  const size: Point = [3.9, 0.5, 2.45];
  const screen = (u: number, w: number) =>
    block(s, [u, 0, 0], [w, 0.1, 2.2], DARKWOOD, EDGE) +
    [0, 1, 2, 3].flatMap((r) => [0, 1].map((c) => { const [x, y, dx, dy] = [u + 0.08 + (c * (w - 0.12)) / 2, 0.52 + r * 0.41, (w - 0.2) / 2, 0.36]; return poly([inSpot(s, x, 0, y), inSpot(s, x + dx, 0, y), inSpot(s, x + dx, 0, y + dy), inSpot(s, x, 0, y + dy)], '#f0cf8e'); })).join('');
  return shelf(
    'entrance',
    { ...s, at: [0.2, D + 0.5] },
    size,
    screen(0, 0.8) +
      put(s, 'ドア', { at: [1.85, -0.02, 0.06], room: [2.06, 1.6], count: 2, gap: 1.02, thick: 0.06 }) +
      screen(2.92, 0.95) +
      block(s, [-0.1, -0.12, 2.2], [4.1, 0.34, 0.16], NAVY, EDGE) +
      put(s, 'のれん', { at: [1.85, -0.14, 1.42], room: [2.3, 0.8], scale: 1.04, thick: 0.02 }) +
      line([inSpot(s, 0.38, -0.2, 2.2), inSpot(s, 0.38, -0.2, 2)], '#0b2233', 4) +
      put(s, '提灯', { at: [0.38, -0.26, 1.14], room: [0.66, 0.92], scale: 1.15, thick: 0.1 }) +
      put(s, '看板', { at: [3.45, -0.3, 0], room: [0.74, 1.3], scale: 1.05, thick: 0.14 }),
    0.75,
  );
}

const maple = (s: Spot): string =>
  block(s, [0, 0, 0], [0.6, 0.6, 0.36], NAVY, EDGE) +
  on('y', inSpot(s, 0.3, 0.3, 0.34), `<path d="M0 0Q-4 -40 -18 -70M0 -10Q8 -50 20 -84M-6 -44Q-24 -56 -34 -62" stroke="#63422a" stroke-width="6" fill="none"/>${[[-20, -78, 22], [18, -92, 24], [-38, -62, 16], [2, -62, 18], [34, -66, 17], [-2, -104, 16]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${['#b5402f', '#c9574a', '#a33527', '#d9735a', '#b5402f', '#d9735a'][i]}"/>`).join('')}`, 1.15);

export const sushi = once((): Art => {
  const front: Spot = { face: 'y', at: [0, D + 0.12] };
  const beam = (a: Point, b: Point) => line([a, b], '#4e3220', 12);
  return finish(
    room([W, D, H], { left: '#1c3446', right: '#24455a', trim: ['#63422a', '#8d6240'], floor: '#23404f', tile: '#2d5061', ground: '#14303f' }, 1) +
      // Wooden beams and paper panels along the walls.
      [0, 1, 2, 3, 4].map((i) => poly([[0, D - i * 1.72, 2.86], [0, D - (i + 1) * 1.72 + 0.1, 2.86], [0, D - (i + 1) * 1.72 + 0.1, 2.76], [0, D - i * 1.72, 2.76]], '#b98a52')).join('') +
      [4.9, 8.95].map((x) => beam([x, 0, 0.1], [x, 0, 2.86])).join('') +
      beam([0, 1.9, 0.1], [0, 1.9, 2.86]) +
      menu() +
      kitchen() +
      dishes() +
      counter() +
      toppings() +
      maple({ face: 'y', at: [0.2, 2.9] }) +
      tableFor() +
      smallTable() +
      rim([W, D], DARKWOOD, [0.1, 4.2]) +
      poly([[1, D + 0.2, 0], [3.1, D + 0.2, 0], [3.1, D + 0.9, 0], [1, D + 0.9, 0]], '#4a5f6b') +
      entrance() +
      maple({ face: 'y', at: [8.35, 7.5] }) +
      plant(front, [4.45, -0.6, 0], 1.1, IVORY),
    [W, D, H],
    1,
  );
});
