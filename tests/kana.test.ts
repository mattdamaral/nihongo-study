import { describe, expect, it } from 'vitest';
import { ALL_KANA, inScript, LOOKALIKES, romajiOf, ROWS, toKatakana } from '../src/data/kana';
import { drawKana, kanaKey, lettersIn, makeKana, wrongFor, type KanaMode } from '../src/core/kana';
import { toRomaji } from '../src/core/jp';
import { answerKana, defaultState, parseState } from '../src/core/state';

const SAME_SOUND = new Set(['ぢ', 'づ']);

describe('kana', () => {
  it('has every letter once, with romaji that tells them apart', () => {
    expect(ALL_KANA).toHaveLength(46 + 25 + 33);
    expect(new Set(ALL_KANA).size).toBe(ALL_KANA.length);
    const romaji = ALL_KANA.filter((h) => !SAME_SOUND.has(h)).map(romajiOf);
    expect(new Set(romaji).size).toBe(romaji.length);
    for (const h of ALL_KANA) expect(romajiOf(h), h).toMatch(/^[a-z]+$/);
    // Agrees with the romaji used everywhere else in the app.
    for (const h of ALL_KANA.filter((x) => !SAME_SOUND.has(x) && x !== 'を')) expect(romajiOf(h), h).toBe(toRomaji(h));
    expect(['しゃ', 'ちゅ', 'じょ', 'きゃ', 'ぴょ'].map(romajiOf)).toEqual(['sha', 'chu', 'jo', 'kya', 'pyo']);
  });
  it('makes katakana from hiragana', () => {
    expect(['あ', 'を', 'ん', 'きゃ', 'ぢ'].map(toKatakana)).toEqual(['ア', 'ヲ', 'ン', 'キャ', 'ヂ']);
    for (const h of ALL_KANA) expect(toKatakana(h), h).toMatch(/^[ァ-ヶ]+$/);
    for (const r of ROWS) expect(r.kana.length, r.id).toBe(r.group === 'combo' ? 3 : 5);
  });
  it('only lists real letters as lookalikes', () => {
    const all = new Set(ALL_KANA.flatMap((h) => [h, toKatakana(h)]));
    for (const set of LOOKALIKES) for (const k of set) expect(all.has(k), k).toBe(true);
  });
  it('offers three wrong letters that look or sound close, never the same sound', () => {
    for (const h of ALL_KANA) {
      for (const script of ['hiragana', 'katakana'] as const) {
        const wrong = wrongFor(h, script);
        expect(wrong, h).toHaveLength(3);
        expect(new Set(wrong).size).toBe(3);
        for (const w of wrong) {
          expect(romajiOf(w), `${h} ${w}`).not.toBe(romajiOf(h));
          expect([...w].length, `${h} ${w}`).toBe([...h].length);
        }
      }
    }
    // Lookalikes come first.
    expect(wrongFor('し', 'katakana').map(toKatakana)).toEqual(expect.arrayContaining(['ツ', 'ン', 'ソ']));
    expect(wrongFor('ぬ', 'hiragana')).toContain('め');
  });
  it('never offers two wrong letters that read the same (じ ぢ, ず づ)', () => {
    let r = 5;
    const rng = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (let t = 0; t < 30; t++)
      for (const h of ALL_KANA) for (const script of ['hiragana', 'katakana'] as const) expect(new Set(wrongFor(h, script, rng).map(romajiOf)).size, h).toBe(3);
  });
  it('asks each way with exactly one right answer', () => {
    const modes: KanaMode[] = ['read', 'write', 'listen', 'match'];
    for (const h of ALL_KANA) {
      for (const mode of modes) {
        const q = makeKana(h, 'katakana', mode);
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options).size).toBe(4);
        expect(q.letters[q.right]).toBe(h);
        const want = mode === 'read' ? romajiOf(h) : mode === 'match' ? inScript(h, 'hiragana') : toKatakana(h);
        expect(q.options[q.right]).toBe(want);
      }
    }
  });
  it('brings missed letters back more and keeps them in saves', () => {
    const s = defaultState();
    const letters = lettersIn(new Set(['basic']));
    expect(letters).toHaveLength(46);
    for (const h of letters) answerKana(s, kanaKey(h, 'hiragana'), h !== 'ぬ');
    let hits = 0;
    for (let i = 0; i < 300; i++) if (drawKana(s, letters, ['hiragana'], ['read'], 10).some((q) => q.h === 'ぬ')) hits++;
    expect(hits / 300).toBeGreaterThan((10 / 46) * 2);
    expect(drawKana(s, ['あ', 'い'], ['hiragana', 'katakana'], ['read', 'match'], 10)).toHaveLength(10);
    const back = parseState(JSON.parse(JSON.stringify({ ...s, kana: { ...s.kana, ア: false, x: true, い: 3 } })))!;
    expect(back.kana.ぬ).toBe(false);
    expect(back.kana.ア).toBe(false);
    expect('x' in back.kana).toBe(false);
  });
});
