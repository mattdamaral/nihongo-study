// Every screen except the lesson/practice session.
import { DECKS, WORD_BY_ID, WORDS, wordsIn, type Deck, type DeckId, type Word } from '../data/words';
import { IS_DEV, OTHER_VERSION_URL } from '../core/build';
import { define, hasReading, plain, ruby, sentenceRomaji, spokenSentence, spokenToken, tokens, wordKana, wordRomaji } from '../core/jp';
import { canAsk, drawWords, questionCount, shuffle, type Mode } from '../core/quiz';
import { exportCode, importCode, SaveCodeError } from '../core/savecode';
import {
  accuracy,
  dayStreak,
  defaultState,
  GOALS,
  INTERVALS,
  isDue,
  isLearned,
  isStrong,
  isWeak,
  level,
  localDay,
  markKnown,
  SKILLS,
  type Skill,
} from '../core/state';
import { actions, bands, bar, closeSheet, go, icon, openSheet, percent, plural, refresh, replaceState, route, save, state, toast } from './app';
import { playSound } from './sound';
import { say, speakButton } from './speaker';
import { canSpeak } from './speech';
import { startLesson, startPractice } from './session';
import { talkCard } from './talk';

const LESSON_SIZE = 5;

const learned = (words: Word[]) => words.filter((w) => isLearned(state, w));
const due = (words = WORDS) => words.filter((w) => isDue(state, w));
const weak = (words = WORDS) => words.filter((w) => isWeak(state, w));
const savedWords = () => state.saved.map((id) => WORD_BY_ID.get(id)!);
const nextNew = (id: DeckId) => wordsIn(id).filter((w) => !isLearned(state, w)).slice(0, LESSON_SIZE);
const deckPct = (d: Deck) => percent(learned(wordsIn(d.id)).length, wordsIn(d.id).length);

export const title = (text: string, sub: string, extra = '') =>
  `<header class="page-head"><div><h1>${text}</h1><p>${sub}</p></div>${extra}</header>`;

/** The word with its reading: furigana over kanji, romaji below if turned on. */
export const wordBlock = (w: Word) =>
  `<span class="jp" lang="ja">${ruby(w.jp, state.furigana)}</span>${state.romaji ? `<small>${wordRomaji(w)}</small>` : ''}`;

// --- Home ---

export function home(): string {
  const dueCount = due().length;
  const acc = accuracy(Object.values(state.words));
  const today = state.days[localDay(Date.now())] ?? 0;
  const goalPct = Math.min(percent(today, state.goal), 100);
  const streak = dayStreak(state);
  const current =
    DECKS.find((d) => deckPct(d) > 0 && deckPct(d) < 100) ?? DECKS.find((d) => deckPct(d) < 100);
  const stat = (ic: string, value: string | number, label: string, to: string) =>
    `<button class="card stat" data-a="${to ? 'practiceSet' : 'go'}" data-v="${to || 'stats'}">${icon(ic)}<b>${value}</b><span>${label}</span></button>`;

  const deckWords = current ? wordsIn(current.id) : [];
  const continueCard = current
    ? `<section class="card continue">${bands()}${icon(current.id, 'big')}
        <span class="eyebrow">${deckPct(current) ? 'Continue learning' : 'Start learning'}</span>
        <h2>${current.name}</h2>
        <p>${learned(deckWords).length} / ${plural(deckWords.length, 'word')} learned</p>
        ${bar(deckPct(current), `${current.name} progress`)}
        <div class="row"><button class="btn gold" data-a="learnDeck" data-v="${current.id}">Learn ${plural(nextNew(current.id).length, 'new word')} ${icon('next')}</button>
        <button class="btn" data-a="go" data-v="deck/${current.id}">Pick words</button></div></section>`
    : `<section class="card continue">${bands()}<span class="eyebrow">All decks</span><h2>Every word learned</h2>
        <p>Reviews will keep bringing them back.</p><div class="row"><button class="btn gold" data-a="go" data-v="practice">Practice ${icon('next')}</button></div></section>`;

  return `${title('<span lang="ja">こんにちは！</span>', 'What do you feel like learning today?', `<div class="head-side"><span class="pill" role="img" aria-label="${plural(streak, 'day')} in a row">${icon('flame')} ${streak}<span class="unit">${streak === 1 ? 'day' : 'days'}</span></span><button class="icon-btn only-mobile" data-a="go" data-v="stats" aria-label="Statistics">${icon('stats')}</button><button class="icon-btn only-mobile" data-a="go" data-v="settings" aria-label="Settings">${icon('settings')}</button></div>`)}
    <div class="stats">
      ${stat('clock', dueCount, 'Reviews due', dueCount ? 'due' : '')}
      ${stat('learn', learned(WORDS).length, 'Words learned', '')}
      ${stat('practice', acc === null ? '–' : `${Math.round(acc * 100)}%`, 'Accuracy', '')}
      ${stat('star', `Lv. ${level(state)}`, `${state.xp} XP`, '')}
    </div>
    <div class="home-main">${continueCard}
      <section class="card goal"><span class="eyebrow">Daily goal</span>
        <div class="ring" style="--p:${goalPct}"><b>${goalPct}%</b></div>
        <p><b>${today} / ${state.goal}</b> answers</p></section></div>
    <section class="card"><div class="split"><h3>Your categories</h3><button class="link" data-a="go" data-v="learn">View all</button></div>
      <div class="cats">${DECKS.map(
        (d) => `<button class="cat" data-a="go" data-v="deck/${d.id}">${icon(d.id)}<b>${d.name}</b><span>${deckPct(d)}%</span></button>`,
      ).join('')}</div></section>`;
}

// --- Learn: every deck is open, in any order ---

/** The parts of Learn. */
export const learnTabs = (current: 'learn' | 'grammar' | 'kana' | 'kanji') =>
  `<nav class="tabs" aria-label="Learn">${[['learn', 'Vocabulary'], ['grammar', 'Grammar'], ['kana', 'Kana'], ['kanji', 'Kanji']].map(([id, name]) => `<a href="#/${id}" ${id === current ? 'aria-current="page"' : ''}>${icon(id!)}${name}</a>`).join('')}</nav>`;

export const learn = () =>
  `${learnTabs('learn')}${title('Vocabulary', 'Every category is open. Start anywhere, skip anything.')}
  <div class="decks">${DECKS.map((d) => {
    const words = wordsIn(d.id);
    return `<button class="card deck" data-a="go" data-v="deck/${d.id}">${icon(d.id, 'big')}<span class="deck-jp" lang="ja">${d.jp}</span>
      <h2>${d.name}</h2><p>${d.about}</p>${bar(deckPct(d), `${d.name} progress`)}<small>${learned(words).length} / ${plural(words.length, 'word')}</small></button>`;
  }).join('')}</div>`;

export function deckPage(id: string): string {
  const d = DECKS.find((x) => x.id === id);
  if (!d) return learn();
  const words = wordsIn(d.id);
  const fresh = nextNew(d.id).length;
  return `${title(d.name, `${learned(words).length} / ${plural(words.length, 'word')} learned. Tick words to study just those.`, `<button class="icon-btn" data-a="go" data-v="learn" aria-label="All decks">${icon('back')}</button>`)}
    <div class="row">${fresh ? `<button class="btn gold" data-a="learnDeck" data-v="${d.id}">Learn next ${fresh} ${icon('next')}</button>` : ''}
      ${learned(words).length ? `<button class="btn" data-a="practiceSet" data-v="${d.id}">Practice learned words</button>` : ''}</div>
    ${wordList(words)}${selectBar()}`;
}

// --- Word lists with ticks, shared by decks and the library ---

const selected = new Set<string>();
export const clearSelection = () => selected.clear();

const pips = (w: Word) => {
  const box = state.words[w.id]?.box ?? -1;
  const label = box < 0 ? 'Not started' : isStrong(state, w) ? 'Strong' : 'Learning';
  return `<span class="pips" title="${label}" role="img" aria-label="${label}">${[0, 2, 4].map((n) => `<i class="${box >= n ? 'on' : ''}"></i>`).join('')}</span>`;
};

export const saveButton = (w: Word) => {
  const on = state.saved.includes(w.id);
  return `<button class="icon-btn ${on ? 'on' : ''}" data-a="toggleSaved" data-v="${w.id}" aria-pressed="${on}" aria-label="Save ${w.en}">${icon('save')}</button>`;
};

const wordList = (words: Word[]) =>
  words.length
    ? `<ul class="words">${words
        .map(
          (w) => `<li class="${w.pos} ${selected.has(w.id) ? 'picked' : ''}"><label class="tick"><input type="checkbox" data-pick="${w.id}" ${selected.has(w.id) ? 'checked' : ''} aria-label="Select ${w.en}"></label>
        <button class="word" data-a="word" data-v="${w.id}">${wordBlock(w)}<span class="en">${w.en}</span></button>${pips(w)}${saveButton(w)}</li>`,
        )
        .join('')}</ul>`
    : '<p class="empty">No words here yet. Try another filter, or learn a few words first.</p>';

const selectBar = () =>
  `<div class="select-bar ${selected.size ? 'is-open' : ''}" ${selected.size ? '' : 'inert'}><b>${selected.size} selected</b>
    <button class="btn" data-a="studySelected" data-v="learn">Study cards</button>
    <button class="btn gold" data-a="studySelected" data-v="practice">Practice</button>
    <button class="icon-btn" data-a="clearPicks" aria-label="Clear selection">${icon('close')}</button></div>`;

document.addEventListener('change', (e) => {
  const el = e.target as HTMLInputElement;
  const id = el.dataset.pick;
  if (!id) return;
  if (el.checked) selected.add(id);
  else selected.delete(id);
  el.closest('li')!.classList.toggle('picked', el.checked);
  document.querySelector('.select-bar')!.outerHTML = selectBar();
});

Object.assign(actions, {
  learnDeck: (id: string) => startLesson(nextNew(id as DeckId)),
  clearPicks: () => {
    selected.clear();
    refresh();
  },
  studySelected: (how: string) => {
    const words = WORDS.filter((w) => selected.has(w.id));
    if (how === 'learn') startLesson(words);
    else startPractice(shuffle(words));
  },
  toggleSaved: (id: string, el: HTMLElement) => {
    const on = !state.saved.includes(id);
    state.saved = on ? [...state.saved, id] : state.saved.filter((x) => x !== id);
    save();
    el.classList.toggle('on', on);
    el.setAttribute('aria-pressed', String(on));
  },
  word: (id: string) => openSheet(wordSheet(WORD_BY_ID.get(id)!)),
  practiceWord: (id: string) => {
    closeSheet();
    const w = WORD_BY_ID.get(id)!;
    startPractice([w, w, w]);
  },
  known: (id: string) => {
    markKnown(state, id);
    save();
    closeSheet();
    toast(`Marked as known. It comes back in ${INTERVALS[state.words[id]!.box]} days.`);
    refresh();
  },
  forget: (id: string) => {
    delete state.words[id];
    save();
    closeSheet();
    refresh();
  },
} satisfies typeof actions);

export function dueText(w: Word): string {
  const s = state.words[w.id];
  if (!s) return 'Not started';
  if (isDue(state, w)) return 'Due for review now';
  const days = Math.ceil((s.due - Date.now()) / 86_400_000);
  return `Next review ${days <= 1 ? 'tomorrow' : `in ${days} days`}`;
}

function wordSheet(w: Word): string {
  const s = state.words[w.id];
  return `<div class="split"><span class="chip">${w.pos}</span><span class="row">${saveButton(w)}<button class="icon-btn" data-a="closeSheet" aria-label="Close">${icon('close')}</button></span></div>
    <div class="hero"><h2 lang="ja">${plain(w.jp)}</h2>${hasReading(w) ? `<p class="kana" lang="ja">${wordKana(w)}</p>` : ''}<p class="romaji">${wordRomaji(w)}</p><p>${w.en}</p></div>
    ${speakButton(spokenToken(w.jp), 'center')}
    ${example(w)}
    <p class="muted">${dueText(w)}</p>
    ${s ? `<div class="skills">${SKILLS.map((k) => skillRow(k, accuracy([s], [k]))).join('')}</div>` : ''}
    <div class="row"><button class="btn gold" data-a="practiceWord" data-v="${w.id}">Practice this word</button>
      ${isStrong(state, w) ? '' : `<button class="btn" data-a="known" data-v="${w.id}">I know this</button>`}
      ${s ? `<button class="btn" data-a="forget" data-v="${w.id}">Start over</button>` : ''}</div>`;
}

/** A sentence whose words and particles can each be tapped for their meaning. */
const tappable = (sentence: string) =>
  `<div class="say-line"><p class="jp" lang="ja">${tokens(sentence)
    .map((t) => `<button class="tok" data-a="define" data-v="${t}" aria-expanded="false">${ruby(t, state.furigana)}</button>`)
    .join('')}。</p>${speakButton(spokenSentence(sentence))}</div><p class="definition" aria-live="polite"></p>`;

/** English text with Japanese in it: marks the Japanese as such, with furigana if it's on. */
export const mixed = (text: string) =>
  text.replace(/(?:[ぁ-ヿ一-龯々〜]+(?:\[[^\]]*\])?)+/g, (jp) => `<span class="jp" lang="ja">${ruby(jp, state.furigana)}</span>`);

export const sentenceBox = ({ jp, en }: { jp: string; en: string }, label: string) =>
  `<div class="example" data-sentence><span>${label}</span>${tappable(jp)}${state.romaji ? `<small>${sentenceRomaji(jp)}</small>` : ''}<p>${en}</p></div>`;

export const example = (w: Word) => (w.sentence ? sentenceBox(w.sentence, 'Example sentence · tap a word') : '');

const SKILL_NAMES: Record<Skill, string> = { meaning: 'Meaning', reading: 'Reading', recall: 'Recall', listening: 'Listening' };
const skillRow = (k: Skill, acc: number | null) => {
  const pct = Math.round((acc ?? 0) * 100);
  return `<div class="skill"><span>${SKILL_NAMES[k]}</span>${bar(pct, `${SKILL_NAMES[k]} accuracy`)}<b>${acc === null ? '–' : `${pct}%`}</b></div>`;
};

// --- Practice: pick what, how and how many ---

const MODES: [Mode, string, string][] = [
  ['meaning', 'Japanese → English', 'Pick the meaning'],
  ['recall', 'English → Japanese', 'Pick the word'],
  ['reading', 'Reading', 'Pick how it’s read'],
  ['type', 'Type it', 'Romaji or kana'],
  ['sentence', 'Build sentences', 'Put the pieces in order'],
  ...(canSpeak
    ? ([
        ['listen', 'Listen to words', 'Hear it, pick the meaning'],
        ['dictation', 'Listen to sentences', 'Hear it, rebuild it'],
      ] satisfies [Mode, string, string][])
    : []),
];
/** No modes picked means mixed. */
const setup = { sources: new Set<string>(), modes: new Set<Mode>(), size: 10, includeNew: false };

/** Words for a practice source. Decks and saved words give only learned ones unless `includeNew` is on. */
function wordsFrom(source: string, includeNew = false): Word[] {
  if (source === 'due') return due();
  if (source === 'weak') return weak();
  if (source === 'learned') return learned(WORDS);
  const words = source === 'saved' ? savedWords() : wordsIn(source as DeckId);
  return includeNew ? words : learned(words);
}

function practicePool(): Word[] {
  const words = [...new Set([...setup.sources].flatMap((id) => wordsFrom(id, setup.includeNew)))];
  return setup.modes.size ? words.filter((w) => [...setup.modes].some((m) => canAsk(w, m))) : words;
}

export const toggle = (action: string, value: string | number, on: boolean, label: string, sub = '', disabled = false) =>
  `<button class="opt ${on ? 'on' : ''}" data-a="${action}" data-v="${value}" aria-pressed="${on}" ${disabled ? 'disabled' : ''}><b>${label}</b>${sub ? `<span>${sub}</span>` : ''}</button>`;

export function practice(): string {
  const lists: [string, string][] = [
    ['due', 'Due now'],
    ['weak', 'Weak spots'],
    ['saved', 'Saved'],
    ['learned', 'All learned'],
  ];
  for (const s of setup.sources) if (!wordsFrom(s, setup.includeNew).length) setup.sources.delete(s);
  if (!setup.sources.size) setup.sources.add(due().length ? 'due' : learned(WORDS).length || !setup.includeNew ? 'learned' : 'food');
  const n = Math.min(setup.size || Infinity, questionCount(state, practicePool()));
  const source = (id: string, name: string) => {
    const size = wordsFrom(id, setup.includeNew).length;
    return toggle('source', id, setup.sources.has(id), name, plural(size, 'word'), !size);
  };
  return `${title('Practice', 'Words you’ve learned. The ones you miss come up more often.')}
    ${talkCard()}
    <h2>Practice words</h2>
    <section class="card"><h3>What</h3><div class="opts">${lists.map(([id, name]) => source(id, name)).join('')}</div>
      <div class="opts">${DECKS.map((d) => source(d.id, d.name)).join('')}</div>
      <div class="opts">${toggle('includeNew', '', setup.includeNew, 'Include new words', setup.includeNew ? 'On: categories and saved words show everything' : 'Off: only words you’ve learned')}</div></section>
    <section class="card"><h3>How</h3><p class="muted">Mixed, or pick one or more types.</p>
      <div class="opts wide">${toggle('mode', '', !setup.modes.size, 'Mixed', 'All types, weakest skill first')}${MODES.map(([m, name, sub]) => toggle('mode', m, setup.modes.has(m), name, sub)).join('')}</div></section>
    <section class="card"><h3>How many</h3><div class="opts">${[10, 20, 0].map((x) => toggle('size', x, setup.size === x, x ? String(x) : 'All')).join('')}</div></section>
    ${
      n
        ? `<button class="btn gold wide" data-a="startPractice">Start ${plural(n, 'question')} ${icon('next')}</button>`
        : learned(WORDS).length
          ? '<button class="btn gold wide" disabled>No words to practice here</button>'
          : `<button class="btn gold wide" data-a="go" data-v="learn">Learn your first words ${icon('next')}</button>`
    }`;
}

Object.assign(actions, {
  source: (id: string) => {
    if (!setup.sources.delete(id)) setup.sources.add(id);
    refresh();
  },
  mode: (m: string) => {
    if (!m) setup.modes.clear();
    else if (!setup.modes.delete(m as Mode)) setup.modes.add(m as Mode);
    refresh();
  },
  size: (n: string) => {
    setup.size = Number(n);
    refresh();
  },
  includeNew: () => {
    setup.includeNew = !setup.includeNew;
    refresh();
  },
  startPractice: () => startPractice(drawWords(state, practicePool(), setup.size), [...setup.modes]),
  practiceSet: (id: string) => startPractice(drawWords(state, wordsFrom(id))),
} satisfies typeof actions);

// --- Reading: sentences with tap-to-define ---

let readingDeck: DeckId = 'food';

export function reading(): string {
  const words = wordsIn(readingDeck).filter((w) => w.sentence);
  return `${title('Reading', 'Tap any word to see what it means.', `<button class="btn" data-a="setting" data-v="furigana">Furigana ${state.furigana ? 'on' : 'off'}</button>`)}
    <div class="opts">${DECKS.map((d) => toggle('readingDeck', d.id, d.id === readingDeck, d.name)).join('')}</div>
    <div class="sentences">${words
      .map(
        (w) => `<article class="card sentence" data-sentence>${tappable(w.sentence!.jp)}
          <details><summary>Translation</summary>${state.romaji ? `<small>${sentenceRomaji(w.sentence!.jp)}</small>` : ''}<p>${w.sentence!.en}</p></details></article>`,
      )
      .join('')}</div>`;
}

Object.assign(actions, {
  readingDeck: (id: string) => {
    readingDeck = id as DeckId;
    refresh();
  },
  define: (token: string, el: HTMLElement) => {
    const sentence = el.closest('[data-sentence]')!;
    const open = el.getAttribute('aria-expanded') === 'false';
    sentence.querySelectorAll('.tok').forEach((t) => t.setAttribute('aria-expanded', String(t === el && open)));
    const box = sentence.querySelector('.definition')!;
    if (!open) {
      box.innerHTML = '';
      return;
    }
    if (canSpeak) void say(spokenToken(token), el);
    const d = define(token)!;
    const bare = token.replace('、', '');
    // No link during a session: the word sheet can start another one and lose this one.
    const link = d.word && !['session', 'quiz'].includes(route()[0]!);
    box.innerHTML =
      `<b lang="ja">${ruby(bare)}</b> ${state.romaji ? `<small>${sentenceRomaji(bare)}</small> ` : ''}${d.en}${link ? ` <button class="link" data-a="word" data-v="${d.word!.id}">Open word</button>` : ''}`;
  },
} satisfies typeof actions);

// --- Library ---

const FILTERS: [string, string, (w: Word) => boolean][] = [
  ['all', 'All', () => true],
  ['saved', 'Saved', (w) => state.saved.includes(w.id)],
  ['due', 'Due', (w) => isDue(state, w)],
  ['weak', 'Weak spots', (w) => isWeak(state, w)],
  ['learned', 'Learned', (w) => isLearned(state, w)],
  ['new', 'Not started', (w) => !isLearned(state, w)],
];
let filter = 'all';
let query = '';

function libraryWords(): Word[] {
  const q = query.trim().toLowerCase();
  const keep = FILTERS.find(([id]) => id === filter)![2];
  return WORDS.filter((w) => keep(w) && (!q || [w.id, wordKana(w), wordRomaji(w), w.en.toLowerCase()].some((t) => t.includes(q))));
}

export const library = () =>
  `${title('Library', `All ${WORDS.length} words. Tick some to study just those.`)}
  <input class="search" type="search" placeholder="Search English, kana, kanji or romaji" aria-label="Search words" autocomplete="off">
  <div class="opts">${FILTERS.map(([id, name]) => toggle('filter', id, filter === id, name)).join('')}</div>
  <div id="results">${wordList(libraryWords())}</div>${selectBar()}`;

/** Puts the search text back after a redraw (set as a property so it's never parsed as HTML). */
export function restoreSearch() {
  const el = document.querySelector<HTMLInputElement>('.search');
  if (el) el.value = query;
}

document.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  if (!el.matches('.search')) return;
  query = el.value;
  document.querySelector('#results')!.innerHTML = wordList(libraryWords());
});

actions.filter = (id) => {
  filter = id;
  refresh();
};

// --- Statistics ---

export function stats(): string {
  const all = Object.values(state.words);
  const now = Date.now();
  const week = [6, 5, 4, 3, 2, 1, 0].map((i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    return { name: d.toLocaleDateString('en', { weekday: 'short' }), n: state.days[localDay(now, -i)] ?? 0 };
  });
  return `${title('Statistics', `${plural(learned(WORDS).length, 'word')} learned, ${WORDS.filter((w) => isStrong(state, w)).length} strong.`)}
    <section class="card"><h3>Accuracy by skill</h3><div class="skills">${SKILLS.map((k) => skillRow(k, accuracy(all, [k]))).join('')}</div></section>
    <section class="card"><h3>Last 7 days</h3><div class="week">${week
      .map((d) => `<div><i class="${d.n >= state.goal ? 'full' : d.n ? 'some' : ''}">${d.n || ''}</i><span>${d.name}</span></div>`)
      .join('')}</div><p class="muted">Answers per day. Gold means you reached your goal.</p></section>
    <section class="card"><h3>Categories</h3><div class="skills">${DECKS.map(
      (d) => `<div class="skill"><span>${d.name}</span>${bar(deckPct(d), `${d.name} progress`)}<b>${deckPct(d)}%</b></div>`,
    ).join('')}</div></section>`;
}

// --- Settings ---

export const settings = () =>
  `${title('Settings', 'Progress is kept in this browser only.')}
  <section class="card"><h3>Daily goal</h3><div class="opts">${GOALS.map((g) => toggle('goal', g, state.goal === g, `${g} answers`)).join('')}</div></section>
  <section class="card"><h3>Reading and sound</h3><div class="opts">
    ${toggle('setting', 'furigana', state.furigana, 'Furigana', 'Kana above kanji')}${toggle('setting', 'romaji', state.romaji, 'Romaji', 'Latin letters')}${toggle('setting', 'sound', state.sound, 'Answer sounds', 'Right and wrong')}${canSpeak ? toggle('setting', 'autoplay', state.autoplay, 'Say it aloud', 'In lessons and practice') : ''}</div></section>
  <section class="card"><h3>Tutorial</h3><p class="muted">A quick look around, in 5 short steps.</p><button class="btn" data-a="tourStart">Show tutorial ${icon('next')}</button></section>
  <section class="card"><h3>Move to another device</h3>
    <p class="muted">Copy your save code here, then paste it in the app on the other device. Loading a code replaces the progress there.</p>
    <textarea id="code" rows="3" spellcheck="false" aria-label="Save code" placeholder="Paste a save code here"></textarea>
    <div class="row"><button class="btn gold" data-a="copyCode">Copy my code</button><button class="btn" data-a="loadCode">Load this code</button></div></section>
  ${IS_DEV ? `<section class="card"><h3>Voice test</h3><p class="muted">Hear your phone’s built-in Japanese voice.</p><button class="btn" data-a="go" data-v="voice">Open voice test ${icon('next')}</button></section>` : ''}
  <section class="card"><h3>App version: ${IS_DEV ? 'dev' : 'main'}</h3>
    <p class="muted">${
      IS_DEV
        ? 'You’re testing new features. Progress here is separate, so your main progress is safe.'
        : 'Dev has new features still being tested. It starts with a copy of your progress and never changes this one.'
    }</p>
    <a class="btn" href="${OTHER_VERSION_URL}">Switch to ${IS_DEV ? 'main' : 'dev'} ${icon('next')}</a></section>
  <section class="card"><h3>Start over</h3><p class="muted">Erases all progress in this browser.</p><button class="btn" data-a="reset">Erase progress</button></section>`;

Object.assign(actions, {
  goal: (g: string) => {
    state.goal = Number(g);
    save();
    refresh();
  },
  setting: (key: string) => {
    if (key !== 'furigana' && key !== 'romaji' && key !== 'sound' && key !== 'autoplay') return;
    state[key] = !state[key];
    if (key === 'sound') playSound('correct');
    save();
    refresh();
  },
  copyCode: async () => {
    const code = await exportCode(state);
    const box = document.querySelector<HTMLTextAreaElement>('#code');
    if (box) box.value = code;
    try {
      await navigator.clipboard.writeText(code);
      toast('Save code copied.');
    } catch {
      box?.select();
      toast('Copy the selected code.');
    }
  },
  loadCode: async () => {
    try {
      replaceState(await importCode(document.querySelector<HTMLTextAreaElement>('#code')!.value));
      save();
      toast('Progress loaded.');
      go('home');
    } catch (e) {
      if (!(e instanceof SaveCodeError)) throw e;
      toast(e.message);
    }
  },
  reset: (_: string, el: HTMLElement) => {
    if (!el.dataset.sure) {
      el.dataset.sure = '1';
      el.textContent = 'Tap again to erase everything';
      return;
    }
    replaceState(defaultState());
    save();
    toast('Progress erased.');
    go('home');
  },
} satisfies typeof actions);
