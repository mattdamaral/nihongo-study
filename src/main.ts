import './style.css';
import { IS_DEV, OTHER_VERSION_URL } from './core/build';
import { isSaveKey, load } from './core/state';
import { bands, icon, onRender, refresh, replaceState, route } from './ui/app';
import { afterSessionDraw, endSession, hasSession, session } from './ui/session';
import { hush } from './ui/speaker';
import { leaveTour, tourOnHome } from './ui/tour';
import { fillVoices, voiceTest } from './ui/voicetest';
import { clearSelection, deckPage, home, learn, library, practice, reading, restoreSearch, settings, stats } from './ui/views';

const app = document.querySelector<HTMLElement>('#app')!;

const NAV: [string, string][] = [
  ['home', 'Home'],
  ['learn', 'Learn'],
  ['practice', 'Practice'],
  ['reading', 'Reading'],
  ['library', 'Library'],
  ['stats', 'Statistics'],
  ['settings', 'Settings'],
];
const SCREENS: Record<string, () => string> = { home, learn, practice, reading, library, stats, settings };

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
  const current = page === 'deck' ? 'learn' : page === 'voice' ? 'settings' : SCREENS[page] ? page : 'home';
  app.innerHTML = `<div class="shell"><nav class="nav" aria-label="Main"><div class="brand"><i></i><div><b lang="ja">日本語</b><span>Nihongo Study</span></div></div>
    ${NAV.map(([id, name]) => `<a href="#/${id}" class="nav-${id}" ${id === current ? 'aria-current="page"' : ''}>${icon(id)}<span>${name}</span></a>`).join('')}${bands()}</nav>
    <main class="page">${page === 'deck' ? deckPage(arg) : (SCREENS[page] ?? SCREENS[current])!()}</main></div>`;
  restoreSearch();
  fillVoices();
  if (current === 'home') tourOnHome();
  else leaveTour();
});

window.addEventListener('hashchange', () => {
  clearSelection();
  hush();
  if (route()[0] !== 'session') endSession();
  refresh();
  window.scrollTo(0, 0);
});

// Another tab saved: pick up its progress instead of overwriting it later.
window.addEventListener('storage', (e) => {
  if (!isSaveKey(e.key)) return;
  replaceState(load());
  if (!hasSession()) refresh();
});

// Coming back to the app later: refresh what's due.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !hasSession() && route()[0] === 'home') refresh();
});

refresh();
