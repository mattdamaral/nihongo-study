// Colors and shapes for flat art, drawn front-on: 100 to the unit, bottom middle at 0,0, up is negative.

export interface Good {
  w: number;
  h: number;
  /** The outline, for the glow, the hit area and the thickness. */
  o: string;
  body: string;
  /** Color of the sides. */
  side: string;
}

export const IVORY = '#f6ecd8';
export const GOLD = '#e9cf9f';
export const AMBER = '#e2a24c';
export const ORANGE = '#d97f3c';
export const BROWN = '#8a4f2a';
export const DARK = '#0b2233';
export const TEAL = '#5fb3b3';
export const DEEP = '#1c5a6d';
export const RED = '#c9574a';
export const GREEN = '#7fa86a';
export const LEAF = '#47774f';
export const WHITE = '#fdf8ec';
export const STEEL = '#b4cbd0';
export const WOOD = '#c98f4e';
export const WOOD_DARK = '#8a5a33';

export const P = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
export const L = (d: string, stroke: string, width: number) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const R = (x: number, y: number, w: number, h: number, fill: string, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
export const E = (x: number, y: number, rx: number, ry: number, fill: string, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
export const T = (x: number, y: number, size: number, fill: string, text: string) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="900" fill="${fill}" text-anchor="middle">${text}</text>`;

/** Rounded rectangle standing on the base line. */
export const rect = (w: number, h: number, r = 3) =>
  `M${-w / 2 + r} 0H${w / 2 - r}Q${w / 2} 0 ${w / 2} ${-r}V${-h + r}Q${w / 2} ${-h} ${w / 2 - r} ${-h}H${-w / 2 + r}Q${-w / 2} ${-h} ${-w / 2} ${-h + r}V${-r}Q${-w / 2} 0 ${-w / 2 + r} 0Z`;
/** A cup or basket: `bottom` and `top` are its widths. */
export const tub = (bottom: number, top: number, h: number) => `M${-bottom / 2} 0H${bottom / 2}L${top / 2} ${-h}H${-top / 2}Z`;
/** A pillow bag with crimped ends. */
export const bag = (w: number, h: number) => `M${-w / 2 + 2} 0H${w / 2 - 2}L${w / 2} -4Q${w / 2 - 4} ${-h / 2} ${w / 2} ${-h + 4}L${w / 2 - 2} ${-h}H${-w / 2 + 2}L${-w / 2} ${-h + 4}Q${-w / 2 + 4} ${-h / 2} ${-w / 2} -4Z`;
export const bun = (w: number, h: number) => `M${-w / 2} -5Q${-w / 2} ${-h} 0 ${-h}Q${w / 2} ${-h} ${w / 2} -5Q${w / 2} 0 ${w / 2 - 6} 0H${-w / 2 + 6}Q${-w / 2} 0 ${-w / 2} -5Z`;
export const crimp = (w: number, h: number, color: string) => L(`M${-w / 2 + 2} -4H${w / 2 - 2}M${-w / 2 + 2} ${-h + 4}H${w / 2 - 2}`, color, 1.5);

export const good = (w: number, h: number, side: string, o: string, fill: string, details: string): Good => ({ w, h, o, side, body: P(o, fill) + details });
