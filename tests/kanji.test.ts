import { describe, expect, it } from 'vitest';
import STROKES from '../src/data/kanji-strokes.json';
import { ALL_KANJI, drawWriting, drillFor, isKanji, KANJI_BY_DECK, learnedKanji, wordsWith } from '../src/core/kanji';
import { judgeStroke, lengthOf, pathPoints, resample, type Pt } from '../src/core/strokes';
import { answerKanji, defaultState, parseState, practiseKanji } from '../src/core/state';
import { WORDS } from '../src/data/words';

const strokes = STROKES as unknown as Record<string, [string, number, number][]>;
const points = (c: string) => strokes[c]!.map(([d]) => pathPoints(d));

/** A wobbly hand: every point off by up to `by`, and the whole stroke shifted a little. */
function wobble(pts: Pt[], by: number, seed: number): Pt[] {
  let r = seed;
  const rand = () => ((r = (r * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const [sx, sy] = [rand() * by, rand() * by];
  return resample(pts, 30).map(([x, y]) => [x + sx + rand() * by, y + sy + rand() * by]);
}

describe('kanji', () => {
  it('has the stroke order of every kanji in the words', () => {
    expect(ALL_KANJI.length).toBeGreaterThan(200);
    for (const c of ALL_KANJI) expect(strokes[c], c).toBeDefined();
    expect(Object.keys(strokes).sort()).toEqual([...ALL_KANJI].sort());
    expect(KANJI_BY_DECK.flatMap((g) => g.kanji).sort()).toEqual([...ALL_KANJI].sort());
    expect(['一', '人', '口', '水', '食', '魚'].map((c) => strokes[c]!.length)).toEqual([1, 2, 3, 4, 9, 11]);
  });
  it('reads every path into points inside the box', () => {
    for (const c of ALL_KANJI) {
      for (const pts of points(c)) {
        expect(pts.length).toBeGreaterThan(1);
        for (const [x, y] of pts) {
          expect(x, c).toBeGreaterThan(-5);
          expect(x, c).toBeLessThan(114);
          expect(y, c).toBeGreaterThan(-5);
          expect(y, c).toBeLessThan(114);
        }
      }
    }
    // 一 is one stroke from left to right.
    const [one] = points('一');
    expect(one![0]![0]).toBeLessThan(one!.at(-1)![0]);
    expect(lengthOf(one!)).toBeGreaterThan(60);
  });
  it('accepts a wobbly copy of the right stroke, and spots one drawn backwards', () => {
    let seed = 1;
    let wobbly = 0;
    let long = 0;
    let told = 0;
    let passed = 0;
    for (const c of ALL_KANJI) {
      const all = points(c);
      all.forEach((pts, i) => {
        expect(judgeStroke(pts, all, i).ok, `${c} ${i + 1}`).toBe(true);
        wobbly++;
        if (judgeStroke(wobble(pts, 4, seed++), all, i).ok) passed++;
        if (lengthOf(pts) > 30) {
          const back = judgeStroke([...pts].reverse(), all, i);
          expect(back.ok, `${c} ${i + 1}`).toBe(false);
          long++;
          if (back.backwards) told++;
        }
      });
    }
    expect(passed / wobbly).toBeGreaterThan(0.97);
    // Usually it can say why; not when the reversed stroke looks like another one.
    expect(told / long).toBeGreaterThan(0.95);
  });
  it('rejects a wobbly next stroke drawn in place of the current one', () => {
    let pairs = 0;
    let passed = 0;
    let seed = 7;
    for (const c of ALL_KANJI) {
      const all = points(c);
      for (let i = 0; i + 1 < all.length; i++) {
        pairs++;
        if (judgeStroke(wobble(all[i + 1]!, 3, seed++), all, i).ok) passed++;
      }
    }
    expect(passed / pairs).toBeLessThan(0.02);
  });
  it('asks for words with kanji, missed ones most', () => {
    const s = defaultState();
    const words = WORDS.filter((w) => w.deck === 'food');
    const cards = drawWriting(s, words, 5, true);
    expect(cards).toHaveLength(5);
    for (const card of cards) {
      expect(card.write.length).toBeGreaterThan(0);
      for (const i of card.write) expect(isKanji([...card.word.id][i]!)).toBe(true);
    }
    // The word 水 comes up far more once 水 was missed.
    for (const c of ALL_KANJI) s.kanji[c] = true;
    const hits = () => Array.from({ length: 400 }, () => drawWriting(s, words, 3, true)).filter((r) => r.some((x) => x.word.id === '水')).length;
    const before = hits();
    answerKanji(s, [['水', false]]);
    expect(hits()).toBeGreaterThan(before * 2);
  });
  it('tests only the kanji practised, in any word that has them', () => {
    const s = defaultState();
    expect(learnedKanji(s).size).toBe(0);
    expect(drawWriting(s, WORDS, 10, true, Math.random, learnedKanji(s))).toEqual([]);
    practiseKanji(s, '水');
    practiseKanji(s, '食');
    answerKanji(s, [['牛', false]]);
    expect([...learnedKanji(s)].sort()).toEqual(['水', '牛', '食'].sort());
    const cards = drawWriting(s, WORDS, 100, true, Math.random, learnedKanji(s));
    expect(cards.length).toBeGreaterThan(3);
    // 牛乳 is asked, but only 牛 is written; 乳 is shown.
    expect(cards.find((c) => c.word.id === '牛乳')!.write).toEqual([0]);
    for (const card of cards) for (const i of card.write) expect(['水', '牛', '食']).toContain([...card.word.id][i]);
  });
  it('tests one kanji from memory in words that use it', () => {
    for (const c of ALL_KANJI) {
      const cards = drillFor(c);
      expect(cards.length, c).toBeGreaterThanOrEqual(2);
      for (const card of cards) expect(card.guide).toBe(false);
      for (const card of cards) {
        expect(card.word.id).toContain(c);
        expect(card.write.map((i) => [...card.word.id][i])).toEqual(card.write.map(() => c));
      }
    }
    expect(wordsWith('食').length).toBeGreaterThan(1);
  });
  it('keeps kanji results in saves, and nothing odd', () => {
    const s = defaultState();
    answerKanji(s, [['食', true], ['水', false]]);
    expect(Object.values(s.days)).toEqual([1]);
    expect(s.xp).toBe(0);
    const back = parseState(JSON.parse(JSON.stringify({ ...s, kanji: { ...s.kanji, a: true, 食べ: false, 茶: 'yes' } })));
    expect(back!.kanji).toEqual({ 食: true, 水: false });
    const old = JSON.parse(JSON.stringify(defaultState()));
    delete old.kanji;
    delete old.kanjiPractice;
    expect(parseState(old)!.kanji).toEqual({});
    expect(parseState(old)!.kanjiPractice).toEqual({});
    practiseKanji(s, '水');
    practiseKanji(s, '水');
    expect(parseState(JSON.parse(JSON.stringify({ ...s, kanjiPractice: { ...s.kanjiPractice, x: 1, 茶: 0, 肉: 1.5 } })))!.kanjiPractice).toEqual({ 水: 2 });
  });
});
