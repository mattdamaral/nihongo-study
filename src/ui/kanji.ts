// The Kanji page in Learn: stroke order for every kanji in the words, and writing words by hand on a pad.
// The Kana page uses the same stroke pages, practice pad and writing session for its letters.
// Stroke data comes from KanjiVG (see scripts/strokes.ts) and loads the first time it's needed.
import { ALL_KANJI, drawWriting, drillFor, hasKanji, isKanji, KANJI_BY_DECK, learnedKanji, wordsWith, type WriteCard } from '../core/kanji';
import { ruby, spokenToken, wordKana } from '../core/jp';
import { shuffle } from '../core/quiz';
import { kanaKey, type KanaWriteCard } from '../core/kana';
import { answerKana, answerKanji, isLearned, practiseKanji } from '../core/state';
import { inScript, KANA_CHARS, nameOf, romajiOf, toHiragana, toKatakana } from '../data/kana';
import { judgeStroke, pathPoints, type Pt } from '../core/strokes';
import { DECKS, WORDS, type DeckId } from '../data/words';
import { actions, go, icon, plural, refresh, route, save, state, waves } from './app';
import { DOUBLE_TAP_MS, top } from './session';
import { playSound } from './sound';
import { hush, speakButton } from './speaker';
import { learnTabs, title, toggle, wordBlock } from './views';

type Strokes = Record<string, [d: string, x: number, y: number][]>;
let strokes: Strokes | null = null;
let loading: Promise<Strokes> | null = null;
const loadStrokes = () => (loading ??= import('../data/strokes.json').then((m) => (strokes = m.default as unknown as Strokes)));

const pointCache = new Map<string, Pt[][]>();
const modelOf = (c: string) => {
  if (!pointCache.has(c)) pointCache.set(c, strokes![c]!.map(([d]) => pathPoints(d)));
  return pointCache.get(c)!;
};

const SVG = 'viewBox="0 0 109 109" xmlns="http://www.w3.org/2000/svg"';
const COLORS = ['#5fb3b3', '#e9cf9f', '#f0988c', '#7fd1a8', '#8fb8f0', '#d9a3e0'];
const f = (n: number) => n.toFixed(1);
const line = (pts: Pt[]) => (pts.length === 1 ? `M${f(pts[0]![0])} ${f(pts[0]![1])}l0.1 0` : pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join(''));

/** A small arrowhead at the end of a stroke, pointing the way it's drawn. */
function arrow(pts: Pt[], color: string): string {
  const [x, y] = pts.at(-1)!;
  const [px, py] = pts[Math.max(0, pts.length - 4)]!;
  const len = Math.hypot(x - px, y - py) || 1;
  const [dx, dy] = [(x - px) / len, (y - py) / len];
  const back = (s: number): string => `${f(x - dx * 5 + -dy * s)},${f(y - dy * 5 + dx * s)}`;
  return `<polygon points="${f(x + dx * 1.5)},${f(y + dy * 1.5)} ${back(2.8)} ${back(-2.8)}" fill="${color}"/>`;
}

/** The kanji with each stroke in its own colour, a dot where it starts, an arrow where it ends, and its number. */
function orderDiagram(c: string, cls = ''): string {
  const all = strokes![c]!;
  const pts = modelOf(c);
  const body = all
    .map(([d, x, y], i) => {
      const color = COLORS[i % COLORS.length]!;
      const [sx, sy] = pts[i]![0]!;
      return `<path d="${d}" stroke="${color}"/>${arrow(pts[i]!, color)}<circle cx="${f(sx)}" cy="${f(sy)}" r="2.3" fill="${color}"/><text x="${x}" y="${y}" fill="${color}">${i + 1}</text>`;
    })
    .join('');
  return `<svg class="kanji-svg order ${cls}" ${SVG} role="img" aria-label="${c}, ${plural(all.length, 'stroke')}">${body}</svg>`;
}

/** Stroke `k` drawn in teal over the ones before it, for the stroke-by-stroke strip. */
function stepDiagram(c: string, k: number): string {
  const pts = modelOf(c)[k]!;
  const [sx, sy] = pts[0]!;
  const body = strokes![c]!.map(([d], i) => (i < k ? `<path d="${d}" class="before"/>` : i > k ? `<path d="${d}" class="after"/>` : '')).join('');
  return `<figure class="kanji-step"><svg class="kanji-svg" ${SVG} aria-hidden="true">${body}<path d="${strokes![c]![k]![0]}" class="now"/>${arrow(pts, 'var(--teal)')}<circle cx="${f(sx)}" cy="${f(sy)}" r="3" class="start"/></svg><figcaption>${k + 1}</figcaption></figure>`;
}

/** The strokes drawing themselves one after another. */
const playDiagram = (c: string) =>
  `<svg class="kanji-svg play" ${SVG} aria-hidden="true">${strokes![c]!.map(([d], i) => `<path d="${d}" pathLength="1" style="--i:${i}"/>`).join('')}</svg>`;

// --- The page ---

/** Not saved: starts on practised kanji, every category and tracing every visit. No categories picked means all of them. */
const setup = { all: false, guide: true, size: 5, decks: new Set<DeckId>() };
/** The test: words from the picked categories with the kanji you've practised (only those are written), or every kanji. */
const cardsFor = (n: number, decks: ReadonlySet<DeckId> = setup.decks) =>
  drawWriting(state, WORDS.filter((w) => hasKanji(w) && (!decks.size || decks.has(w.deck))), n, setup.guide, Math.random, setup.all ? undefined : learnedKanji(state));

export function kanji(arg = ''): string {
  const c = decodeURIComponent(arg);
  if (isKanji(c) && ALL_KANJI.includes(c)) return strokePage(c);
  const known = learnedKanji(state);
  const inDeck = new Map(DECKS.map((d) => [d.id, cardsFor(Infinity, new Set([d.id])).length]));
  for (const d of setup.decks) if (!inDeck.get(d)) setup.decks.delete(d);
  const words = cardsFor(Infinity).length;
  const decks = DECKS.filter((d) => WORDS.some((w) => w.deck === d.id && hasKanji(w)));
  const cell = (k: string) => {
    const last = state.kanji[k];
    const mark = last === undefined ? (known.has(k) ? '' : ' new') : last ? ' right' : ' missed';
    return `<a class="kanji-cell${mark}" href="#/kanji/${encodeURIComponent(k)}" lang="ja">${k}</a>`;
  };
  return `${learnTabs('kanji')}${title('Kanji', 'See how each kanji is written, then write words by hand.')}
    <section class="card"><h3>Which kanji</h3>
      <div class="opts">${toggle('kanjiFrom', 'learned', !setup.all, 'Practised kanji', `${known.size} kanji`)}${toggle('kanjiFrom', 'all', setup.all, 'All kanji', `${ALL_KANJI.length} kanji`)}</div>
</section>
    <section class="card"><h3>Categories</h3><p class="muted">All of them, or pick one or more.</p>
      <div class="opts">${toggle('kanjiDeck', '', !setup.decks.size, 'All categories', plural(cardsFor(Infinity, new Set()).length, 'word'))}${decks
        .map((d) => toggle('kanjiDeck', d.id, setup.decks.has(d.id), d.name, plural(inDeck.get(d.id) ?? 0, 'word'), !inDeck.get(d.id)))
        .join('')}</div></section>
    <section class="card"><h3>How</h3>
      <div class="opts">${toggle('kanjiGuide', '1', setup.guide, 'Trace', 'Write over a faint kanji')}${toggle('kanjiGuide', '0', !setup.guide, 'From memory', 'A hint after two misses')}</div>
      <div class="opts">${[5, 10, 20].map((x) => toggle('kanjiSize', x, setup.size === x, String(x))).join('')}</div></section>
    <button class="btn gold wide" data-a="startKanji" ${words ? '' : 'disabled'}>Write ${words ? plural(Math.min(setup.size, words), 'word') : 'words'} ${icon('next')}</button>
    <p class="muted">${words ? 'Draw each stroke in order. Words whose kanji you miss come up more often.' : known.size ? 'None of your practised kanji are in these categories. Pick another, or All kanji.' : 'No kanji practised yet. Tap one below and write it on its practice pad, or pick All kanji.'}</p>
    <section class="kanji-list"><p class="muted">Tap a kanji to see its stroke order. Teal: last written right; red: missed; dim: not practised yet.</p>
      ${KANJI_BY_DECK.map(({ deck, kanji: list }) => `<h3>${deck.name}</h3><div class="kanji-grid">${list.map(cell).join('')}</div>`).join('')}
      <p class="muted credit">Stroke order from <a href="https://kanjivg.tagaini.net" target="_blank" rel="noopener">KanjiVG</a> by Ulrich Apel, <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>.</p></section>`;
}

/** Where a character's stroke page is. */
const pageOf = (c: string) => `#/${isKanji(c) ? 'kanji' : 'kana'}/${encodeURIComponent(c)}`;
const isSmall = (k: string) => nameOf(k).startsWith('small');

/** The stroke order page of a kanji or a kana letter. */
export function strokePage(c: string): string {
  const kanjiPage = isKanji(c);
  const back = `<a class="link back-link" href="#/${kanjiPage ? 'kanji' : 'kana'}">${icon('back')} ${kanjiPage ? 'Kanji' : 'Kana'}</a>`;
  if (!strokes) {
    void loadStrokes().then(() => ['kanji', 'kana'].includes(route()[0]!) && refresh());
    return `${back}<p class="muted">Loading the strokes…</p>`;
  }
  const n = strokes[c]!.length;
  const name = kanjiPage ? '' : ` <span class="kana-name">${nameOf(c)}</span>`;
  const test = kanjiPage || !isSmall(c);
  return `${back}
    <section class="card kanji-detail">
      <div class="kanji-hero" lang="ja">${orderDiagram(c)}</div>
      <p class="kanji-count"><b lang="ja">${c}</b>${name} · ${plural(n, 'stroke')} · start at the dot, finish at the arrow</p>
      <div class="row center">${kanjiPage ? '' : speakButton(c)}<button class="btn" data-a="kanjiPlay" data-v="${c}">${icon('next')} Play</button>${test ? `<button class="btn gold" data-a="kanjiDrill" data-v="${c}">Test me</button>` : ''}</div>
    </section>
    <section class="card kanji-practice">${kanjiPage ? '<h3>Practice</h3>' : kanaSteps(c)}
      <p class="muted">Write it as many times as you like. The gold dot shows where the next stroke starts. Nothing here is scored${test ? "; tap Test me when you’re ready" : ""}.</p>
      <div class="pad practice-pad">${practicePad(c)}</div>
      <p class="prompt write-status practice-status" role="status">${practiceStatus(c)}</p>
      <div class="row center"><button class="btn" data-a="practiceTemplate" aria-pressed="${practice.template}">${practice.template ? 'Hide' : 'Show'} template</button><button class="btn" data-a="practiceHint">Hint</button><button class="btn" data-a="practiceClear">Clear</button></div>
    </section>
    <section class="card"><h3>Stroke by stroke</h3><div class="kanji-steps">${Array.from({ length: n }, (_, k) => stepDiagram(c, k)).join('')}</div></section>
    ${kanjiPage ? wordsCard(c) : twinCard(c)}`;
}

const wordsCard = (c: string) =>
  `<section class="card"><h3>Words with ${c}</h3><ul class="kanji-words">${wordsWith(c)
    .map((w) => `<li><button data-a="word" data-v="${w.id}">${wordBlock(w)}<span>${w.en}</span>${isLearned(state, w) ? icon('check') : ''}</button></li>`)
    .join('')}</ul></section>`;

/** Previous and next letter in chart order, in the same script, going round at the ends. */
function kanaSteps(k: string): string {
  const same = [...KANA_CHARS].filter((x) => (toHiragana(x) === x) === (toHiragana(k) === k));
  const at = same.indexOf(k);
  const [prev, next] = [same.at(at - 1)!, same[(at + 1) % same.length]!];
  const step = (to: string, dir: 'back' | 'next', label: string) =>
    `<button class="btn kana-step-btn" data-a="kanaStep" data-v="${to}" aria-label="${label}: ${to}, ${nameOf(to)}">${dir === 'back' ? icon('back') : ''}<span lang="ja">${to}</span>${dir === 'next' ? icon('next') : ''}</button>`;
  return `<div class="kana-steps">${step(prev, 'back', 'Previous')}<h3>Practice</h3>${step(next, 'next', 'Next')}</div>`;
}

/** Where the practice card sat on screen before stepping to another letter, to keep it there. */
let keepPracticeAt: number | null = null;

/** The same letter in the other script. */
function twinCard(k: string): string {
  const h = toHiragana(k);
  const [twin, script] = h === k ? [toKatakana(k), 'katakana'] : [h, 'hiragana'];
  return `<section class="card"><h3>In ${script}</h3><a class="kanji-cell kana-twin" href="${pageOf(twin)}" lang="ja" aria-label="${twin}, stroke order">${twin}</a></section>`;
}

let playing: ReturnType<typeof setTimeout> | undefined;

Object.assign(actions, {
  kanjiFrom: (v: string) => {
    setup.all = v === 'all';
    refresh();
  },
  kanjiDeck: (v: string) => {
    if (!v) setup.decks.clear();
    else if (!setup.decks.delete(v as DeckId)) setup.decks.add(v as DeckId);
    refresh();
  },
  kanjiGuide: (v: string) => {
    setup.guide = v === '1';
    refresh();
  },
  kanjiSize: (v: string) => {
    setup.size = Number(v);
    refresh();
  },
  startKanji: () => void startWriting(cardsFor(setup.size), 'Write', 'kanji'),
  kanjiDrill: (c: string) =>
    void startWriting(
      isKanji(c) ? drillFor(c) : [{ h: toHiragana(c), script: toHiragana(c) === c ? 'hiragana' : 'katakana', guide: false }],
      `Write ${c}`,
      pageOf(c).slice(2),
    ),
  kanjiPlay: (c: string) => {
    const hero = document.querySelector<HTMLElement>('.kanji-hero');
    if (!hero || !strokes) return;
    clearTimeout(playing);
    hero.innerHTML = playDiagram(c);
    // Back to the numbered version once every stroke has drawn (see .play in style.css).
    playing = setTimeout(() => {
      if (document.contains(hero)) hero.innerHTML = orderDiagram(c);
    }, strokes[c]!.length * 600 + 1200);
  },
} satisfies typeof actions);

// --- Free practice on the stroke order page: as many times as you like, nothing scored ---

const practice = { c: '', ink: [] as Pt[][], misses: 0, hint: false, note: '', times: 0, busy: false, template: true };
/** Starts over when another kanji is opened; the template choice stays. */
const practiceFor = (c: string) => {
  if (practice.c !== c) Object.assign(practice, { c, ink: [], misses: 0, hint: false, note: '', times: 0, busy: false });
  return practice;
};

function practicePad(c: string): string {
  const p = practiceFor(c);
  const all = strokes![c]!;
  const next = p.ink.length;
  const [sx, sy] = next < all.length ? modelOf(c)[next]![0]! : [0, 0];
  return `<svg class="pad-svg" ${SVG} role="img" aria-label="Practice pad for ${c}">
    <path class="pad-grid" d="M54.5 0V109M0 54.5H109"/>
    ${p.template ? `<g class="pad-guide">${all.map(([d]) => `<path d="${d}"/>`).join('')}</g>` : ''}
    <g class="pad-hint">${p.hint ? hintStroke(c, next) : p.template && next < all.length ? `<circle cx="${f(sx)}" cy="${f(sy)}" r="3.2" class="start next"/>` : ''}</g>
    <g class="pad-ink">${p.ink.map((pts) => `<path d="${line(pts)}"/>`).join('')}</g></svg>`;
}

function practiceStatus(c: string): string {
  const p = practiceFor(c);
  if (p.note) return p.note;
  const n = strokes![c]!.length;
  const done = p.times ? `Written ${plural(p.times, 'time')} · ` : '';
  return `${done}Stroke ${Math.min(p.ink.length + 1, n)} of ${n}`;
}

/** Redraws just the pad and its line, so the page doesn't jump. */
function redrawPractice() {
  const pad = document.querySelector<HTMLElement>('.practice-pad');
  if (!pad || !strokes) return;
  pad.classList.remove('is-complete');
  pad.innerHTML = practicePad(practice.c);
  document.querySelector('.practice-status')!.textContent = practiceStatus(practice.c);
  attachPad(pad.querySelector('svg')!, () => !practice.busy, practiceStroke);
}

function practiceStroke(pts: Pt[], path: SVGPathElement) {
  const p = practice;
  const model = modelOf(p.c);
  const verdict = judgeStroke(pts, model, p.ink.length);
  if (!verdict.ok) {
    path.classList.add('miss');
    setTimeout(() => path.remove(), 450);
    p.misses++;
    p.note = verdict.backwards ? 'Right stroke, but start from the other end' : 'Not quite: try that stroke again';
    if (p.misses >= 2) p.hint = true;
    if (p.hint) document.querySelector('.practice-pad .pad-hint')!.innerHTML = hintStroke(p.c, p.ink.length);
    document.querySelector('.practice-status')!.textContent = p.note;
    return;
  }
  p.ink.push(pts);
  Object.assign(p, { misses: 0, hint: false, note: '' });
  if (p.ink.length < model.length) return redrawPractice();
  // The whole kanji: show it in teal, then a clean pad for another go.
  p.times++;
  if (isKanji(p.c)) {
    practiseKanji(state, p.c);
    save();
  }
  p.busy = true;
  document.querySelector('.practice-pad')!.classList.add('is-complete');
  document.querySelector('.practice-pad .pad-hint')!.innerHTML = '';
  document.querySelector('.practice-status')!.textContent = `Well done · written ${plural(p.times, 'time')}`;
  const c = p.c;
  setTimeout(() => {
    if (practice.c !== c) return;
    Object.assign(practice, { ink: [], busy: false });
    redrawPractice();
  }, 900);
}

/** After the Kanji page draws: the practice pad takes strokes. */
export function afterKanjiDraw() {
  if (document.querySelector('.practice-pad')) redrawPractice();
  if (keepPracticeAt === null) return;
  const at = keepPracticeAt;
  keepPracticeAt = null;
  // After the page has drawn and gone back to the top (see main.ts).
  requestAnimationFrame(() => {
    const card = document.querySelector('.kanji-practice');
    if (card) window.scrollBy(0, card.getBoundingClientRect().top - at);
  });
}

Object.assign(actions, {
  kanaStep: (k: string) => {
    keepPracticeAt = document.querySelector('.kanji-practice')?.getBoundingClientRect().top ?? null;
    go(`kana/${encodeURIComponent(k)}`, true);
  },
  practiceTemplate: () => {
    practice.template = !practice.template;
    const b = document.querySelector<HTMLElement>('[data-a=practiceTemplate]');
    if (b) {
      b.textContent = `${practice.template ? 'Hide' : 'Show'} template`;
      b.setAttribute('aria-pressed', String(practice.template));
    }
    redrawPractice();
  },
  practiceHint: () => {
    if (practice.busy) return;
    practice.hint = true;
    redrawPractice();
  },
  practiceClear: () => {
    if (practice.busy) return;
    Object.assign(practice, { ink: [], misses: 0, hint: false, note: '' });
    redrawPractice();
  },
} satisfies typeof actions);

// --- Writing words by hand, or kana letters ---

type AnyCard = WriteCard | KanaWriteCard;
const isKanaCard = (card: AnyCard): card is KanaWriteCard => 'h' in card;
/** What's written: the word, or the letter in its script. */
const textOf = (card: AnyCard) => (isKanaCard(card) ? inScript(card.h, card.script) : card.word.id);
/** Which characters are written by hand: a word's kanji, or every character of a letter. */
const slotsOf = (card: AnyCard) => (isKanaCard(card) ? [...textOf(card)].map((_, i) => i) : card.write);

interface Writing {
  label: string;
  back: string;
  queue: { card: AnyCard; again: boolean }[];
  pos: number;
  /** Which of the card's kanji is being written. */
  slot: number;
  /** Strokes accepted so far in it, as drawn. */
  ink: Pt[][];
  /** Misses on the current stroke. */
  misses: number;
  hint: boolean;
  /** Per kanji: a hint was shown. */
  helped: boolean[];
  note: string;
  /** Between the last stroke and the next kanji. */
  busy: boolean;
  done: boolean;
  right: boolean;
  answeredAt: number;
  score: number;
  asked: number;
  missed: AnyCard[];
  /** The round as it started, for doing it again. */
  cards: AnyCard[];
  /** Writing a finished card again: for practice, not scored. */
  redo: boolean;
}

let w: Writing | null = null;
export const hasWrite = () => w !== null;
export const endWrite = () => void (w = null);

const fresh = (card: AnyCard) => ({ slot: 0, ink: [], misses: 0, hint: false, helped: slotsOf(card).map(() => false), note: '', busy: false, done: false, right: false, redo: false });

export async function startWriting(cards: AnyCard[], label: string, back: string) {
  if (!cards.length) return;
  await loadStrokes();
  w = { label, back, cards, queue: cards.map((card) => ({ card, again: false })), pos: 0, answeredAt: 0, score: 0, asked: 0, missed: [], ...fresh(cards[0]!) };
  go('write');
}

const current = () => w!.queue[w!.pos]!.card;
const kanjiNow = () => [...textOf(current())][slotsOf(current())[w!.slot]!]!;

function status(): string {
  const r = w!;
  if (r.done) return r.right ? 'Correct' : 'Not quite';
  if (r.note) return r.note;
  const n = modelOf(kanjiNow()).length;
  const slots = slotsOf(current()).length;
  const which = slots > 1 ? `${isKanaCard(current()) ? 'Letter' : 'Kanji'} ${r.slot + 1} of ${slots} · ` : '';
  return `${which}Stroke ${Math.min(r.ink.length + 1, n)} of ${n}`;
}

/** The next stroke, drawing itself from its start so its direction shows. */
function hintStroke(c: string, k: number): string {
  const [sx, sy] = modelOf(c)[k]![0]!;
  return `<path d="${strokes![c]![k]![0]}" pathLength="1" class="hint-path"/><circle cx="${f(sx)}" cy="${f(sy)}" r="3.2" class="start"/>`;
}

export const writeView = () => `<div class="session">${waves('left')}${waves('right')}${w!.queue[w!.pos] ? writeCard() : writeSummary()}</div>`;

function writeCard(): string {
  const r = w!;
  const { card, again } = r.queue[r.pos]!;
  const chars = [...textOf(card)];
  const slots = slotsOf(card);
  const word = chars
    .map((ch, i) => {
      const k = slots.indexOf(i);
      if (k < 0) return `<span class="w-given">${ch}</span>`;
      const at = r.done || k < r.slot ? 'done' : k === r.slot ? 'now' : 'todo';
      return `<span class="w-slot ${at}">${at === 'done' ? ch : ''}</span>`;
    })
    .join('');
  const c = r.done ? '' : kanjiNow();
  const pad = r.done
    ? `<div class="pad-result">${slots.map((i) => `<a href="${pageOf(chars[i]!)}" aria-label="Stroke order of ${chars[i]}">${orderDiagram(chars[i]!)}</a>`).join('')}</div>`
    : `<svg class="pad-svg" ${SVG} role="img" aria-label="Writing pad: draw ${status().toLowerCase()}">
        <path class="pad-grid" d="M54.5 0V109M0 54.5H109"/>
        ${card.guide ? `<g class="pad-guide">${strokes![c]!.map(([d]) => `<path d="${d}"/>`).join('')}</g>` : ''}
        <g class="pad-hint">${r.hint ? hintStroke(c, r.ink.length) : ''}</g>
        <g class="pad-ink">${r.ink.map((pts) => `<path d="${line(pts)}"/>`).join('')}</g></svg>`;
  const kana = isKanaCard(card);
  const say = kana ? textOf(card) : spokenToken(card.word.jp);
  const ask = kana ? `Write “${romajiOf(card.h)}” in ${card.script}` : card.word.en;
  return `${top(again ? 'One more try' : r.label, r.pos, r.queue.length, r.back)}
    <main class="stage ask"><section class="card question write">
      <p class="write-en">${ask}</p>
      <div class="write-word" lang="ja" aria-label="${r.done ? textOf(card) : kana ? ask : wordKana(card.word)}">${word}</div>
      ${kana ? '' : `<p class="write-kana" lang="ja">${wordKana(card.word)}</p>`}
      <div class="pad${r.done ? ' is-done' : ''}">${pad}</div>
      <p class="prompt write-status ${r.done ? (r.right ? 'right' : 'wrong') : ''}" role="status">${status()}</p>
      <div class="q-actions">${
        r.done
          ? `<div class="continue-row">${speakButton(say)}<button class="redo-btn" data-a="writeRedo" aria-label="Redo: write it again, not scored" title="Redo">${icon('redo')}<span>Redo</span></button><button class="btn gold wide" data-a="writeNext" data-focus>Continue ${icon('next')}</button></div>`
          : `<div class="links">${speakButton(say)}<button class="link" data-a="writeHint" ${r.hint ? 'disabled' : ''}>Hint</button><button class="link" data-a="writeSkip">I don’t know</button></div>`
      }</div></section>
      ${r.done ? `<section class="card feedback ${r.right ? 'right' : 'wrong'}"><p class="answer">${answerLine(card)}</p>${r.redo ? '<p class="why">A practice try, so it wasn’t scored.</p>' : r.right ? '' : `<p class="why">A hint was needed, so it comes back for one more try. Tap ${kana ? 'the letter' : 'a kanji'} above to study its strokes.</p>`}</section>` : ''}</main>`;
}

/** The answer: the word with its reading and meaning, or the letter in both scripts with its romaji. */
const answerLine = (card: AnyCard) =>
  isKanaCard(card)
    ? `<span class="jp" lang="ja">${inScript(card.h, 'hiragana')} ${inScript(card.h, 'katakana')}</span><span>${romajiOf(card.h)}</span>`
    : `${wordBlock(card.word)}<span>${card.word.en}</span>`;

function writeSummary(): string {
  const { score, asked, missed, back } = w!;
  return `${top('Done', 1, 1, back)}<main class="stage"><section class="card question">
    <h1 lang="ja">${missed.length ? 'お疲れさま！' : 'よくできました！'}</h1>
    <p class="prompt">${missed.length ? 'Good work today.' : 'Well done!'}</p>
    <p>${score} of ${asked} written without a hint.</p>
    ${missed.length ? `<ul class="missed">${missed.map((c) => `<li>${isKanaCard(c) ? answerLine(c) : `<span class="jp" lang="ja">${ruby(c.word.jp, state.furigana)}</span><span>${c.word.en}</span>`}</li>`).join('')}</ul>` : ''}
    <div class="row center">${missed.length ? '<button class="btn" data-a="writeRetry">Write what you missed</button>' : ''}<button class="btn" data-a="writeAgain">${icon('redo')} Do it again</button>
    <button class="btn gold" data-a="go" data-v="${back}" data-focus>Back to ${back.startsWith('kana') ? 'Kana' : 'Kanji'}</button></div></section></main>`;
}

function grade(skipped: boolean) {
  const r = w!;
  const { card, again } = r.queue[r.pos]!;
  const right = !skipped && !r.helped.some(Boolean);
  hush();
  if (r.redo) {
    // Already scored the first time: just show how this try went.
    playSound(right ? 'correct' : 'wrong');
    Object.assign(r, { done: true, right, busy: false, answeredAt: Date.now() });
    return refresh();
  }
  if (isKanaCard(card)) answerKana(state, kanaKey(card.h, card.script), right);
  else {
    const chars = [...card.word.id];
    answerKanji(state, card.write.map((i, k): [string, boolean] => [chars[i]!, !skipped && !r.helped[k]]));
  }
  save();
  playSound(right ? 'correct' : 'wrong');
  if (!again) {
    r.asked++;
    if (right) r.score++;
    else r.missed.push(card);
  }
  // Traced the second time, to learn it.
  if (!right) r.queue.push({ card: { ...card, guide: true }, again: true });
  Object.assign(r, { done: true, right, busy: false, answeredAt: Date.now() });
  refresh();
}

function strokeDrawn(pts: Pt[], path: SVGPathElement) {
  const r = w!;
  const c = kanjiNow();
  const model = modelOf(c);
  const verdict = judgeStroke(pts, model, r.ink.length);
  const el = document.querySelector<HTMLElement>('.write-status')!;
  if (verdict.ok) {
    Object.assign(r, { misses: 0, hint: false, note: '' });
    r.ink.push(pts);
    document.querySelector('.pad-hint')!.innerHTML = '';
    if (r.ink.length < model.length) {
      el.textContent = status();
      return;
    }
    // The whole kanji: a moment to see it, then the next one or the result.
    r.busy = true;
    document.querySelector('.pad')!.classList.add('is-complete');
    setTimeout(() => {
      if (w !== r) return;
      if (r.slot + 1 < slotsOf(current()).length) {
        Object.assign(r, { slot: r.slot + 1, ink: [], misses: 0, hint: false, note: '', busy: false });
        refresh();
      } else grade(false);
    }, 600);
    return;
  }
  path.classList.add('miss');
  setTimeout(() => path.remove(), 450);
  r.misses++;
  r.note = verdict.backwards ? 'Right stroke, but start from the other end' : 'Not quite: try that stroke again';
  el.textContent = r.note;
  if (r.misses >= 2 && !r.hint) showHint();
}

function showHint() {
  const r = w!;
  r.hint = true;
  r.helped[r.slot] = true;
  document.querySelector('.pad-hint')!.innerHTML = hintStroke(kanjiNow(), r.ink.length);
  document.querySelector<HTMLButtonElement>('[data-a=writeHint]')?.setAttribute('disabled', '');
}

/** After each draw: let the pad take strokes. */
export function afterWriteDraw() {
  document.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true });
  const svg = document.querySelector<SVGSVGElement>('.pad-svg');
  if (svg) attachPad(svg, () => !!w && !w.busy && !w.done, strokeDrawn);
}

/** Lets a pad take one stroke at a time (one finger, or the mouse), handing each to `drawn` when lifted. */
function attachPad(svg: SVGSVGElement, canDraw: () => boolean, drawn: (pts: Pt[], path: SVGPathElement) => void) {
  let id: number | null = null;
  let pts: Pt[] = [];
  let path: SVGPathElement | null = null;
  const at = (e: PointerEvent): Pt => {
    const box = svg.getBoundingClientRect();
    return [((e.clientX - box.left) / box.width) * 109, ((e.clientY - box.top) / box.height) * 109];
  };
  svg.addEventListener('pointerdown', (e) => {
    if (id !== null || !canDraw() || e.button > 0) return;
    e.preventDefault();
    id = e.pointerId;
    svg.setPointerCapture(id);
    pts = [at(e)];
    path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', line(pts));
    svg.querySelector('.pad-ink')!.append(path);
  });
  svg.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    for (const ev of e.getCoalescedEvents?.() ?? [e]) pts.push(at(ev));
    path!.setAttribute('d', line(pts));
  });
  svg.addEventListener('pointerup', (e) => {
    if (e.pointerId !== id) return;
    id = null;
    if (canDraw()) drawn(pts, path!);
    else path!.remove();
  });
  svg.addEventListener('pointercancel', (e) => {
    if (e.pointerId !== id) return;
    id = null;
    path?.remove();
  });
}

Object.assign(actions, {
  writeHint: () => {
    if (w && !w.done && !w.busy && !w.hint) showHint();
  },
  writeSkip: () => {
    if (w && !w.done && !w.busy) grade(true);
  },
  writeNext: () => {
    // Continue appears where the pad's links were, so a double tap must not skip the result.
    if (!w || Date.now() - w.answeredAt < DOUBLE_TAP_MS) return;
    hush();
    const next = w.queue[w.pos + 1];
    Object.assign(w, { pos: w.pos + 1 }, next ? fresh(next.card) : {});
    refresh();
    window.scrollTo(0, 0);
  },
  writeRedo: () => {
    // Redo appears where the pad's links were, so a double tap must not start it.
    if (!w || !w.done || Date.now() - w.answeredAt < DOUBLE_TAP_MS) return;
    hush();
    Object.assign(w, fresh(current()), { redo: true });
    refresh();
  },
  writeAgain: () => {
    const { cards, label, back } = w!;
    void startWriting(cards, label, back);
  },
  writeRetry: () => {
    const { missed, label, back } = w!;
    void startWriting(shuffle(missed.map((card) => ({ ...card, guide: true }))), label, back);
  },
} satisfies typeof actions);
