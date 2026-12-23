// Stroke geometry for kanji writing: turns KanjiVG paths into points and judges a drawn stroke against one.
// Everything is in KanjiVG's 109 × 109 box.

export type Pt = [number, number];

const TOKEN = /[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g;

/** Points along an SVG path made of M, L, C and S commands (all KanjiVG uses), `steps` per curve. */
export function pathPoints(d: string, steps = 12): Pt[] {
  const t = d.match(TOKEN) ?? [];
  const pts: Pt[] = [];
  let i = 0;
  let cmd = '';
  let x = 0;
  let y = 0;
  // The last curve's second control point, mirrored by S.
  let cx = 0;
  let cy = 0;
  const num = () => Number(t[i++]);
  const curve = (x1: number, y1: number, x2: number, y2: number, ex: number, ey: number) => {
    for (let k = 1; k <= steps; k++) {
      const u = k / steps;
      const v = 1 - u;
      pts.push([v * v * v * x + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * ex, v * v * v * y + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * ey]);
    }
    [cx, cy, x, y] = [x2, y2, ex, ey];
  };
  while (i < t.length) {
    if (/[a-zA-Z]/.test(t[i]!)) cmd = t[i++]!;
    const rel = cmd !== cmd.toUpperCase();
    const ox = rel ? x : 0;
    const oy = rel ? y : 0;
    switch (cmd.toUpperCase()) {
      case 'M':
      case 'L':
        x = ox + num();
        y = oy + num();
        [cx, cy] = [x, y];
        pts.push([x, y]);
        // Numbers after a move are lines.
        if (cmd.toUpperCase() === 'M') cmd = rel ? 'l' : 'L';
        break;
      case 'C':
        curve(ox + num(), oy + num(), ox + num(), oy + num(), ox + num(), oy + num());
        break;
      case 'S':
        curve(2 * x - cx, 2 * y - cy, ox + num(), oy + num(), ox + num(), oy + num());
        break;
      default:
        throw new Error(`Unknown path command ${cmd}`);
    }
  }
  return pts;
}

const gap = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export const lengthOf = (pts: Pt[]) => pts.slice(1).reduce((sum, p, i) => sum + gap(pts[i]!, p), 0);

/** `n` points spread evenly along the line. */
export function resample(pts: Pt[], n: number): Pt[] {
  const total = lengthOf(pts);
  if (!pts.length) return [];
  if (total === 0) return Array.from({ length: n }, () => [...pts[0]!] as Pt);
  const out: Pt[] = [[...pts[0]!]];
  let seg = 0;
  let before = 0;
  for (let k = 1; k < n - 1; k++) {
    const at = (total * k) / (n - 1);
    while (seg < pts.length - 2 && before + gap(pts[seg]!, pts[seg + 1]!) < at) before += gap(pts[seg]!, pts[++seg]!);
    const a = pts[seg]!;
    const b = pts[seg + 1]!;
    const u = Math.min(1, (at - before) / (gap(a, b) || 1));
    out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
  }
  out.push([...pts[pts.length - 1]!]);
  return out;
}

const SAMPLES = 24;
const meanGap = (a: Pt[], b: Pt[]) => a.reduce((sum, p, i) => sum + gap(p, b[i]!), 0) / a.length;

/** How far a drawn stroke may stray on average: more room on long strokes. */
export const allowance = (model: Pt[]) => Math.min(20, 11 + 0.08 * lengthOf(model));

export interface Verdict {
  ok: boolean;
  /** The right place and shape, drawn from the wrong end. */
  backwards: boolean;
}

/**
 * Whether a drawn stroke is stroke `index` of a kanji: close to it all the way along, started at its start,
 * and, unless it's very close, not clearly closer to another of the kanji's strokes (as when two lines run side by side).
 */
export function judgeStroke(drawn: Pt[], strokes: Pt[][], index: number): Verdict {
  const model = strokes[index]!;
  if (!drawn.length) return { ok: false, backwards: false };
  const a = resample(drawn, SAMPLES);
  const b = resample(model, SAMPLES);
  const limit = allowance(model);
  const near = meanGap(a, b);
  const reversed = meanGap(a, [...b].reverse());
  // Either way round, so a stroke drawn backwards is still recognised as this one.
  const either = (other: Pt[]) => {
    const c = resample(other, SAMPLES);
    return Math.min(meanGap(a, c), meanGap(a, c.reverse()));
  };
  const best = Math.min(near, reversed);
  // Well inside the allowance counts as this stroke even where strokes crowd together (the dots of 灬).
  const closerToOther = near > limit / 2 && strokes.some((other, i) => i !== index && either(other) < best * 0.75);
  // Drawn the right way round: the whole stroke lines up better forwards than backwards.
  const fromStart = lengthOf(model) < 15 || near <= reversed;
  const ok = near < limit && fromStart && !closerToOther;
  return { ok, backwards: !ok && !closerToOther && reversed < limit };
}
