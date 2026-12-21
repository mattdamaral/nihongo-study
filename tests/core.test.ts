import { describe, expect, it } from 'vitest';
import { TOPICS } from '../src/data/grammar';
import { SCENE_PATTERNS } from '../src/data/scene-talk';
import { PATTERNS } from '../src/data/talk';
import { GLOSS, WORDS } from '../src/data/words';
import { define, hasKanji, kana, plain, sameSentence, sentenceRomaji, spokenSentence, spokenToken, tokens, toRomaji, wordRomaji } from '../src/core/jp';
import { assignModes, checkTyped, drawGrammar, drawWords, makeQuestion, questionCount, pickMode, readingLabel } from '../src/core/quiz';
import { exportCode, importCode } from '../src/core/savecode';
import { answer, answerGrammar, dayStreak, defaultState, introduce, isDue, isWeak, localDay, markKnown, parseState } from '../src/core/state';

const DAY = 24 * 60 * 60 * 1000;
const NOON = new Date(2026, 0, 10, 12).getTime();
const word = (id: string) => WORDS.find((w) => w.id === id)!;

describe('word data', () => {
  it('has unique words, meanings and readings', () => {
    expect(new Set(WORDS.map((w) => w.id)).size).toBe(WORDS.length);
    expect(new Set(WORDS.map((w) => w.en)).size).toBe(WORDS.length);
    expect(new Set(WORDS.map(wordRomaji)).size).toBe(WORDS.length);
  });
  it('has a reading for every kanji and clean romaji', () => {
    for (const w of WORDS) {
      for (const text of [w.jp, w.sentence?.jp ?? '']) expect(hasKanji(kana(text)), text).toBe(false);
      expect(wordRomaji(w)).toMatch(/^[a-z]+$/);
      if (w.sentence) expect(sentenceRomaji(w.sentence.jp)).toMatch(/^[a-z, ]+$/);
    }
  });
  it('can define every sentence token, with no unused glosses', () => {
    const used = new Set<string>();
    const grammar = TOPICS.flatMap((t) => [...t.examples, ...t.questions]);
    const talk = [...PATTERNS, ...[...SCENE_PATTERNS.values()].flat()].flatMap((p) => p.all().flatMap((x) => [x.q, ...x.right, ...x.wrong]));
    for (const t of new Set(talk.flatMap((l) => tokens(l.jp)))) used.add(plain(t).replace('、', ''));
    for (const s of [...WORDS.flatMap((w) => w.sentence ?? []), ...grammar]) {
      for (const t of tokens(s.jp)) {
        expect(define(t), t).not.toBeNull();
        used.add(plain(t));
      }
    }
    expect(Object.keys(GLOSS).filter((g) => !used.has(g))).toEqual([]);
    expect(WORDS.filter((w) => GLOSS[w.id]).map((w) => w.id)).toEqual([]);
  });
});

describe('grammar', () => {
  it('has readings everywhere and clean romaji', () => {
    for (const t of TOPICS) {
      const texts = [t.pattern, t.tip, ...t.explain, ...(t.table ?? []).map(([form]) => form), ...t.questions.flatMap((q) => [q.answer, ...q.wrong])];
      for (const text of texts) expect(hasKanji(kana(text)), text).toBe(false);
      for (const { jp } of [...t.examples, ...t.questions]) expect(sentenceRomaji(jp), jp).toMatch(/^[a-z, ]+$/);
    }
  });
  it('has one right option per question', () => {
    expect(new Set(TOPICS.map((t) => t.id)).size).toBe(TOPICS.length);
    for (const t of TOPICS) {
      expect(new Set(t.questions.map((q) => q.jp)).size).toBe(t.questions.length);
      for (const q of t.questions) {
        expect(tokens(q.jp)[q.gap]).toBe(q.answer);
        expect(new Set([q.answer, ...q.wrong]).size, q.jp).toBe(3);
      }
    }
  });
  it('reviews started lessons only, always with the missed questions', () => {
    const s = defaultState();
    expect(drawGrammar(s, 10)).toEqual([]);
    const [a, b] = TOPICS as [(typeof TOPICS)[0], (typeof TOPICS)[0]];
    answerGrammar(s, a.id, a.questions[0]!.jp, true, NOON);
    answerGrammar(s, b.id, b.questions[2]!.jp, false, NOON);
    expect([s.days[localDay(NOON)], s.xp]).toEqual([2, 10]);
    for (let i = 0; i < 50; i++) {
      const drawn = drawGrammar(s, 4);
      expect(drawn).toHaveLength(4);
      expect(drawn.map((x) => x.q)).toContain(b.questions[2]);
      expect(drawn.every((x) => x.topic === a || x.topic === b)).toBe(true);
    }
  });
});

describe('japanese helpers', () => {
  it('writes romaji', () => {
    expect(['がっこう', 'コーヒー', 'ぎゅうにゅう', 'おちゃ', 'じゅういちじ', 'ティッシュ'].map(toRomaji)).toEqual([
      'gakkou',
      'koohii',
      'gyuunyuu',
      'ocha',
      'juuichiji',
      'tisshu',
    ]);
    expect(sentenceRomaji('私[わたし] は 寿司[すし] を 食[た]べます')).toBe('watashi wa sushi o tabemasu');
  });
  it('gives the voice text it can only read one way', () => {
    expect(['は', 'を', '辛[から]い', '水[みず]', '食[た]べます', 'すみません、'].map(spokenToken)).toEqual(['わ', 'お', 'からい', 'みず', '食べます', 'すみません']);
    expect(spokenSentence('明日[あした] 京都[きょうと] に 行[い]きます')).toBe('あした京都に行きます。');
  });
  it('accepts phrases in another order but not broken ones', () => {
    const s = ['私', 'は', '寿司', 'を', '食べます'];
    expect(sameSentence(['寿司', 'を', '私', 'は', '食べます'], s)).toBe(true);
    expect(sameSentence(['寿司', 'は', '私', 'を', '食べます'], s)).toBe(false);
    expect(sameSentence(['食べます', '私', 'は', '寿司', 'を'], s)).toBe(false);
  });
});

describe('quiz', () => {
  it('always has four different options', () => {
    for (const w of WORDS) {
      for (const mode of ['meaning', 'reading', 'recall'] as const) {
        const q = makeQuestion(w, mode, defaultState());
        expect(q.choices).toContain(w);
        expect(new Set(q.choices.map((c) => readingLabel(q, c))).size).toBe(4);
      }
    }
  });
  it('uses learned words as wrong options when there are enough', () => {
    const s = defaultState();
    const known = ['水', '行く', 'はい', '駅'];
    for (const id of known) introduce(s, id, NOON);
    expect(makeQuestion(word('水'), 'meaning', s).choices.map((c) => c.id).sort()).toEqual([...known].sort());
  });
  it('draws missed words more often, and weak spots twice', () => {
    const s = defaultState();
    const words = WORDS.slice(0, 20);
    for (const w of words) answer(s, w.id, 'meaning', true, NOON);
    const missed = words[7]!;
    answer(s, missed.id, 'meaning', false, NOON);
    expect(questionCount(s, words)).toBe(21);
    let hits = 0;
    let other = 0;
    for (let i = 0; i < 400; i++) {
      const drawn = drawWords(s, words, 5);
      expect(drawn).toHaveLength(5);
      if (drawn.includes(missed)) hits++;
      if (drawn.includes(words[3]!)) other++;
    }
    expect(hits).toBeGreaterThan(other * 2);
    for (let i = 0; i < 200; i++) {
      const all = drawWords(s, words);
      expect(new Set(all).size).toBe(20);
      expect(all.filter((w) => w === missed)).toHaveLength(2);
      expect(all.some((w, k) => w === all[k + 1])).toBe(false);
    }
  });
  it('builds sentence tiles out of order, and falls back without a sentence', () => {
    expect(makeQuestion(word('水'), 'sentence', defaultState()).tiles).toHaveLength(3);
    expect(makeQuestion(word('こんにちは'), 'sentence', defaultState()).mode).toBe('recall');
  });
  it('checks typed answers in romaji, kana and kanji', () => {
    for (const t of ['koohii', 'kohi', 'kōhī', 'コーヒー', 'こーひー']) expect(checkTyped(word('コーヒー'), t), t).toBe(true);
    for (const t of ['食べる', 'たべる', 'Taberu ']) expect(checkTyped(word('食べる'), t), t).toBe(true);
    for (const t of ['konnichiwa', 'こんにちは', 'konnichiha']) expect(checkTyped(word('こんにちは'), t), t).toBe(true);
    for (const t of ['kore o kudasai', 'kore wo kudasai']) expect(checkTyped(word('これをください'), t), t).toBe(true);
    for (const t of ['atm', 'エーティーエム', 'eetiiemu']) expect(checkTyped(word('ATM'), t), t).toBe(true);
    expect(checkTyped(word('いいえ'), 'ie')).toBe(false);
    expect(checkTyped(word('水'), '')).toBe(false);
    expect(checkTyped(word('水'), 'misu')).toBe(false);
  });
  it('asks listening questions only when listening is possible', () => {
    const s = defaultState();
    for (const k of ['meaning', 'reading', 'recall'] as const) answer(s, '水', k, true, NOON);
    const modes = (can: boolean) => new Set(Array.from({ length: 200 }, () => pickMode(word('水'), s.words['水'], can)));
    expect(modes(true)).toContain('listen');
    expect(modes(true).size).toBeGreaterThan(1);
    expect(modes(false)).not.toContain('listen');
    expect(makeQuestion(word('水'), 'dictation', s).tiles).toHaveLength(3);
    expect(makeQuestion(word('こんにちは'), 'dictation', s).mode).toBe('listen');
  });
  it('spreads the picked question types evenly', () => {
    const words = WORDS.filter((w) => w.deck === 'food').slice(0, 10);
    const modes = assignModes(words, ['listen', 'dictation']);
    expect(modes.filter((m) => m === 'listen')).toHaveLength(5);
    expect(new Set(assignModes([word('水'), word('水')], ['listen', 'dictation'])).size).toBe(2);
    expect(assignModes([word('こんにちは'), word('はい')], ['listen', 'dictation'])).toEqual(['listen', 'listen']);
  });
  it('asks untried skills first', () => {
    const s = defaultState();
    expect(pickMode(word('水'), undefined)).toBe('meaning');
    answer(s, '水', 'meaning', true, NOON);
    expect(pickMode(word('水'), s.words['水'])).toBe('reading');
  });
});

describe('spaced repetition', () => {
  it('spaces out right answers and brings misses back', () => {
    const s = defaultState();
    introduce(s, '水', NOON);
    expect(isDue(s, word('水'), NOON)).toBe(true);
    answer(s, '水', 'meaning', true, NOON);
    expect(isDue(s, word('水'), NOON)).toBe(false);
    expect(isDue(s, word('水'), NOON + DAY)).toBe(true);
    answer(s, '水', 'meaning', true, NOON); // extra practice changes nothing
    expect(s.words['水']!.box).toBe(1);
    answer(s, '水', 'meaning', false, NOON);
    expect(isDue(s, word('水'), NOON)).toBe(true);
    expect(isWeak(s, word('水'))).toBe(true);
  });
  it('lets known words skip ahead', () => {
    const s = defaultState();
    markKnown(s, '水', NOON);
    expect(isDue(s, word('水'), NOON + 7 * DAY)).toBe(false);
    expect(isDue(s, word('水'), NOON + 15 * DAY)).toBe(true);
  });
  it('counts the day streak', () => {
    const s = defaultState();
    s.days = { [localDay(NOON, -1)]: 3, [localDay(NOON, -2)]: 1, [localDay(NOON, -4)]: 1 };
    expect(dayStreak(s, NOON)).toBe(2);
    s.days[localDay(NOON)] = 1;
    expect(dayStreak(s, NOON)).toBe(3);
  });
});

describe('saves', () => {
  it('round-trips through a save code', async () => {
    const s = defaultState();
    answer(s, '食べる', 'recall', true, NOON);
    s.saved = ['水'];
    answerGrammar(s, 'wo', TOPICS.find((t) => t.id === 'wo')!.questions[0]!.jp, false, NOON);
    expect(await importCode(await exportCode(s))).toEqual(s);
    await expect(importCode('NS1.abc.000000')).rejects.toThrow();
  });
  it('drops junk', () => {
    expect(parseState({ version: 9 })).toBeNull();
    const s = parseState({ version: 1, words: { '<b>': {}, 水: { box: 99, skills: 3 } }, saved: ['nope', '水'], goal: 'x', grammar: { nope: {}, wo: { nope: true } } })!;
    expect(s.grammar).toEqual({});
    expect(Object.keys(s.words)).toEqual(['水']);
    expect(s.words['水']!.box).toBe(6);
    expect(s.saved).toEqual(['水']);
    expect(s.goal).toBe(20);
    expect([s.sound, s.autoplay, s.tourSeen]).toEqual([true, true, false]); // saves from before these settings existed
  });
});
