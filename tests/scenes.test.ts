import { describe, expect, it } from 'vitest';
import { GOODS } from '../src/art/goods';
import { konbini } from '../src/art/konbini';
import { hasKanji, kana } from '../src/core/jp';
import { SCENES } from '../src/data/scenes';
import { WORD_BY_ID } from '../src/data/words';

const ART = { konbini: konbini() };

describe('scenes', () => {
  it('lists places with unique ids and readings, and opens only the drawn ones', () => {
    expect(new Set(SCENES.map((s) => s.id)).size).toBe(SCENES.length);
    for (const s of SCENES) expect(hasKanji(kana(s.jp)), s.jp).toBe(false);
    expect(SCENES.filter((s) => s.shelves.length).map((s) => s.id)).toEqual(Object.keys(ART));
  });

  for (const scene of SCENES.filter((s) => s.shelves.length)) {
    const { svg, view, shelves, goods } = ART[scene.id as keyof typeof ART];
    const words = scene.shelves.flatMap((s) => s.words);
    const times = (text: string) => svg.split(text).length - 1;

    it(`${scene.id}: has a real word and one drawing for everything on its shelves`, () => {
      expect(new Set(words).size).toBe(words.length);
      for (const s of scene.shelves) expect(WORD_BY_ID.has(s.title), s.title).toBe(true);
      for (const id of words) {
        expect(WORD_BY_ID.has(id), id).toBe(true);
        expect(times(`data-good="${id}"`), id).toBe(1);
      }
      expect([...goods.keys()].sort()).toEqual([...words].sort());
      expect(Object.keys(GOODS).sort()).toEqual([...words].sort());
    });
    it(`${scene.id}: opens the right word for each drawing`, () => {
      for (const s of scene.shelves) s.words.forEach((id, i) => expect(svg).toContain(`data-v="${s.id}/${i + 1}" data-good="${id}"`));
    });
    it(`${scene.id}: keeps every shelf in the picture, and every product on its shelf`, () => {
      const inside = ([x, y, w, h]: readonly number[], [X, Y, W, H]: readonly number[], slack: number) =>
        x! >= X! - slack && y! >= Y! - slack && x! + w! <= X! + W! + slack && y! + h! <= Y! + H! + slack;
      for (const s of scene.shelves) {
        const { box } = shelves.get(s.id)!;
        expect(inside(box, view, 0), s.id).toBe(true);
        for (const id of s.words) expect(inside(goods.get(id)!, box, 12), id).toBe(true);
      }
    });
    it(`${scene.id}: has no broken numbers`, () => expect(svg).not.toMatch(/NaN|undefined|Infinity/));
  }
});
