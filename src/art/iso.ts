// Isometric drawing with SVG strings. The world is measured in units: x runs to the lower right,
// y to the lower left, z up. Flat art (see goods.ts) uses 100 to the unit and is skewed onto a face.

export type Point = readonly [x: number, y: number, z: number];
export type Screen = readonly [x: number, y: number];
export type Box = readonly [x: number, y: number, w: number, h: number];
/** Which way something faces: 'x' to the lower right, 'y' to the lower left, 'z' up. */
export type Face = 'x' | 'y' | 'z';

const KX = 86.6;
const KY = 56;
const KZ = 93;

const round = (n: number) => Math.round(n * 10) / 10;
export const project = ([x, y, z]: Point): Screen => [round((x - y) * KX), round((x + y) * KY - z * KZ)];

const path = (points: readonly Point[]) => `M${points.map((p) => project(p).join(' ')).join('L')}`;
export const poly = (points: readonly Point[], fill: string, extra = '') => `<path d="${path(points)}Z" fill="${fill}" ${extra}/>`;
export const line = (points: readonly Point[], stroke: string, width = 3, extra = '') =>
  `<path d="${path(points)}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

/** The smallest box around some points. */
export function bounds(points: readonly Point[]): Box {
  const s = points.map(project);
  const xs = s.map((p) => p[0]);
  const ys = s.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return [x, y, Math.max(...xs) - x, Math.max(...ys) - y];
}

const SKEW: Record<Face, string> = {
  x: '.866 -.56 0 .93',
  y: '.866 .56 0 .93',
  z: '.866 .56 -.866 .56',
};
/** Places flat art so that its bottom middle is at `p`. */
export const onFace = (face: Face, p: Point, scale = 1) => {
  const [x, y] = project(p);
  return `matrix(${SKEW[face]} ${x} ${y})${scale === 1 ? '' : ` scale(${scale})`}`;
};

/** One color per visible side. */
export interface Material {
  x: string;
  y: string;
  z: string;
}
export const TEAL: Material = { z: '#4b969b', y: '#23616e', x: '#184a5b' };
export const NAVY: Material = { z: '#215069', y: '#143c55', x: '#0e2d42' };
export const IVORY: Material = { z: '#f6e6c6', y: '#dcc193', x: '#c3a473' };
export const STEEL: Material = { z: '#a9c3c9', y: '#6f939e', x: '#527886' };
export const WOOD: Material = { z: '#dcaa68', y: '#ad7843', x: '#8f5e35' };
export const DARKWOOD: Material = { z: '#8d6240', y: '#63422a', x: '#4e3220' };
export const WHITE: Material = { z: '#fdf8ec', y: '#e3e6e0', x: '#bccacb' };
export const EDGE = '#e9cf9f';

/**
 * A spot to build furniture in: `u` goes right along its front as you face it,
 * `b` goes back from the front, `z` up.
 */
export interface Spot {
  face: 'x' | 'y';
  /** Front left corner on the floor. */
  at: readonly [x: number, y: number];
}
export const inSpot = ({ face, at: [x, y] }: Spot, u: number, b: number, z: number): Point =>
  face === 'y' ? [x + u, y - b, z] : [x - b, y - u, z];

/** A solid block, showing its front, its top and the end that faces the viewer. */
export function block(s: Spot, [u, b, z]: Point, [w, d, h]: Point, m: Material, edge = ''): string {
  const p = (pu: number, pb: number, pz: number) => inSpot(s, pu, pb, pz);
  const end = s.face === 'y' ? u + w : u;
  const endFace = s.face === 'y' ? 'x' : 'y';
  return (
    poly([p(end, b, z), p(end, b + d, z), p(end, b + d, z + h), p(end, b, z + h)], m[endFace]) +
    poly([p(u, b, z), p(u + w, b, z), p(u + w, b, z + h), p(u, b, z + h)], m[s.face]) +
    poly([p(u, b, z + h), p(u + w, b, z + h), p(u + w, b + d, z + h), p(u, b + d, z + h)], m.z) +
    (edge && line([p(u, b, z + h), p(u + w, b, z + h)], edge, 3) + line([p(end, b, z + h), p(end, b + d, z + h)], edge, 3))
  );
}

/** The corners of a block, for working out how much room something takes. */
export const corners = (s: Spot, [w, d, h]: Point): Point[] =>
  [0, w].flatMap((u) => [0, d].flatMap((b) => [0, h].map((z) => inSpot(s, u, b, z))));

/** The outline of a block as seen: six corners, one path. */
export function silhouette(s: Spot, [w, d, h]: Point): Point[] {
  const p = (u: number, b: number, z: number) => inSpot(s, u, b, z);
  return s.face === 'y'
    ? [p(0, 0, 0), p(w, 0, 0), p(w, d, 0), p(w, d, h), p(0, d, h), p(0, 0, h)]
    : [p(0, d, 0), p(0, 0, 0), p(w, 0, 0), p(w, 0, h), p(w, d, h), p(0, d, h)];
}

/** The corners of a path made of M, L, H, V, Q and Z, with each curve cut into short lines. */
function flatten(d: string): Screen[] {
  const out: Screen[] = [];
  let x = 0;
  let y = 0;
  for (const [, cmd, rest] of d.matchAll(/([MLHVQ])([^MLHVQZ]*)/g)) {
    const n = (rest!.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    const size = cmd === 'Q' ? 4 : cmd === 'H' || cmd === 'V' ? 1 : 2;
    for (let i = 0; i < n.length; i += size) {
      const [fromX, fromY] = [x, y];
      if (cmd === 'V') y = n[i]!;
      else if (cmd === 'H') x = n[i]!;
      else [x, y] = [n[i + size - 2]!, n[i + size - 1]!];
      if (cmd === 'Q') {
        for (const t of [0.25, 0.5, 0.75]) {
          const at = (a: number, c: number, b: number) => (1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * b;
          out.push([at(fromX, n[i]!, x), at(fromY, n[i + 1]!, y)]);
        }
      }
      out.push([x, y]);
    }
  }
  return out;
}

/** The sides of something with outline `d`: everything the outline passes over on its way `b` units in. */
export function thickness(d: string, face: Face, at: Point, scale: number, b: number): string {
  const [a1, b1, c1, d1] = SKEW[face].split(' ').map(Number) as [number, number, number, number];
  const [ox, oy] = project(at);
  const [dx, dy] = inward(face, b);
  const p = flatten(d).map(([x, y]) => [(a1 * x + c1 * y) * scale + ox, (b1 * x + d1 * y) * scale + oy] as const);
  return p
    .map(([x, y], i) => {
      const [u, v] = p[(i + 1) % p.length]!;
      const turn = (u - x) * dy - (v - y) * dx;
      if (Math.abs(turn) < 1) return '';
      // All drawn the same way round, so that overlapping pieces add up instead of cutting holes.
      const [from, to] = turn > 0 ? [[x, y], [u, v]] : [[u, v], [x, y]];
      return `M${round(from![0]!)} ${round(from![1]!)}L${round(to![0]!)} ${round(to![1]!)}l${dx} ${dy}L${round(from![0]! + dx)} ${round(from![1]! + dy)}Z`;
    })
    .join('');
}

/** Screen shift for going `b` units into the picture from a face. */
export const inward = (face: Face, b: number): Screen =>
  face === 'y' ? [round(KX * b), round(-KY * b)] : face === 'x' ? [round(-KX * b), round(-KY * b)] : [0, round(KZ * b)];
