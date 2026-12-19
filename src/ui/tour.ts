// First-run tutorial: dims Home and spotlights one part at a time.
import { actions, go, icon, save, state } from './app';

interface Step {
  /** What to spotlight: the first visible match (phones and wide screens differ). */
  target: string;
  title: string;
  text: string;
}

const STEPS: Step[] = [
  { target: '.continue', title: 'Learn new words', text: 'Start with 5 words at a time, or tap “Pick words” to choose your own.' },
  { target: '.cats', title: 'Nothing is locked', text: 'Open any category, in any order, and study only the words you want.' },
  { target: '.nav-practice', title: 'Practice your way', text: 'Choose the words and question types. Words you miss come up more often.' },
  { target: '.nav-reading', title: 'Read and listen', text: 'Tap any word in a sentence to hear it and see what it means.' },
  { target: '.nav-settings, .head-side [data-v=settings]', title: 'Make it yours', text: 'Set your daily goal, reading help and sounds. You can replay this tutorial there too.' },
];

const PAD = 6;
const GAP = 14;
const EDGE = 12;

let step = 0;

const tour = document.createElement('dialog');
tour.id = 'tour';
tour.setAttribute('aria-labelledby', 'tour-title');
tour.innerHTML = '<div class="spot"></div><div class="tip"></div>';
document.body.append(tour);
const spot = tour.querySelector<HTMLElement>('.spot')!;
const tip = tour.querySelector<HTMLElement>('.tip')!;

const findTarget = () =>
  [...document.querySelectorAll<HTMLElement>(STEPS[step]!.target)].find((el) => el.getClientRects().length > 0);

/** Moves the spotlight over the target, and the text below it, or above it when there's no room. */
function place() {
  if (!tour.open) return;
  const r = findTarget()?.getBoundingClientRect();
  if (!r) return;
  const { clientWidth: vw } = document.documentElement;
  const vh = window.innerHeight;
  const left = Math.max(r.left - PAD, 2);
  const top = Math.max(r.top - PAD, 2);
  const right = Math.min(r.right + PAD, vw - 2);
  const bottom = Math.min(r.bottom + PAD, vh - 2);
  Object.assign(spot.style, { left: `${left}px`, top: `${top}px`, width: `${right - left}px`, height: `${bottom - top}px` });

  const { offsetWidth: w, offsetHeight: h } = tip;
  const x = Math.min(Math.max((left + right - w) / 2, EDGE), vw - w - EDGE);
  const below = bottom + GAP;
  const above = top - GAP - h;
  const y = below + h + EDGE <= vh ? below : above >= EDGE ? above : vh - h - EDGE;
  Object.assign(tip.style, { left: `${x}px`, top: `${y}px` });
}

function show() {
  const { title, text } = STEPS[step]!;
  const last = step === STEPS.length - 1;
  tip.innerHTML = `<div aria-live="polite"><small>${step + 1} of ${STEPS.length}</small><h2 id="tour-title">${title}</h2><p>${text}</p></div>
    <div class="split">${last ? '<span></span>' : '<button class="link" data-a="tourEnd">Skip</button>'}
    <button class="btn gold" data-a="tourNext">${last ? `Done ${icon('check')}` : `Next ${icon('next')}`}</button></div>`;
  // Bars fixed to the screen are always in view; the rest may need scrolling to.
  findTarget()?.scrollIntoView({ block: 'center', behavior: 'instant' });
  place();
  tip.querySelector<HTMLElement>('.gold')!.focus({ preventScroll: true });
}

/** Call after Home is drawn: starts the tutorial if it hasn't been seen. */
export function tourOnHome() {
  if (tour.open) {
    place();
    return;
  }
  if (state.tourSeen) return;
  step = 0;
  tour.showModal();
  show();
}

/** Call after any other screen is drawn. */
export const leaveTour = () => tour.close();

// Also covers Esc and the phone's back button, which close a dialog by themselves.
tour.addEventListener('close', () => {
  state.tourSeen = true;
  save();
  window.scrollTo({ top: 0, behavior: 'instant' });
});
window.addEventListener('resize', place);
window.addEventListener('scroll', place, { passive: true });
tour.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });

Object.assign(actions, {
  tourNext: () => {
    step++;
    if (step < STEPS.length) show();
    else tour.close();
  },
  tourEnd: () => tour.close(),
  tourStart: () => {
    state.tourSeen = false;
    save();
    go('home');
  },
} satisfies typeof actions);
