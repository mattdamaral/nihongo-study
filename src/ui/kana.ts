// The Kana page in Learn: charts of hiragana and katakana, a quiz on the letters picked, and writing them by hand.
// Each letter's stroke page, practice pad and the writing session are shared with Kanji (see kanji.ts).
import { GROUPS, inScript, KANA_CHARS, romajiOf, ROWS, type KanaGroup, type Script } from '../data/kana';
import { drawKana, drawKanaWriting, kanaKey, lettersIn, makeKana, writableCount, type KanaMode, type KanaQuestion } from '../core/kana';
import { answerKana } from '../core/state';
import { actions, icon, plural, refresh, state } from './app';
import { startRun, type Card } from './run';
import { SLOW, speakButton } from './speaker';
import { canSpeak } from './speech';
import { learnTabs, title, toggle } from './views';
import { startWriting, strokePage } from './kanji';

const SCRIPTS: [Script, string, string][] = [
  ['hiragana', 'Hiragana', 'あ い う'],
  ['katakana', 'Katakana', 'ア イ ウ'],
];
const MODES: [KanaMode, string, string][] = [
  ['read', 'Read', 'See か, pick “ka”'],
  ['write', 'Find', 'See “ka”, pick か'],
  ['listen', 'Listen', 'Hear it, pick the letter'],
  ['match', 'Match', 'か ↔ カ'],
];

/** Not saved: starts on the basics every visit. No modes picked means all of them. */
const setup = { scripts: new Set<Script>(['hiragana']), groups: new Set<KanaGroup>(['basic']), modes: new Set<KanaMode>(), size: 10 };
/** Writing by hand: on the same letters as the quiz. Not saved either. */
const writing = { all: false, guide: true, size: 5 };
/** Letters to write with the choices made, and how many a round would have. */
const writePool = (all = writing.all) => writableCount(state, lettersIn(setup.groups), [...setup.scripts], !all);
/** Which chart is shown. */
let chart: Script = 'hiragana';

const modesOn = (): KanaMode[] => {
  const all = MODES.map(([m]) => m).filter((m) => m !== 'listen' || canSpeak);
  const picked = all.filter((m) => setup.modes.has(m));
  return picked.length ? picked : all;
};

export function kana(arg = ''): string {
  const k = decodeURIComponent(arg);
  if (KANA_CHARS.has(k)) return strokePage(k);
  const letters = lettersIn(setup.groups);
  const n = letters.length * setup.scripts.size;
  return `${learnTabs('kana')}${title('Kana', 'The two Japanese alphabets. Tap a letter to see how it’s written, quiz yourself, or write by hand.')}
    <section class="card"><h3>Which</h3>
      <div class="opts">${SCRIPTS.map(([id, name, sub]) => toggle('kanaScript', id, setup.scripts.has(id), name, sub)).join('')}</div>
      <div class="opts">${GROUPS.map(([id, name, sub]) => toggle('kanaGroup', id, setup.groups.has(id), name, sub)).join('')}</div></section>
    <section class="card"><h3>How</h3><p class="muted">All types, or pick one or more.</p>
      <div class="opts">${toggle('kanaMode', '', !setup.modes.size, 'Mixed')}${MODES.filter(([m]) => m !== 'listen' || canSpeak)
        .map(([m, name, sub]) => toggle('kanaMode', m, setup.modes.has(m), name, sub))
        .join('')}</div>
      <div class="opts">${[10, 20, 40].map((x) => toggle('kanaSize', x, setup.size === x, String(x))).join('')}</div></section>
    <button class="btn gold wide" data-a="startKana">Start ${plural(setup.size, 'question')} ${icon('next')}</button>
    <p class="muted">${plural(n, 'letter')} picked. The ones you miss come up more often.</p>
    <section class="card"><h3>Write by hand</h3><p class="muted">See the romaji, draw the letter stroke by stroke. Uses the letters picked above.</p>
      <div class="opts">${toggle('kanaWriteFrom', 'learned', !writing.all, 'Practised letters', plural(writePool(false), 'letter'))}${toggle('kanaWriteFrom', 'all', writing.all, 'All letters', plural(writePool(true), 'letter'))}</div>
      <div class="opts">${toggle('kanaWriteGuide', '1', writing.guide, 'Trace', 'Write over a faint letter')}${toggle('kanaWriteGuide', '0', !writing.guide, 'From memory', 'A hint after two misses')}</div>
      <div class="opts">${[5, 10, 20].map((x) => toggle('kanaWriteSize', x, writing.size === x, String(x))).join('')}</div>
      <button class="btn gold wide" data-a="startKanaWrite" ${writePool() ? '' : 'disabled'}>Write ${writePool() ? plural(Math.min(writing.size, writePool()), 'letter') : 'letters'} ${icon('next')}</button>
      ${writePool() ? '' : '<p class="muted">None of these letters are practised yet. Tap one in the chart below and write it on its practice pad, or pick All letters.</p>'}</section>
    <section class="kana-chart"><p class="muted">Tap a letter to see how it’s written and hear it.</p><div class="tabs" role="tablist">${SCRIPTS.map(
      ([id, name]) => `<button role="tab" data-a="kanaChart" data-v="${id}" aria-selected="${chart === id}">${name}</button>`,
    ).join('')}</div>
      ${GROUPS.map(([g, name]) => `<h3>${name}</h3><div class="kana-grid ${g}">${ROWS.filter((r) => r.group === g)
        .flatMap((r) => r.kana.map(cell))
        .join('')}</div>${g === 'combo' ? smallLetters() : ''}`).join('')}
      <p class="muted credit">Stroke order from <a href="https://kanjivg.tagaini.net" target="_blank" rel="noopener">KanjiVG</a> by Ulrich Apel, <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>.</p></section>`;
}

/** Combinations are a letter and a small ゃ ゅ ょ, which have their own stroke pages. */
const smallLetters = () =>
  `<p class="muted kana-small">Written with a small ${['ゃ', 'ゅ', 'ょ'].map((s) => `<a href="#/kana/${encodeURIComponent(inScript(s, chart))}" lang="ja">${inScript(s, chart)}</a>`).join(' ')}</p>`;

/** One letter of the chart, marked by how the last answer went. Single letters open their stroke page. */
function cell(h: string): string {
  if (!h) return '<span class="kana-cell empty"></span>';
  const k = inScript(h, chart);
  const last = state.kana[kanaKey(h, chart)];
  const mark = last === undefined ? '' : last ? ' right' : ' missed';
  const inner = `<b lang="ja">${k}</b><small>${romajiOf(h)}</small>`;
  if (KANA_CHARS.has(k)) return `<a class="kana-cell${mark}" href="#/kana/${encodeURIComponent(k)}" aria-label="${k}, ${romajiOf(h)}">${inner}</a>`;
  return canSpeak
    ? `<button class="kana-cell${mark}" data-a="speak" data-v="${k}" aria-label="${k}, ${romajiOf(h)}">${inner}</button>`
    : `<span class="kana-cell${mark}">${inner}</span>`;
}

const PROMPTS: Record<KanaMode, (q: KanaQuestion) => string> = {
  read: () => 'How do you read it?',
  write: (q) => `Which ${q.script} is “${romajiOf(q.h)}”?`,
  listen: (q) => `Which ${q.script} did you hear?`,
  match: (q) => `The same letter in ${q.script === 'hiragana' ? 'katakana' : 'hiragana'}?`,
};

function card(q: KanaQuestion): Card {
  const { h, script, mode, options, right, letters } = q;
  const shown = inScript(h, script);
  const big = (k: string) => `<span class="kana-big" lang="ja">${k}</span>`;
  const both = `${inScript(h, 'hiragana')} ${inScript(h, 'katakana')}`;
  return {
    head: (_, quiet) =>
      mode === 'listen' && !quiet
        ? `<h1 class="sr-only">Listen to the letter</h1><div class="listen">${speakButton(shown, 'huge')}${speakButton(shown, 'slow', SLOW, 'Slow')}</div>`
        : `<div class="kana-ask">${mode === 'write' || mode === 'listen' ? `<span class="kana-romaji">${romajiOf(h)}</span>` : big(shown)}</div>`,
    prompt: PROMPTS[mode](q),
    options: options.map((o) => (mode === 'read' ? o : `<span class="kana-opt">${o}</span>`)),
    right,
    ...(mode === 'listen' ? { ask: shown, listening: true } : {}),
    answer: shown,
    feedback: (picked) => {
      const wrong = picked !== null && picked !== right ? letters[picked]! : null;
      const say = (x: string) => `<span lang="ja">${inScript(x, 'hiragana')} ${inScript(x, 'katakana')}</span> is “${romajiOf(x)}”`;
      return `<div class="kana-answer">${big(inScript(h, 'hiragana'))}${big(inScript(h, 'katakana'))}<span class="kana-romaji">${romajiOf(h)}</span></div>
        ${wrong ? `<p class="why">You picked ${say(wrong)}.</p>` : ''}`;
    },
    missedLine: `<span class="jp" lang="ja">${both}</span><span>${romajiOf(h)}</span>`,
    record: (ok) => answerKana(state, kanaKey(h, script), ok),
    // Same letter, asked another way.
    retry: () => card(makeKana(h, script, modesOn().find((m) => m !== mode) ?? mode)),
  };
}

const flip = <T>(set: Set<T>, v: T) => {
  if (!set.delete(v)) set.add(v);
};

Object.assign(actions, {
  kanaScript: (v: string) => {
    flip(setup.scripts, v as Script);
    if (!setup.scripts.size) setup.scripts.add(v as Script);
    refresh();
  },
  kanaGroup: (v: string) => {
    flip(setup.groups, v as KanaGroup);
    if (!setup.groups.size) setup.groups.add(v as KanaGroup);
    refresh();
  },
  kanaMode: (v: string) => {
    if (!v) setup.modes.clear();
    else flip(setup.modes, v as KanaMode);
    refresh();
  },
  kanaWriteFrom: (v: string) => {
    writing.all = v === 'all';
    refresh();
  },
  kanaWriteGuide: (v: string) => {
    writing.guide = v === '1';
    refresh();
  },
  kanaWriteSize: (v: string) => {
    writing.size = Number(v);
    refresh();
  },
  startKanaWrite: () =>
    void startWriting(
      drawKanaWriting(state, lettersIn(setup.groups), [...setup.scripts], Math.min(writing.size, writePool()), writing.guide, Math.random, !writing.all),
      'Write kana',
      'kana',
    ),
  kanaSize: (v: string) => {
    setup.size = Number(v);
    refresh();
  },
  kanaChart: (v: string) => {
    chart = v as Script;
    refresh();
    document.querySelector<HTMLElement>(`[data-a=kanaChart][data-v=${v}]`)?.focus({ preventScroll: true });
  },
  startKana: () =>
    startRun(
      drawKana(state, lettersIn(setup.groups), [...setup.scripts], modesOn(), setup.size).map(card),
      { label: 'Kana', back: 'kana', exits: [['Back to Kana', 'kana']] },
    ),
} satisfies typeof actions);
