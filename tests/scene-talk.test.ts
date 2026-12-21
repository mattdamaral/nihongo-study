// Checks every question the scenes can ask. The judge reads only the finished Japanese, the picture
// and the scene's own layout, not how scene-talk.ts put them together.
import { describe, expect, it } from 'vitest';
import { PEOPLE, SCENE_PATTERN_IDS, SCENE_PATTERNS } from '../src/data/scene-talk';
import { PLACES, SCENE_BY_ID, type Scene } from '../src/data/scenes';
import { WORD_BY_ID } from '../src/data/words';
import { define, hasKanji, kana, plain, sentenceRomaji, tokens } from '../src/core/jp';
import { drawFrom, exchanges, makeTalk, readyOf, wordIn, type Unknown } from '../src/core/talk';
import { defaultState, introduce, parseState, answerTalk, type State } from '../src/core/state';

const SCENES = PLACES.flatMap((p) => p.scenes);
const isPerson = (id: string) => /\b(staff|clerk|chef|lifeguard)$/.test(WORD_BY_ID.get(id)!.en);
const words = (s: Scene) => new Set(s.shelves.flatMap((x) => [x.title, ...x.words]));

/** Does `reply` answer `question`, asked in `scene` (with `picture` shown)? Throws on anything it doesn't know. */
function fits(scene: Scene, question: string, reply: string, picture?: string): boolean {
  const q = tokens(question).map(plain);
  const r = tokens(reply).map(plain);
  expect(q.pop(), question).toBe('か');
  if (picture) {
    expect(q).toEqual(['これ', 'は', '何', 'です']);
    return r.length === 2 && r[1] === 'です' && r[0] === plain(WORD_BY_ID.get(picture)!.jp);
  }
  const [x, wa, ...rest] = q;
  expect(wa, question).toBe('は');
  expect(words(scene).has(x!), `${x} is in ${scene.id}`).toBe(true);
  const said = r.join(' ');
  switch (rest.join(' ')) {
    case 'あります':
    case 'います': {
      expect(rest[0], question).toBe(isPerson(x!) ? 'います' : 'あります');
      const stem = rest[0]!.slice(0, -2);
      return said === `はい、 ${stem}ます` || said === `いいえ、 ${stem}ません`;
    }
    case 'どこ です': {
      if (said === 'あそこ です') return true;
      const near = /^(\S+) の 近く です$/.exec(said)?.[1];
      return !!near && scene.shelves.some((s) => plain(WORD_BY_ID.get(s.title)!.jp) === near && s.words.some((w) => plain(WORD_BY_ID.get(w)!.jp) === x));
    }
    case 'いくら です':
      return /^\S+円 です$/.test(said);
    case 'いります':
      return said === 'はい、 お願いします' || said === 'いいえ、 大丈夫です';
  }
  throw new Error(`can't judge ${question}`);
}

const all = SCENES.flatMap((scene) => (SCENE_PATTERNS.get(scene.id) ?? []).flatMap((p) => exchanges(p).map((x) => ({ scene, p, ...x }))));
const unknownIn = (s: State, scene: Scene): Unknown => {
  const mine = words(scene);
  return ({ jp }) => tokens(jp).filter((t) => {
    const id = wordIn(t);
    return id && mine.has(id) && !s.words[id];
  }).length;
};

describe('scene questions', () => {
  it('only has right replies that fit and wrong replies that don’t', () => {
    const mistakes: string[] = [];
    for (const { scene, q, picture, right, wrong } of all) {
      for (const r of right) if (!fits(scene, q.jp, r.jp, picture)) mistakes.push(`${scene.id} should fit: ${q.jp} ${picture ?? ''} → ${r.jp}`);
      for (const r of wrong) if (fits(scene, q.jp, r.jp, picture)) mistakes.push(`${scene.id} should not fit: ${q.jp} ${picture ?? ''} → ${r.jp}`);
    }
    expect(mistakes.slice(0, 20)).toEqual([]);
  });
  it('asks about people with います and only about words in the scene', () => {
    for (const id of new Set(SCENES.flatMap((s) => [...words(s)]))) expect(PEOPLE.has(id), id).toBe(isPerson(id));
    for (const { scene, picture } of all) if (picture) expect(scene.shelves.some((s) => s.words.includes(picture)), picture).toBe(true);
  });
  it('has enough different replies and questions everywhere', () => {
    expect(SCENE_PATTERN_IDS.size).toBe([...SCENE_PATTERNS.values()].flat().length);
    for (const scene of SCENES) expect(SCENE_PATTERNS.get(scene.id)!.length, scene.id).toBeGreaterThanOrEqual(3);
    for (const { p, q, right, wrong, picture } of all) {
      expect(right.length, q.jp).toBeGreaterThan(0);
      expect(wrong.length, q.jp).toBeGreaterThanOrEqual(3);
      const texts = [...right, ...wrong].map((r) => r.jp);
      expect(texts.filter((t, i) => texts.indexOf(t) !== i), `${p.id} ${q.jp} ${picture}`).toEqual([]);
    }
    for (const scene of SCENES) {
      const keys = all.filter((x) => x.scene === scene).map((x) => x.q.jp + (x.picture ?? ''));
      expect(new Set(keys).size, scene.id).toBe(keys.length);
    }
  });
  it('has meanings, readings and tidy English for everything', () => {
    const lines = all.flatMap((x) => [x.q, ...x.right, ...x.wrong]);
    for (const t of new Set(lines.flatMap((l) => tokens(l.jp)))) {
      expect(define(t), t).not.toBeNull();
      expect(hasKanji(kana(t)), t).toBe(false);
      expect(sentenceRomaji(t), t).toMatch(/^[a-z,]+$/);
    }
    for (const en of new Set(lines.map((l) => l.en))) expect(en).toMatch(/^[A-Z0-9][A-Za-z0-9’,()& -]*[.?]$/);
    for (const en of new Set(lines.map((l) => l.en))) expect(en).not.toMatch(/  |undefined/);
  });
  it('uses only learned scene words, mixed at random', () => {
    const scene = SCENE_BY_ID.get('gym-weights')!;
    const s = defaultState();
    const unknown = unknownIn(s, scene);
    expect(readyOf(SCENE_PATTERNS.get(scene.id)!, unknown)).toEqual([]);
    for (const id of ['バーベル', 'ダンベル', 'ケトルベル', 'プレート', 'パワーラック']) introduce(s, id);
    const ready = readyOf(SCENE_PATTERNS.get(scene.id)!, unknown);
    expect(ready.map((p) => p.id.split(':')[1])).toEqual(['what', 'there', 'where']);
    const seen = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const round = drawFrom(s, ready, 10, (p) => makeTalk(s, p, false, Math.random, unknown));
      expect(round.length).toBeGreaterThanOrEqual(8);
      for (const t of round) {
        expect([t.q, ...t.options].map(unknown)).toEqual([0, 0, 0, 0, 0]);
        expect(t.options.map((o) => fits(scene, t.q.jp, o.jp, t.picture))).toEqual(t.options.map((o) => o === t.right));
        seen.add(t.q.jp + (t.picture ?? ''));
      }
    }
    expect(seen.size).toBeGreaterThan(10);
  });
  it('is kept in saves', () => {
    const s = defaultState();
    answerTalk(s, 'beach:what', false);
    expect(parseState(JSON.parse(JSON.stringify(s)))!.talk).toEqual({ 'beach:what': false });
  });
});
