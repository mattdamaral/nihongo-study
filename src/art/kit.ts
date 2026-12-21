// What every scene is built with: tappable products and sections, the room, and some furniture.
import { SCENE_BY_ID } from '../data/scenes';
import { WORD_BY_ID } from '../data/words';
import { GOODS } from './goods';
import { block, bounds, corners, EDGE, inSpot, IVORY, line, onFace, poly, project, silhouette, TEAL, thickness, type Box, type Face, type Material, type Point, type Screen, type Spot } from './iso';

export interface Art {
  /** Everything inside the <svg>, in the same units as `view`. */
  svg: string;
  view: Box;
  /** Where each shelf is: what to zoom to and where its label goes. */
  shelves: Map<string, { box: Box; label: Screen }>;
  /** Where each product is, by word id. */
  goods: Map<string, Box>;
}

const GOODS_IDS = Object.keys(GOODS);
const artId = (word: string) => `good-${GOODS_IDS.indexOf(word)}`;

interface Put {
  /** Middle of its place along the furniture, distance from the front, height. */
  at: Point;
  /** The room it gets: what can be tapped. */
  room: readonly [w: number, h: number];
  count?: number;
  /** Distance between copies. */
  gap?: number;
  scale?: number;
  /** Lies flat and is seen from above; `room` then goes back instead of up. */
  flat?: boolean;
  thick?: number;
  /** Draws each copy as real furniture at `u`, in place of its flat art. */
  solid?: (u: number) => string;
}

/** The tools for drawing one scene. They note where its sections and products end up. */
export function draw(id: string) {
  const scene = SCENE_BY_ID.get(id)!;
  const shelves: Art['shelves'] = new Map();
  const goods: Art['goods'] = new Map();

  /** One tappable product: `count` copies side by side with a glow behind them. */
  function put(s: Spot, word: string, { at: [u, b, z], room: [w, h], count = 1, gap = 0, scale = 1, flat = false, thick = 0.16, solid: make }: Put): string {
    const shelf = scene.shelves.find((x) => x.words.includes(word))!;
    const { o, side } = GOODS[word]!;
    const face = flat ? 'z' : s.face;
    // Back to front: along an x face, the first copy is the nearest one.
    const places = Array.from({ length: count }, (_, i) => u + (i - (count - 1) / 2) * gap);
    if (s.face === 'x' && !flat) places.reverse();
    const spots = places.map((at) => inSpot(s, at, b, z + (flat ? thick : 0)));
    const things = spots.map((p) => ({ m: onFace(face, p, scale), sides: thickness(o, face, p, scale, thick) }));
    const solid = make ? places.map(make) : things.map(({ m, sides }) => `<path d="${sides}" fill="${side}"/><use href="#${artId(word)}" transform="${m}"/>`);
    const glow = make ? solid.map((x) => x.replace(/ (fill|stroke|stroke-width)="[^"]*"/g, '')) : things.map(({ m, sides }) => `<path d="${sides}"/><path d="${o}" transform="${m}"/>`);
    const area: Point[] = flat
      ? [inSpot(s, u - w / 2, b, z), inSpot(s, u + w / 2, b, z), inSpot(s, u + w / 2, b + h, z), inSpot(s, u - w / 2, b + h, z)]
      : [inSpot(s, u - w / 2, b, z), inSpot(s, u + w / 2, b, z), inSpot(s, u + w / 2, b, z + h), inSpot(s, u - w / 2, b, z + h)];
    goods.set(word, bounds(area));
    const value = `${shelf.id}/${shelf.words.indexOf(word) + 1}`;
    return `<g class="good" data-a="scene" data-v="${value}" data-good="${word}" aria-label="${WORD_BY_ID.get(word)!.en}">
      <g class="halo">${glow.join('')}</g>${solid.join('')}${poly(area, 'transparent')}</g>`;
  }

  /** A tappable shelf. `size` is the room it takes, which sets the zoom; `lift` and `along` move the label. */
  function shelf(id: string, s: Spot, size: Point, art: string, lift = 0, along = 0): string {
    const { name } = scene.shelves.find((x) => x.id === id)!;
    const box = bounds(corners(s, size));
    shelves.set(id, { box, label: project(inSpot(s, size[0] / 2 + along, 0, size[2] * 0.62 + lift)) });
    return `<g class="shelf" data-a="scene" data-v="${id}" data-shelf="${id}" aria-label="${name}">${poly(silhouette(s, size), 'transparent')}${art}</g>`;
  }

  /** The finished drawing of a room `w` by `d`, with walls `h` high and `porch` units of ground in front. */
  function finish(svg: string, [w, d, h]: Point, porch = 0): Art {
    const defs = `<defs>${[...goods.keys()].map((word) => `<g id="${artId(word)}">${GOODS[word]!.body}</g>`).join('')}</defs>`;
    const [left] = project([0, d + porch, 0]);
    const [right] = project([w, 0, 0]);
    const [, top] = project([0, 0, h]);
    const [, bottom] = project([w, d + porch, 0]);
    const pad = 14;
    return { svg: defs + svg, view: [left - pad, top - pad, right - left + pad * 2, bottom - top + pad * 2], shelves, goods };
  }

  return { put, shelf, finish };
}

/** One more copy of a product drawn elsewhere in the same scene, as decoration: tapping it opens nothing. */
export function again(s: Spot, word: string, [u, b, z]: Point, scale = 1, thick = 0.16): string {
  const { o, side } = GOODS[word]!;
  const p = inSpot(s, u, b, z);
  return `<path d="${thickness(o, s.face, p, scale, thick)}" fill="${side}"/><use href="#${artId(word)}" transform="${onFace(s.face, p, scale)}"/>`;
}

/** A product on its own, drawn in full so it works anywhere. */
export function standalonePicture(word: string): string {
  const { w, h, body } = GOODS[word]!;
  return `<svg class="picture" viewBox="${-w / 2 - 4} ${-h - 4} ${w + 8} ${h + 8}" aria-hidden="true">${body}</svg>`;
}

/** A product on its own, for the word panel. Uses the drawings in the open scene's <defs>. */
export function goodPicture(word: string): string {
  const { w, h } = GOODS[word]!;
  return `<svg class="picture" viewBox="${-w / 2 - 4} ${-h - 4} ${w + 8} ${h + 8}" aria-hidden="true"><use href="#${artId(word)}"/></svg>`;
}

// --- The room ---

interface Look {
  /** Wall colors: the left one is in the shade. */
  left: string;
  right: string;
  /** The band along the top of the walls. */
  trim: readonly [left: string, right: string];
  floor: string;
  tile: string;
  ground?: string;
  /** How far apart the lines on the floor are. */
  step?: number;
}

/** A floor and the two walls at the back. */
export function room([w, d, h]: Point, { left, right, trim, floor, tile, ground = '#0c2a3d', step = 1 }: Look, porch = 0): string {
  const band = (z: number, tall: number, l: string, r: string) =>
    poly([[0, d, z], [0, 0, z], [0, 0, z + tall], [0, d, z + tall]], l) + poly([[0, 0, z], [w, 0, z], [w, 0, z + tall], [0, 0, z + tall]], r);
  const lines = (size: number) => Array.from({ length: Math.ceil(size / step) - 1 }, (_, i) => (i + 1) * step);
  return (
    (porch ? poly([[0, d, 0], [w, d, 0], [w, d + porch, 0], [0, d + porch, 0]], ground) : '') +
    poly([[0, 0, 0], [w, 0, 0], [w, d, 0], [0, d, 0]], floor) +
    lines(w).map((x) => line([[x, 0, 0], [x, d, 0]], tile, 1.5)).join('') +
    lines(d).map((y) => line([[0, y, 0], [w, y, 0]], tile, 1.5)).join('') +
    band(0, h, left, right) +
    band(0, 0.12, ...trim) +
    band(h - 0.14, 0.14, ...trim) +
    line([[0, d, h], [0, 0, h], [w, 0, h]], EDGE, 5) +
    line([[0, d, h - 0.14], [0, 0, h - 0.14], [w, 0, h - 0.14]], EDGE, 2) +
    line([[0, 0, 0], [0, 0, h - 0.14]], '#0006', 3)
  );
}

/** The low walls at the front. Leaves a gap in the left one from `gap[0]` to `gap[1]`. */
export function rim([w, d]: readonly [number, number, ...number[]], m: Material, gap: readonly [number, number] = [0, 0]): string {
  const s: Spot = { face: 'y', at: [0, d + 0.12] };
  return (
    poly([[w, 0, 0], [w, d, 0], [w, d, 0.06], [w, 0, 0.06]], m.x) +
    line([[w, 0, 0.06], [w, d, 0.06]], EDGE, 3) +
    (gap[0] ? block(s, [0, 0, 0], [gap[0], 0.12, 0.16], m, EDGE) : '') +
    block(s, [gap[1], 0, 0], [w - gap[1], 0.12, 0.16], m, EDGE)
  );
}

// --- Furniture ---

/** Flat art on a face, for things that aren't tapped on their own. */
export const on = (face: Face, p: Point, svg: string, scale = 1) => `<g transform="${onFace(face, p, scale)}">${svg}</g>`;

/** A sign's letters. */
export const letters = (s: Spot, at: Point, size: number, text: string, fill = '#f6ecd8') =>
  on(s.face, inSpot(s, ...at), `<text font-size="${size}" font-weight="900" fill="${fill}" text-anchor="middle">${text}</text>`);

export const shadow = (s: Spot, [w, d]: Point) =>
  poly([inSpot(s, -0.1, -0.28, 0), inSpot(s, w + 0.05, -0.28, 0), inSpot(s, w + 0.05, d, 0), inSpot(s, -0.1, d, 0)], '#04121d', 'opacity=".45"');

/** An open shelf unit with boards at the given heights; `fill` draws what stands on each. */
export function unit(s: Spot, [w, d, h]: Point, boards: number[], fill: (board: number) => string, m: Material = TEAL, inside = '#17485a'): string {
  const p = (u: number, b: number, z: number) => inSpot(s, u, b, z);
  const far = s.face === 'y' ? 0 : w;
  const near = s.face === 'y' ? w - 0.06 : 0;
  return (
    shadow(s, [w, d, h]) +
    // Stops short of the near end, so it can't show past it.
    poly([p(s.face === 'x' ? 0.03 : 0, d, 0), p(s.face === 'y' ? w - 0.03 : w, d, 0), p(s.face === 'y' ? w - 0.03 : w, d, h), p(s.face === 'x' ? 0.03 : 0, d, h)], inside) +
    poly([p(far, 0, 0), p(far, d, 0), p(far, d, h), p(far, 0, h)], '#0f3346') +
    boards.map((z, i) => block(s, [0, 0, z - 0.09], [w, d, 0.09], { ...IVORY, z: '#2c6474' }) + fill(i)).join('') +
    block(s, [0, 0, 0], [w, 0.05, Math.max(boards[0]! - 0.09, 0.02)], m) +
    block(s, [near, 0, 0], [0.06, d, h], m, EDGE) +
    block(s, [0, 0, h], [w, d, 0.12], m, EDGE)
  );
}

/** Glass: a light pane with a shine across it. Taps go through to what's behind. */
export function glass(s: Spot, [u, b, z]: Point, [w, h]: readonly [number, number], frame = EDGE): string {
  const p = (pu: number, pz: number) => inSpot(s, u + pu * w, b, z + pz * h);
  return `<g class="glass">${poly([p(0, 0), p(1, 0), p(1, 1), p(0, 1)], '#cfeef0', 'opacity=".07"')}${poly([p(0.16, 1), p(0.34, 1), p(0.14, 0), p(0, 0), p(0, 0.3)], '#ffffff', 'opacity=".07"')}${line([p(0, 0), p(1, 0), p(1, 1), p(0, 1), p(0, 0)], frame, 2.5)}</g>`;
}

export const even = (words: string[], w: number, word: string, from = 0) => from + ((words.indexOf(word) + 0.5) * w) / words.length;

/** A potted plant; `at` is the left corner of its pot. */
export const plant = (s: Spot, [u, b, z]: Point, size = 1, pot: Material = IVORY) =>
  block(s, [u, b, z], [0.46 * size, 0.46 * size, 0.34 * size], pot) +
  on(s.face, inSpot(s, u + 0.23 * size, b + 0.22 * size, z + 0.3 * size), [[-20, -14, 13], [0, -26, 16], [19, -13, 13], [-9, -10, 13], [10, -9, 12]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${['#3f6f4a', '#5d9163', '#4f8256', '#6fa573', '#3f6f4a'][i]}"/>`).join(''), size);

/** A table: a top on four legs. */
export function table(s: Spot, [u, b]: readonly [number, number], [w, d, h]: Point, m: Material): string {
  const leg = (pu: number, pb: number) => block(s, [pu, pb, 0], [0.1, 0.1, h - 0.1], m);
  const at: Spot = { ...s, at: inSpot(s, u, b, 0).slice(0, 2) as unknown as Spot['at'] };
  return shadow(at, [w, d, 0]) + leg(u, b + d - 0.1) + leg(u + w - 0.1, b + d - 0.1) + leg(u, b) + leg(u + w - 0.1, b) + block(s, [u, b, h - 0.1], [w, d, 0.1], m, EDGE);
}

/** A chair facing away from the front (`back` at the front) or towards it. */
export function chair(s: Spot, [u, b]: readonly [number, number], m: Material, seat: Material, back: 'front' | 'rear'): string {
  const leg = (pu: number, pb: number) => block(s, [u + pu, b + pb, 0], [0.07, 0.07, 0.4], m);
  const rest = block(s, [u, b + (back === 'front' ? 0 : 0.45), 0.44], [0.55, 0.07, 0.5], m, EDGE);
  const base = leg(0, 0.45) + leg(0.48, 0.45) + leg(0, 0) + leg(0.48, 0) + block(s, [u, b, 0.4], [0.55, 0.52, 0.08], seat);
  return back === 'front' ? base + rest : leg(0, 0.45) + leg(0.48, 0.45) + rest + base;
}

/** Draws a room once, the first time it's needed. */
export const once = (make: () => Art) => {
  let art: Art | undefined;
  return () => (art ??= make());
};
