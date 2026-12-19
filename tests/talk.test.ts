// Checks every question the conversation generator can make. The judge below reads only the finished
// Japanese, not how it was put together, so a mistake in talk.ts can't hide itself.
import { describe, expect, it } from 'vitest';
import { PATTERN_IDS, PATTERNS, TALK_TOPICS } from '../src/data/talk';
import { WORDS } from '../src/data/words';
import { define, hasKanji, kana, plain, sentenceRomaji, tokens } from '../src/core/jp';
import { drawTalk, exchanges, makeTalk, newWords, readyPatterns } from '../src/core/talk';
import { answerTalk, defaultState, introduce, parseState } from '../src/core/state';

const set = (s: string) => new Set(s.split(' '));
const PEOPLE = set('友だち 先生 田中さん 家族');
const PLACES = set('レストラン 家 ホテル 公園 コンビニ 駅 空港 スーパー 店 京都 東京 お寺 旅館 学校 ブラジル アメリカ カナダ イギリス');
const DAYS = set('今日 明日 来週 昨日 先週');
const FOOD = set('ラーメン 寿司 カレー うどん そば 天ぷら 焼き鳥 刺身');
const DRINK = set('お茶 コーヒー ジュース 牛乳 ビール');
const JOBS = set('先生 駅員 会社員 医者');
const LIKE = set('おいしい 辛い きれい 静か 大きい 小さい 寒い');
const ADJECTIVE_PAIRS = ['高い 安い', '新しい 古い', '大きい 小さい', '近い 遠い'].map((p) => p.split(' '));
const ASKING = set('何 何時 どこ 誰 いつ いくつ いくら どう どうやって 何人 何名様');

const verb = (t: string) => {
  const m = /^(.+?)(ませんでした|たくないです|ました|ません|たいです|ます)$/.exec(t);
  if (!m) return null;
  const end = m[2]!;
  return { stem: m[1], time: /たい|たく/.test(end) ? 'want' : /した/.test(end) ? 'past' : 'now', no: /ません|ない/.test(end) };
};

/** Does `reply` answer `question`? Throws if it meets something it doesn't know. */
function fits(question: string, reply: string): boolean {
  const q = tokens(question).map(plain);
  expect(q.pop(), question).toBe('か');
  let r = tokens(reply).map(plain);
  const lead = r[0] === 'はい、' || r[0] === 'いいえ、' ? r.shift() : null;
  const about = PEOPLE.has(q[0]!) && (q[1] === 'は' || q[1] === 'の') ? q[0] : null;
  const i = q.findIndex((t) => ASKING.has(t));
  const qVerb = verb(q.at(-1)!);
  const rVerb = verb(r.at(-1)!);

  if (i < 0) {
    if (!lead) return false;
    if (qVerb) return !!rVerb && r.length === 1 && rVerb.stem === qVerb.stem && rVerb.time === qVerb.time && rVerb.no === (lead === 'いいえ、');
    if (rVerb) return false;
    const asked = q.at(-2)!;
    const no = r.at(-1) !== 'です';
    const said = no && r.length === 1 ? r[0]!.replace(/くないです$/, 'い') : r[0]!;
    if (lead === 'はい、') return !no && said === asked;
    if (no) return said === asked;
    const pair = ADJECTIVE_PAIRS.find((p) => p.includes(asked));
    return said !== asked && (!pair || pair.includes(said));
  }

  if (lead) return false;
  if (PEOPLE.has(r[0]!) && r[1] === 'は') {
    if (r[0] !== about) return false;
    r = r.slice(2);
  }
  const ask = q[i]!;
  const p = q[i + 1]!;
  if (qVerb) {
    if (!rVerb || rVerb.stem !== qVerb.stem || rVerb.time !== qVerb.time || rVerb.no) return false;
    const rest = r.slice(0, -1);
    if (ask === 'いつ') return rest.length === 1 && DAYS.has(rest[0]!);
    if (ask === 'いくつ') return rest.length === 1 && /つ$/.test(rest[0]!);
    const said = rest.at(-2);
    const particle = rest.at(-1);
    if (!said) return false;
    if (ask === 'どうやって') return particle === 'で' && !PLACES.has(said);
    if (particle !== p) return false;
    const clock = /時$/.test(said);
    if (ask === '何時') return clock;
    if (ask === 'どこ') return PLACES.has(said);
    if (ask === '誰') return PEOPLE.has(said);
    if (ask === '何') return !clock && !PLACES.has(said) && !PEOPLE.has(said);
    throw new Error(`can't judge ${question}`);
  }

  if (rVerb) return false;
  expect(r.at(-1), reply).toBe('です');
  const rest = r.slice(0, -1);
  const [said] = rest;
  const alone = rest.length === 1;
  switch (ask) {
    case 'いくら':
      return alone && /円$/.test(said!);
    case '何人':
    case '何名様':
      return alone && /^[二三四五]人$/.test(said!);
    case 'どう':
      return LIKE.has(rest.at(-1)!);
    case 'どこ':
      return said === 'あそこ' || rest.at(-1) === '近く';
    case '何時':
      return /時$/.test(said!) && (p === 'です' ? alone : rest[1] === p);
    case '誰':
      return p === 'の' ? rest.length === 2 && rest[1] === 'の' : alone && PEOPLE.has(said!);
    case '何': {
      if (q.includes('お仕事')) return alone && JOBS.has(said!);
      const good = q.includes('食べ物') ? FOOD : q.includes('飲み物') ? DRINK : new Set([...FOOD, ...DRINK]);
      return good.has(said!) && (alone || (q.includes('好き') && rest.slice(1).join('') === 'が好き'));
    }
  }
  throw new Error(`can't judge ${question}`);
}

const all = PATTERNS.flatMap((p) => exchanges(p).map((x) => ({ p, ...x })));
const allLines = all.flatMap((x) => [x.q, ...x.right, ...x.wrong]);

describe('conversation', () => {
  it('only has right replies that fit and wrong replies that don’t', () => {
    const mistakes: string[] = [];
    for (const { q, right, wrong } of all) {
      for (const r of right) if (!fits(q.jp, r.jp)) mistakes.push(`should fit: ${q.jp} → ${r.jp}`);
      for (const r of wrong) if (fits(q.jp, r.jp)) mistakes.push(`should not fit: ${q.jp} → ${r.jp} (${r.kind})`);
    }
    expect(mistakes.slice(0, 20)).toEqual([]);
  });
  it('has enough different replies for every question', () => {
    expect(PATTERN_IDS.size).toBe(PATTERNS.length);
    for (const { p, q, right, wrong } of all) {
      expect(right.length, q.jp).toBeGreaterThan(0);
      expect(wrong.length, q.jp).toBeGreaterThanOrEqual(3);
      const texts = [...right, ...wrong].map((r) => r.jp);
      expect(texts.filter((t, i) => texts.indexOf(t) !== i), `${p.id} ${q.jp}`).toEqual([]);
    }
    const questions = all.map((x) => x.q.jp);
    expect(new Set(questions).size).toBe(questions.length);
  });
  it('has meanings, readings and tidy English for everything', () => {
    for (const t of new Set(allLines.flatMap((l) => tokens(l.jp)))) {
      expect(define(t), t).not.toBeNull();
      expect(hasKanji(kana(t)), t).toBe(false);
      expect(sentenceRomaji(t), t).toMatch(/^[a-z,]+$/);
    }
    for (const en of new Set(allLines.map((l) => l.en))) expect(en).toMatch(/^[A-Z0-9][A-Za-z0-9’,() -]*[.?]$/);
    for (const en of new Set(allLines.map((l) => l.en))) expect(en).not.toMatch(/  |undefined|\bI (eats|goes)|\ba [aeiou]/);
    for (const why of new Set(all.flatMap((x) => x.wrong.map((w) => w.why)))) {
      expect(hasKanji(kana(why)), why).toBe(false);
      expect(why).toMatch(/\.$/);
    }
  });
  it('uses only learned words unless new ones are allowed', () => {
    const s = defaultState();
    // With nothing learned, only questions made of numbers and question words are left.
    for (const t of drawTalk(s, new Set(), false, 10)) expect([t.q, ...t.options].map((l) => newWords(s, l))).toEqual([0, 0, 0, 0, 0]);
    expect(readyPatterns(s, new Set(), false).length).toBeLessThan(PATTERNS.length / 5);
    for (const w of WORDS.filter((x, i) => x.deck === 'food' || x.deck === 'verbs' || i % 3 === 0)) introduce(s, w.id);
    for (let i = 0; i < 40; i++) {
      const round = drawTalk(s, new Set(), false, 10);
      expect(round).toHaveLength(10);
      for (const t of round) {
        expect([t.q, ...t.options].map((l) => newWords(s, l))).toEqual([0, 0, 0, 0, 0]);
        expect(t.options.map((o) => fits(t.q.jp, o.jp))).toEqual(t.options.map((o) => o === t.right));
      }
    }
  });
  it('counts a verb as learned in any form', () => {
    const s = defaultState();
    expect(newWords(s, { jp: '食[た]べませんでした', en: '' })).toBe(1);
    introduce(s, '食べる');
    expect(['食[た]べます', '食[た]べませんでした', '食[た]べました', '食[た]べたくないです', 'はい、'].map((jp) => newWords(s, { jp, en: '' }))).toEqual([0, 0, 0, 0, 0]);
  });
  it('keeps to the picked topics and never repeats a question in a round', () => {
    const s = defaultState();
    for (const [topic] of TALK_TOPICS) {
      expect(readyPatterns(s, new Set([topic]), true).length, topic).toBeGreaterThanOrEqual(8);
      const round = drawTalk(s, new Set([topic]), true, 10);
      expect(round.every((t) => t.pattern.topic === topic)).toBe(true);
      expect(new Set(round.map((t) => t.q.jp)).size).toBe(10);
    }
  });
  it('brings missed patterns back more, with other words', () => {
    const s = defaultState();
    for (const p of PATTERNS) answerTalk(s, p.id, p.id !== 'eat-what');
    let hits = 0;
    for (let i = 0; i < 200; i++) if (drawTalk(s, new Set(), true, 10).some((t) => t.pattern.id === 'eat-what')) hits++;
    expect(hits / 200).toBeGreaterThan((10 / PATTERNS.length) * 2);
    const p = PATTERNS.find((x) => x.id === 'eat-what')!;
    expect(new Set(Array.from({ length: 30 }, () => makeTalk(s, p, true)!.q.jp)).size).toBeGreaterThan(5);
  });
  it('is kept in saves, without junk', () => {
    const s = defaultState();
    answerTalk(s, 'eat-what', false);
    expect(parseState(JSON.parse(JSON.stringify(s)))!.talk).toEqual({ 'eat-what': false });
    expect(parseState({ version: 1, talk: { nope: true, 'eat-what': 3 } })!.talk).toEqual({});
  });
});
