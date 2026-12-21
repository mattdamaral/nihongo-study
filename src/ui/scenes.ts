// The Scenes tab: a list of places, and drawings of each one to explore. A place can have several scenes.
// The address says what's open: scenes/<scene>/<shelf>/<product number>, or /name for the shelf's own word.
import type { Box } from '../art/iso';
import { goodPicture } from '../art/kit';
import { ART } from '../art/scenes';
import { SCENE_PATTERNS } from '../data/scene-talk';
import { placeOf, PLACES, SCENE_BY_ID, type Scene, type Shelf } from '../data/scenes';
import { WORD_BY_ID, type Word } from '../data/words';
import { hasReading, plain, ruby, spokenToken, tokens, wordKana, wordRomaji } from '../core/jp';
import { drawWords } from '../core/quiz';
import { isLearned } from '../core/state';
import { drawFrom, makeTalk, readyOf, wordIn, type Unknown } from '../core/talk';
import { actions, bar, go, icon, percent, plural, refresh, route, state } from './app';
import { startRun } from './run';
import { startLesson, startPractice } from './session';
import { talkQuestion } from './talk';
import { sayAll, speakButton } from './speaker';
import { canSpeak } from './speech';
import { dueText, example, saveButton, title } from './views';

const LESSON_SIZE = 5;
const QUESTIONS = 10;
/** Space left around a shelf when zoomed in. */
const MARGIN = 1.12;

/** Everything to learn on some shelves: their names and what's on them. */
const wordsOf = (shelves: Shelf[]): Word[] => [...new Set(shelves.flatMap((s) => [s.title, ...s.words]))].map((id) => WORD_BY_ID.get(id)!);
const titleOf = (s: Shelf) => WORD_BY_ID.get(s.title)!;
const learnedIn = (words: Word[]) => words.filter((w) => isLearned(state, w)).length;

/** Not saved: the names start hidden, so there's something to find. */
let showNames = false;

// --- Pages ---

export function scenes(id = ''): string {
  const scene = SCENE_BY_ID.get(id);
  return scene ? scenePage(scene) : placeList();
}

const placeList = () =>
  `${title('Scenes', 'Explore a place and tap what you see to learn its word.')}
  <div class="decks">${PLACES.map((p) => {
    const words = wordsOf(p.scenes.flatMap((s) => s.shelves));
    const top = `${icon(PLACE_ICON[p.id] ?? p.id, 'big')}<span class="deck-jp jp" lang="ja">${ruby(p.jp, state.furigana)}</span><h2>${p.name}</h2><p>${p.about}</p>`;
    return words.length
      ? `<button class="card deck" data-a="go" data-v="scenes/${p.scenes[0]!.id}">${top}${bar(percent(learnedIn(words), words.length), `${p.name} progress`)}<small>${p.scenes.length > 1 ? `${p.scenes.length} rooms · ` : ''}${learnedIn(words)} / ${plural(words.length, 'word')}</small></button>`
      : `<div class="card deck soon">${top}<span class="chip">Soon</span></div>`;
  }).join('')}</div>`;

const PLACE_ICON: Record<string, string> = { konbini: 'scenes', sushi: 'food', station: 'travel' };

/** The scene `by` steps along in the same place. After the last one comes the first. */
function beside(s: Scene, by: number): Scene {
  const { scenes } = placeOf(s);
  return scenes[(scenes.indexOf(s) + by + scenes.length) % scenes.length]!;
}

function scenePage(s: Scene): string {
  const { svg } = ART[s.id]!();
  const place = placeOf(s);
  const turn = (by: number, name: string, ic: string) =>
    `<button class="icon-btn scene-turn" data-a="sceneTurn" data-v="${by}" aria-label="${name} room: ${beside(s, by).name}">${icon(ic)}</button>`;
  return `${title(place.name, `<span lang="ja">${plain(place.jp)}</span>`, `<button class="icon-btn" data-a="sceneUp" aria-label="Back">${icon('back')}</button>`)}
    <div class="scene-wrap"><div class="scene" id="scene" data-scene="${s.id}" data-a="scene" data-v=""><svg class="scene-art" aria-label="${s.name}">${svg}</svg>
      <div class="scene-names" aria-hidden="true">${s.shelves.map((x) => `<span data-name="${x.id}"><b lang="ja">${x.title}</b>${x.name}</span>`).join('')}</div>
      <div class="scene-title"></div>${place.scenes.length > 1 ? turn(-1, 'Previous', 'back') + dots(s) + turn(1, 'Next', 'next') : ''}</div>
      <section class="good-panel" aria-label="Word" tabindex="-1" inert></section></div>
    <div id="scene-more"></div>`;
}

/** One dot per room, to see where you are and jump to another. */
const dots = (s: Scene) =>
  `<div class="scene-dots">${placeOf(s)
    .scenes.map((r) => `<button data-a="sceneJump" data-v="${r.id}" aria-label="${r.name}"${r === s ? ' aria-current="true"' : ''}><i></i></button>`)
    .join('')}</div>`;

// --- What's open ---

interface Open {
  scene: Scene;
  shelf: Shelf | undefined;
  /** The word in the panel: a product's, or the shelf's own. */
  word: Word | undefined;
  /** The product's position on the shelf; -1 for the shelf's own word. */
  index: number;
}

const NAME = 'name';

function opened(): Open | null {
  const [page, id = '', shelfId, n] = route();
  const scene = SCENE_BY_ID.get(id);
  if (page !== 'scenes' || !scene) return null;
  const shelf = scene.shelves.find((s) => s.id === shelfId);
  const index = n === NAME ? -1 : Number(n) - 1;
  return { scene, shelf, word: WORD_BY_ID.get((n === NAME ? shelf?.title : shelf?.words[index]) ?? ''), index };
}

const pathTo = (o: Open, shelf = '', n: number | typeof NAME = 0) => ['scenes', o.scene.id, ...(shelf ? [shelf] : []), ...(n ? [n] : [])].join('/');

// --- Going up a level ---

/** The Scenes addresses in the browser history, up to the current one. */
let trail: string[] = [];
let replaced = false;

function track() {
  const path = route().join('/');
  if (trail.at(-1) === path) return;
  if (trail.at(-2) === path) trail.pop();
  else if (replaced) trail.splice(-1, 1, path);
  else trail.push(path);
  replaced = false;
}

function swap(path: string) {
  replaced = true;
  go(path, true);
}

/** Product → shelf → scene → list. Uses the history when it can, so the phone's back button stays in step. */
function up() {
  const o = opened();
  if (!o) return;
  const parent = o.word ? pathTo(o, o.shelf!.id) : o.shelf ? pathTo(o) : 'scenes';
  if (trail.at(-2) === parent) history.back();
  else swap(parent);
}

/** Call when another tab is drawn. */
export const leaveScenes = () => void (trail = []);

// --- Drawing what's open ---

/** What the panel showed last, as an address. */
let lastCard = '';
/** The arrow that was just used to change rooms: it keeps the focus. */
let turned = '';
/** The room a dot was used to go to: its dot keeps the focus. */
let jumped = '';

/** Call after a Scenes page is drawn. */
export function startScene() {
  lastCard = '';
  track();
  show(false);
  if (turned) document.querySelector<HTMLElement>(`.scene-turn[data-v="${turned}"]`)?.focus({ preventScroll: true });
  if (jumped) document.querySelector<HTMLElement>(`.scene-dots [data-v="${jumped}"]`)?.focus({ preventScroll: true });
  turned = '';
  jumped = '';
}

/** Moves the open scene to the current address. False if it isn't on screen yet. */
export function updateScene(): boolean {
  const el = document.querySelector<HTMLElement>('#scene');
  const o = opened();
  if (!el || !o || el.dataset.scene !== o.scene.id) return false;
  track();
  show(true);
  return true;
}

function show(animate: boolean) {
  const o = opened();
  const stage = document.querySelector<HTMLElement>('#scene');
  if (!o || !stage) return;
  const { shelf, word, index } = o;

  stage.classList.toggle('is-zoomed', !!shelf);
  stage.classList.toggle('has-names', showNames && !shelf);
  stage.querySelectorAll<SVGGElement>('.shelf').forEach((g) => {
    const on = g.dataset.shelf === shelf?.id;
    g.classList.toggle('is-open', on);
    setButton(g, !shelf);
    g.toggleAttribute('inert', !!shelf && !on);
    g.querySelectorAll<SVGGElement>('.good').forEach((x) => {
      setButton(x, on);
      x.classList.toggle('is-on', on && index >= 0 && x.dataset.good === word?.id);
    });
  });
  stage.querySelector('.scene-title')!.innerHTML = shelf
    ? `<button data-a="sceneName" aria-expanded="${!!word && index < 0}"><b class="jp" lang="ja">${ruby(titleOf(shelf).jp, state.furigana)}</b><span>${shelf.name}</span>${icon('more')}</button>`
    : roomName(o.scene);
  document.querySelector('#scene-more')!.innerHTML = shelf ? shelfActions(shelf) : overview(o);

  showPanel(o);
  place(o, animate);
  const card = word ? route().join('/') : '';
  if (word && card !== lastCard && state.autoplay && canSpeak) {
    void sayAll([{ text: spokenToken(word.jp), el: document.querySelector('.good-panel .speak') }], { auto: true });
  }
  lastCard = card;
}

/** Over the whole scene: which room this is, or what to do when there's only one. */
function roomName(s: Scene): string {
  const { scenes } = placeOf(s);
  return scenes.length > 1
    ? `<span><b class="jp" lang="ja">${ruby(s.jp, state.furigana)}</b><span>${s.name}</span><small>${scenes.indexOf(s) + 1} / ${scenes.length}</small></span>`
    : '<span>Tap a section to look closer</span>';
}

function setButton(g: SVGGElement, on: boolean) {
  if (on) {
    g.setAttribute('role', 'button');
    g.setAttribute('tabindex', '0');
  } else {
    g.removeAttribute('role');
    g.removeAttribute('tabindex');
  }
}

/** Moves the drawing so the open shelf fills the view, or the open product sits beside its panel. */
function place(o: Open, animate: boolean) {
  const stage = document.querySelector<HTMLElement>('#scene')!;
  const panel = document.querySelector<HTMLElement>('.good-panel')!;
  const svg = stage.querySelector<SVGSVGElement>('.scene-art')!;
  const { view, shelves, goods } = ART[o.scene.id]!();
  const { clientWidth: W, clientHeight: H } = stage;
  /** Screen pixels per drawing unit for a box to fit the view. */
  const fit = ([, , w, h]: Box, margin = MARGIN, [roomW, roomH] = [W, H]) => Math.min(roomW / (w * margin), roomH / (h * margin));

  const base = fit(view, 1);
  const shelfBox = o.shelf && shelves.get(o.shelf.id)!.box;
  const naming = o.word && o.index < 0;
  const target = (o.word && !naming && goods.get(o.word.id)) || shelfBox || view;
  let width = W;
  let height = H;
  if (o.word) {
    // On phones the panel covers the bottom of the screen; on wide ones, the side of the scene.
    if (getComputedStyle(panel).position === 'fixed') {
      const top = stage.getBoundingClientRect().top + window.scrollY;
      height = Math.min(Math.max(window.innerHeight - panel.offsetHeight - top, 60), H);
    } else width = panel.offsetLeft;
  }
  stage.querySelector<HTMLElement>('.scene-title')!.style.left = `${width / 2}px`;
  // The shelf's own word shows the whole shelf in the space that's left.
  const scale = shelfBox ? fit(shelfBox, MARGIN, naming ? [width, height] : [W, H]) : base;
  const x = width / 2 - (target[0] + target[2] / 2 - view[0]) * scale;
  const y = height / 2 - (target[1] + target[3] / 2 - view[1]) * scale;
  svg.setAttribute('viewBox', view.join(' '));
  svg.classList.toggle('is-moving', animate);
  Object.assign(svg.style, { width: `${view[2] * base}px`, height: `${view[3] * base}px`, transform: `translate(${x}px, ${y}px) scale(${scale / base})` });

  if (o.shelf) return;
  stage.querySelectorAll<HTMLElement>('[data-name]').forEach((el) => {
    const at = shelves.get(el.dataset.name!);
    if (!at) return;
    const [lx, ly] = at.label;
    Object.assign(el.style, { left: `${x + (lx - view[0]) * base}px`, top: `${y + (ly - view[1]) * base}px` });
  });
}

// --- Under the scene ---

/** Scene words that a line uses and that haven't been learned. Other words don't count: they're how anyone asks. */
const unknownIn = (scene: Scene): Unknown => {
  const mine = new Set(wordsOf(scene.shelves).map((w) => w.id));
  return ({ jp }) => tokens(jp).filter((t) => {
    const id = wordIn(t);
    return id && mine.has(id) && !state.words[id];
  }).length;
};
const questionsIn = (scene: Scene) => readyOf(SCENE_PATTERNS.get(scene.id) ?? [], unknownIn(scene));

function practiceButtons(scene: Scene): string {
  const learned = learnedIn(wordsOf(scene.shelves));
  const button = (action: string, name: string, about: string, on: boolean) =>
    `<button class="card scene-practice" data-a="${action}"${on ? '' : ' disabled'}>${icon(action === 'scenePractice' ? 'practice' : 'talk')}<b>${name}</b><small>${on ? about : 'Learn words here first'}</small></button>`;
  return `<div class="scene-practices">${button('scenePractice', 'Practice words', plural(learned, 'learned word'), learned > 0)}${button('sceneQuestions', 'Practice questions', 'Things people ask here', questionsIn(scene).length > 0)}</div>`;
}

const overview = ({ scene }: Open) =>
  `<button class="card switch" role="switch" aria-checked="${showNames}" data-a="sceneNames">${icon('eye')}<span>Section labels</span><i></i></button>
  ${practiceButtons(scene)}
  <section class="shelves"><h2>Sections</h2>${scene.shelves
    .map((s) => {
      const words = wordsOf([s]);
      return `<button class="opt" data-a="scene" data-v="${s.id}"><b lang="ja">${s.title}</b><span>${s.name} · ${learnedIn(words)} / ${words.length}</span></button>`;
    })
    .join('')}</section>`;

const newOn = (s: Shelf) => wordsOf([s]).filter((w) => !isLearned(state, w)).slice(0, LESSON_SIZE);

function shelfActions(s: Shelf): string {
  const words = wordsOf([s]);
  const fresh = newOn(s).length;
  const learned = learnedIn(words);
  return `<p class="muted">Tap a glowing item or the name. ${learned} / ${words.length} learned.</p>
    ${fresh ? `<button class="btn gold wide" data-a="shelfLearn">Learn ${plural(fresh, 'new word')} ${icon('next')}</button>` : ''}
    ${learned ? `<button class="btn wide" data-a="shelfPractice">Practice learned words</button>` : ''}`;
}

// --- The word panel ---

function showPanel({ shelf, word: w, index }: Open) {
  const panel = document.querySelector<HTMLElement>('.good-panel')!;
  const wasOpen = !panel.inert;
  const step = (document.activeElement as HTMLElement | null)?.dataset.step;
  panel.inert = !w;
  panel.classList.toggle('is-open', !!w);
  if (!w) {
    // Back to what was tapped, for whoever is using a keyboard.
    if (wasOpen) document.querySelector<HTMLElement | SVGElement>(lastCard.endsWith(NAME) ? '.scene-title button' : `[data-v="${lastCard.split('/').slice(2).join('/')}"]`)?.focus({ preventScroll: true });
    return;
  }
  const n = shelf!.words.length;
  const turn = (by: number, name: string, ic: string) =>
    `<button class="icon-btn" data-a="sceneStep" data-v="${by}" data-step="${by}" aria-label="${name}">${icon(ic)}</button>`;
  panel.innerHTML = `<div class="split">${index < 0 ? '<span class="chip">Section name</span>' : `<span class="row">${turn(-1, 'Previous item', 'back')}<b class="count">${index + 1} / ${n}</b>${turn(1, 'Next item', 'next')}</span>`}
      <span class="row">${saveButton(w)}<button class="icon-btn" data-a="sceneUp" aria-label="Close">${icon('close')}</button></span></div>
    <div class="good-main">${index < 0 ? `<div class="picture several">${shelf!.words.slice(0, 4).map(goodPicture).join('')}</div>` : goodPicture(w.id)}<div><h2 lang="ja">${plain(w.jp)}</h2>${hasReading(w) ? `<p class="kana" lang="ja">${wordKana(w)}</p>` : ''}<p class="romaji">${wordRomaji(w)}</p><p>${w.en}</p></div>${speakButton(spokenToken(w.jp))}</div>
    ${example(w)}
    <div class="split"><span class="muted">${isLearned(state, w) ? dueText(w) : 'Not learned yet'}</span>${isLearned(state, w) ? '' : `<button class="btn" data-a="known" data-v="${w.id}">I know this</button>`}</div>`;
  const again = step && panel.querySelector<HTMLElement>(`[data-step="${step}"]`);
  if (again) again.focus({ preventScroll: true });
  else if (!wasOpen) panel.focus({ preventScroll: true });
}

Object.assign(actions, {
  scene: (value: string) => {
    const o = opened();
    if (!o) return;
    const [id, n] = value.split('/');
    if (!o.shelf) {
      if (id) go(pathTo(o, id));
    } else if (id === o.shelf.id && n) {
      if (o.word) swap(pathTo(o, id, Number(n)));
      else go(pathTo(o, id, Number(n)));
    } else if (o.word) up();
  },
  sceneUp: up,
  sceneTurn: (by: string) => {
    turned = by;
    swap(`scenes/${beside(opened()!.scene, Number(by)).id}`);
  },
  sceneJump: (id: string) => {
    if (id === opened()?.scene.id) return;
    jumped = id;
    swap(`scenes/${id}`);
  },
  sceneName: () => {
    const o = opened();
    if (!o?.shelf) return;
    const path = pathTo(o, o.shelf.id, NAME);
    if (!o.word) go(path);
    else if (o.index < 0) up();
    else swap(path);
  },
  sceneStep: (by: string) => {
    const o = opened()!;
    const n = o.shelf!.words.length;
    swap(pathTo(o, o.shelf!.id, ((o.index + Number(by) + n) % n) + 1));
  },
  sceneNames: () => {
    showNames = !showNames;
    refresh();
    document.querySelector<HTMLElement>('.switch')!.focus({ preventScroll: true });
  },
  shelfLearn: () => {
    const { scene, shelf } = opened()!;
    startLesson(newOn(shelf!), `the ${scene.name.toLowerCase()}`);
  },
  scenePractice: () => {
    const { scene } = opened()!;
    startPractice(drawWords(state, wordsOf(scene.shelves).filter((w) => isLearned(state, w))), [], `the ${scene.name.toLowerCase()}`);
  },
  sceneQuestions: () => {
    const { scene } = opened()!;
    const unknown = unknownIn(scene);
    const make = (p: Parameters<typeof makeTalk>[1]) => makeTalk(state, p, false, Math.random, unknown);
    const back = `scenes/${scene.id}`;
    startRun(drawFrom(state, questionsIn(scene), QUESTIONS, make).map((t) => talkQuestion(t, () => make(t.pattern))), {
      label: `${scene.name} questions`,
      back,
      exits: [[`Back to the ${scene.name.toLowerCase()}`, back]],
    });
  },
  shelfPractice: () => {
    const { scene, shelf } = opened()!;
    startPractice(drawWords(state, wordsOf([shelf!]).filter((w) => isLearned(state, w))), [], `the ${scene.name.toLowerCase()}`);
  },
} satisfies typeof actions);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !document.querySelector('dialog[open]') && opened()?.shelf) up();
});
window.addEventListener('resize', () => {
  const o = opened();
  // Only once the open scene is on screen: during a change of room the old one still is.
  if (o && document.querySelector<HTMLElement>('#scene')?.dataset.scene === o.scene.id) place(o, false);
});
