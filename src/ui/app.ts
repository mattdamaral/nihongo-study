// Shared by every screen: the live state, navigation, click actions and small HTML helpers.
import { load, store, type State } from '../core/state';

export let state: State = load();

export function save() {
  if (!store(state)) toast('Your browser is blocking storage, so progress won’t be kept.');
}

export function replaceState(next: State) {
  state = next;
}

// --- Navigation: the screen is whatever the URL hash says, e.g. #/deck/food ---

export const route = () => location.hash.replace(/^#\/?/, '').split('/');

/** `replace` swaps the current history entry, so the back button skips it. */
export function go(path: string, replace = false) {
  if (location.hash === `#/${path}`) refresh();
  else if (replace) location.replace(`#/${path}`);
  else location.hash = `#/${path}`;
}

let draw = () => {};
export const onRender = (fn: () => void) => void (draw = fn);
/** Redraws the current screen. */
export const refresh = () => draw();

// --- Clicks: <button data-a="name" data-v="value"> runs actions.name("value") ---

export const actions: Record<string, (value: string, el: HTMLElement) => void> = {
  go: (path) => {
    closeSheet();
    go(path);
  },
  closeSheet,
  back: () => history.back(),
};

document.addEventListener('click', (e) => {
  const el = (e.target as Element).closest<HTMLElement>('[data-a]');
  if (el) actions[el.dataset.a!]?.(el.dataset.v ?? '', el);
});

// Things in a drawing aren't real buttons, so the keyboard needs help with them.
document.addEventListener('keydown', (e) => {
  const el = e.target as Element;
  if ((e.key !== 'Enter' && e.key !== ' ') || !el.matches('g[data-a]')) return;
  e.preventDefault();
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
});

// --- Sheet (dialog) and toast ---

const sheet = document.querySelector<HTMLDialogElement>('#sheet')!;
sheet.addEventListener('click', (e) => {
  if (e.target === sheet) sheet.close();
});

export function openSheet(html: string) {
  sheet.innerHTML = `<div class="sheet">${html}</div>`;
  if (!sheet.open) sheet.showModal();
}
export function closeSheet() {
  sheet.close();
}

const toastEl = document.querySelector<HTMLElement>('#toast')!;
let toastTimer: ReturnType<typeof setTimeout> | undefined;
export function toast(text: string) {
  toastEl.textContent = text;
  toastEl.classList.add('is-open');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-open'), 3500);
}

// --- HTML helpers ---

const ICONS: Record<string, string> = {
  home: '<path d="M3 11 12 4l9 7M6 9v11h12V9M10 20v-6h4v6"/>',
  learn: '<path d="M4 5h12v15H4zM8 5V3h12v14h-4"/>',
  grammar: '<path d="M4 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4H4z"/>',
  kana: '<path d="M5 7h10M10 4c0 6 0 11-2 15M17 10c-6-1-11 3-10 7 1 3 9 2 11-3s-2-6-5-5"/>',
  kanji: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  scenes: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20v-5h4v5"/>',
  practice: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  talk: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>',
  reading: '<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',
  library: '<path d="M5 4v16M9 4v16M13 5l5 15M4 20h16"/>',
  stats: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  flame: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-4 2-5 0 2 1 3 2 3 1-3 0-6 2-9z"/>',
  star: '<path d="m12 3 2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2 6.4 20.3l1.2-6.3L3 9.6l6.3-.8z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  redo: '<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v5h5"/>',
  more: '<path d="m9 6 6 6-6 6"/>',
  check: '<path d="m5 12 5 5 9-11"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  save: '<path d="M6 4h12v16l-6-4-6 4z"/>',
  food: '<path d="M3 12h18a9 8 0 0 1-18 0zM8 21h8M13 9l7-6M10 9l5-6"/>',
  verbs: '<circle cx="14" cy="4.5" r="1.8"/><path d="m6 10 4-3 4 2-3 5 4 3v4M11 14l-3 3H4M14 9l2 3h3"/>',
  phrases: '<path d="M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-4 2-7 6-7s6 3 6 7M15 5a3 3 0 0 1 0 6M17 14c3 0 4 3 4 6"/>',
  speaker: '<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  travel: '<path d="M6 4h12v12H6zM6 10h12M9 16l-3 4M15 16l3 4M9.5 13h.01M14.5 13h.01"/>',
  konbini: '<path d="M5 8h14l-1 13H6zM9 11V7a3 3 0 0 1 6 0v4"/>',
  hotel: '<path d="M3 19V6M3 16h18v3M21 16v-3a3 3 0 0 0-3-3h-8v6"/><circle cx="6.5" cy="11.5" r="1.8"/>',
  gym: '<path d="M7 7v10M4 9v6M17 7v10M20 9v6M7 12h10"/>',
  beach: '<path d="M12 10v10M4 10a8 6 0 0 1 16 0zM3 21c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/>',
  airport: '<path d="M12 3c1 0 1.5 1 1.5 2.5V9l7.5 4.5v2L13.5 13v4.5l2.5 2V21l-4-1-4 1v-1.5l2.5-2V13L3 15.5v-2L10.5 9V5.5C10.5 4 11 3 12 3z"/>',
  supermarket: '<path d="M3 4h3l2.5 11h9.5l2-8H7"/><circle cx="10" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
  eye: '<path d="M2 12c3-5 6.5-7 10-7s7 2 10 7c-3 5-6.5 7-10 7s-7-2-10-7z"/><circle cx="12" cy="12" r="3"/>',
  adjectives: '<path d="M12 3v18M3 12h18M6 6l12 12M18 6 6 18"/>',
};

export const icon = (name: string, cls = '') =>
  `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] ?? ''}</svg>`;

export const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export const bar = (pct: number, label: string) =>
  `<div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${label}"><i style="width:${pct}%"></i></div>`;

export const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

/** Seigaiha: overlapping wave scales piled up in a corner. */
export function waves(side: 'left' | 'right'): string {
  const R = 46;
  const rows = [2, 3, 4, 5];
  let out = '';
  rows.forEach((n, row) => {
    for (let i = 0; i < n; i++) {
      const x = i * R * 2 + (row % 2 ? 0 : R) - R * 0.4;
      const y = 60 + row * R * 0.62;
      out += `<circle cx="${x}" cy="${y}" r="${R}" class="w0"/>`;
      [0.8, 0.6, 0.4, 0.2].forEach((k, j) => (out += `<circle cx="${x}" cy="${y}" r="${R * k}" class="w${j % 2 ? 0 : 1}"/>`));
    }
  });
  return `<svg class="waves waves-${side}" viewBox="0 0 400 175" aria-hidden="true">${out}</svg>`;
}

/** Quiet flowing bands, as on the dashboard cards. */
export const bands = () =>
  `<svg class="bands" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true"><path class="b1" d="M0 70C60 30 120 110 190 70S270 20 300 30V120H0z"/><path class="b2" d="M0 90C70 50 130 120 200 85S275 50 300 55V120H0z"/><path class="b3" d="M0 108C70 75 140 125 210 100S280 78 300 80V120H0z"/></svg>`;
