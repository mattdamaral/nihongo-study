import './style.css';
import { IS_DEV, OTHER_VERSION_URL } from './core/build';
import { isSaveKey, load } from './core/state';
import { bands, icon, onRender, refresh, replaceState, route } from './ui/app';
import { grammar } from './ui/grammar';
import { kana } from './ui/kana';
import { afterKanjiDraw, afterWriteDraw, endWrite, hasWrite, kanji, writeView } from './ui/kanji';
import { afterRunDraw, endRun, hasRun, runView } from './ui/run';
import { leaveScenes, scenes, startScene, updateScene } from './ui/scenes';
import { afterSessionDraw, endSession, hasSession, session } from './ui/session';
import { hush } from './ui/speaker';
import { leaveTour, tourOnHome } from './ui/tour';
import { fillVoices, voiceTest } from './ui/voicetest';
import { clearSelection, deckPage, home, learn, library, practice, reading, restoreSearch, settings, stats } from './ui/views';

const app = document.querySelector<HTMLElement>('#app')!;

const NAV: [string, string][] = [
  ['home', 'Home'],
  ['learn', 'Learn'],
  ['scenes', 'Scenes'],
  ['practice', 'Practice'],
  ['reading', 'Reading'],
  ['library', 'Library'],
  ['stats', 'Statistics'],
  ['settings', 'Settings'],
];
const SCREENS: Record<string, (arg: string) => string> = { home, learn, deck: deckPage, grammar, kana, kanji, scenes, practice, reading, library, stats, settings };
/** The tab to light up for screens that don't have their own. */
const TAB_OF: Record<string, string> = { deck: 'learn', grammar: 'learn', kana: 'learn', kanji: 'learn', voice: 'settings' };
const inQuiz = () => hasSession() || hasRun() || hasWrite();

if (IS_DEV) {
  SCREENS.voice = voiceTest;
  // Stays above every screen, so the dev copy is never mistaken for the live one.
  document.documentElement.classList.add('is-dev');
  document.title = 'DEV · Nihongo Study';
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content = '#f2935c';
  app.insertAdjacentHTML('beforebegin', `<aside class="dev-strip" aria-label="Dev version"><b>DEV</b><span>Test version</span><a href="${OTHER_VERSION_URL}">Switch to main</a></aside>`);
}

onRender(() => {
  const [page = '', arg = ''] = route();
  if (page === 'session' && hasSession()) {
    app.innerHTML = session();
    leaveTour();
    afterSessionDraw();
    return;
  }
  if (page === 'quiz' && hasRun()) {
    app.innerHTML = runView();
    leaveTour();
    afterRunDraw();
    return;
  }
  if (page === 'write' && hasWrite()) {
    app.innerHTML = writeView();
    leaveTour();
    afterWriteDraw();
    return;
  }
  if (page === 'scenes' && updateScene()) return;
  const current = TAB_OF[page] ?? (SCREENS[page] ? page : 'home');
  app.innerHTML = `<div class="shell"><nav class="nav" aria-label="Main"><div class="brand"><i></i><div><b lang="ja">日本語</b><span>Nihongo Study</span></div></div>
    ${NAV.map(([id, name]) => `<a href="#/${id}" class="nav-${id}" ${id === current ? 'aria-current="page"' : ''}>${icon(id)}<span>${name}</span></a>`).join('')}${bands()}</nav>
    <main class="page">${(SCREENS[page] ?? home)(arg)}</main></div>`;
  restoreSearch();
  fillVoices();
  if (page === 'kanji' || page === 'kana') afterKanjiDraw();
  if (page === 'scenes') startScene();
  else leaveScenes();
  if (current === 'home') tourOnHome();
  else leaveTour();
});

window.addEventListener('hashchange', () => {
  clearSelection();
  hush();
  if (route()[0] !== 'session') endSession();
  if (route()[0] !== 'quiz') endRun();
  if (route()[0] !== 'write') endWrite();
  refresh();
  window.scrollTo(0, 0);
});

// Another tab saved: pick up its progress instead of overwriting it later.
window.addEventListener('storage', (e) => {
  if (!isSaveKey(e.key)) return;
  replaceState(load());
  if (!inQuiz()) refresh();
});

// Coming back to the app later: refresh what's due.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !inQuiz() && route()[0] === 'home') refresh();
});

refresh();
