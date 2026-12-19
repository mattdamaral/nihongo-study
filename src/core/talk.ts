// Picks conversation questions: which pattern, which words, and three wrong replies.
import { PATTERNS, type Exchange, type Line, type Pattern, type TalkTopic, type WrongReply } from '../data/talk';
import { define, tokens } from './jp';
import { shuffle } from './quiz';
import type { State } from './state';

export interface TalkQuestion {
  pattern: Pattern;
  q: Line;
  right: Line;
  options: (Line | WrongReply)[];
}

const WRONG = 3;

const cache = new Map<string, Exchange[]>();
export function exchanges(p: Pattern): Exchange[] {
  if (!cache.has(p.id)) cache.set(p.id, p.all());
  return cache.get(p.id)!;
}

// Needed to answer anything at all, so they don't have to be learned first.
const ALWAYS_OK = new Set(['はい', 'いいえ']);
const wordOf = new Map<string, string | null>();

/** How many of a line's words haven't been learned. Particles, numbers and question words aren't in any category, so they don't count. */
export function newWords(s: State, { jp }: Line): number {
  let n = 0;
  for (const t of tokens(jp)) {
    if (!wordOf.has(t)) wordOf.set(t, define(t)?.word?.id ?? null);
    const id = wordOf.get(t)!;
    if (id && !s.words[id] && !ALWAYS_OK.has(id)) n++;
  }
  return n;
}

/** The questions a pattern can ask. Without `includeNew`, every word in them and their replies is a learned one. */
function usable(s: State, p: Pattern, includeNew: boolean): Exchange[] {
  if (includeNew) return exchanges(p);
  const known = (l: Line) => !newWords(s, l);
  return exchanges(p)
    .filter((x) => known(x.q))
    .map((x) => ({ q: x.q, right: x.right.filter(known), wrong: x.wrong.filter(known) }))
    .filter((x) => x.right.length && x.wrong.length >= WRONG);
}

export const readyPatterns = (s: State, topics: ReadonlySet<TalkTopic>, includeNew: boolean) =>
  PATTERNS.filter((p) => (!topics.size || topics.has(p.topic)) && usable(s, p, includeNew).length);

/** Null when there aren't enough learned words for this pattern. */
export function makeTalk(s: State, p: Pattern, includeNew: boolean, rng = Math.random): TalkQuestion | null {
  /** The better of two random picks, so learned words still show up more when new ones are allowed. */
  const pick = <T>(list: T[], line: (x: T) => Line): T =>
    Array.from({ length: 2 }, () => list[Math.floor(rng() * list.length)]!).sort((a, b) => newWords(s, line(a)) - newWords(s, line(b)))[0]!;
  const list = usable(s, p, includeNew);
  if (!list.length) return null;
  const x = pick(list, (e) => e.q);
  const right = pick(x.right, (l) => l);
  // Different sorts of mistakes first.
  const wrong: WrongReply[] = [];
  const rest = x.wrong
    .map((w) => ({ w, key: newWords(s, w) + rng() * 2 }))
    .sort((a, b) => a.key - b.key)
    .map((y) => y.w);
  for (const fresh of [true, false]) {
    for (const w of rest) {
      if (wrong.length < WRONG && !wrong.includes(w) && !(fresh && wrong.some((y) => y.kind === w.kind))) wrong.push(w);
    }
  }
  return { pattern: p, q: x.q, right, options: shuffle([right, ...wrong], rng) };
}

/** `n` questions, with patterns missed last time coming up most and ones already right coming up least. */
export function drawTalk(s: State, topics: ReadonlySet<TalkTopic>, includeNew: boolean, n: number, rng = Math.random): TalkQuestion[] {
  const weight = (p: Pattern) => ({ false: 4, undefined: 2, true: 1 })[String(s.talk[p.id]) as 'true' | 'false' | 'undefined'];
  const ready = readyPatterns(s, topics, includeNew)
    .map((p) => ({ p, key: rng() ** (1 / weight(p)) }))
    .sort((a, b) => b.key - a.key)
    .map((x) => x.p);
  const out: TalkQuestion[] = [];
  const seen = new Set<string>();
  // With few patterns they come round again, but never with the same question.
  for (let i = 0; i < n * 4 && out.length < n && ready.length; i++) {
    const t = makeTalk(s, ready[i % ready.length]!, includeNew, rng)!;
    if (seen.has(t.q.jp)) continue;
    seen.add(t.q.jp);
    out.push(t);
  }
  return shuffle(out, rng);
}
