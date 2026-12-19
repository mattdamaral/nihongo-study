// The Grammar tab: a list of lessons, one page per lesson, and fill-the-gap practice.
import { TOPIC_BY_ID, TOPICS, type GrammarQuestion, type Topic } from '../data/grammar';
import { ruby, spokenSentence, spokenToken, tokens } from '../core/jp';
import { drawGrammar, shuffle } from '../core/quiz';
import { answerGrammar } from '../core/state';
import { actions, bar, go, icon, percent, plural, save, state, waves } from './app';
import { playSound } from './sound';
import { hush, sayAll, speakButton } from './speaker';
import { japaneseVoices } from './speech';
import { AFTER_CHIME_MS, DOUBLE_TAP_MS, top } from './session';
import { sentenceBox, title } from './views';

const REVIEW_SIZE = 10;

const rightCount = (t: Topic) => Object.values(state.grammar[t.id] ?? {}).filter(Boolean).length;
const isStarted = (t: Topic) => !!state.grammar[t.id];

/** English text with Japanese in it: marks the Japanese as such, with furigana if it's on. */
const mixed = (text: string) =>
  text.replace(/(?:[ぁ-ヿ一-龯々〜]+(?:\[[^\]]*\])?)+/g, (jp) => `<span class="jp" lang="ja">${ruby(jp, state.furigana)}</span>`);

// --- Lesson list and lesson page ---

export function grammar(id = ''): string {
  const t = TOPIC_BY_ID.get(id);
  if (t) return lesson(t);
  const started = TOPICS.filter(isStarted);
  const groups = [...new Set(TOPICS.map((x) => x.group))];
  return `${title('Grammar', 'Short lessons on how sentences work. Start anywhere.')}
    ${started.length ? `<button class="btn gold wide" data-a="grammarReview">Review ${plural(started.length, 'started lesson')} ${icon('next')}</button>` : ''}
    ${groups
      .map(
        (g) => `<section class="topics"><h2>${g}</h2>${TOPICS.filter((x) => x.group === g)
          .map((x) => {
            const right = rightCount(x);
            const total = x.questions.length;
            return `<button class="card topic" data-a="go" data-v="grammar/${x.id}"><b>${x.title}</b><span class="pattern">${mixed(x.pattern)}</span>
              ${isStarted(x) ? `${bar(percent(right, total), `${x.title} progress`)}<small>${right} / ${total} right</small>` : '<small>Not started</small>'}</button>`;
          })
          .join('')}</section>`,
      )
      .join('')}`;
}

function lesson(t: Topic): string {
  const next = TOPICS[TOPICS.indexOf(t) + 1];
  return `${title(t.title, `${t.group} · ${isStarted(t) ? `${rightCount(t)} / ${t.questions.length} right` : 'Not started'}`, `<button class="icon-btn" data-a="go" data-v="grammar" aria-label="All lessons">${icon('back')}</button>`)}
    <section class="card rule"><p class="pattern big">${mixed(t.pattern)}</p>${t.explain.map((p) => `<p>${mixed(p)}</p>`).join('')}
      ${t.table ? `<ul class="forms">${t.table.map(([form, en]) => `<li><span class="jp" lang="ja">${ruby(form, state.furigana)}</span><span>${en}</span>${speakButton(spokenToken(form))}</li>`).join('')}</ul>` : ''}</section>
    <section class="card rule"><h3>Examples</h3>${t.examples.map((x) => sentenceBox(x, 'Tap a word')).join('')}</section>
    <button class="btn gold wide" data-a="grammarPractice" data-v="${t.id}">Practice ${plural(t.questions.length, 'question')} ${icon('next')}</button>
    ${next ? `<button class="btn wide" data-a="go" data-v="grammar/${next.id}">Next lesson: ${next.title}</button>` : ''}`;
}

// --- Practice ---

interface Item {
  topic: Topic;
  q: GrammarQuestion;
  options: string[];
  /** Asked again after a miss; doesn't count toward the score. */
  again?: boolean;
}

interface Run {
  /** Where leaving goes: the lesson it came from, or the list. */
  back: string;
  queue: Item[];
  pos: number;
  picked: number | null;
  result: boolean | null;
  answeredAt: number;
  /** The answer was just given and still has to be said aloud. */
  toSay: boolean;
  score: number;
  asked: number;
  missed: Item[];
}

let run: Run | null = null;
export const hasGrammarQuiz = () => run !== null;
export const endGrammarQuiz = () => void (run = null);

const item = ({ topic, q }: Pick<Item, 'topic' | 'q'>): Item => ({ topic, q, options: shuffle([q.answer, ...q.wrong]) });

function start(list: Pick<Item, 'topic' | 'q'>[], back: string) {
  run = { back, queue: list.map(item), pos: 0, picked: null, result: null, answeredAt: 0, toSay: false, score: 0, asked: 0, missed: [] };
  go('grammar-quiz');
}

function grade(picked: number | null) {
  const r = run!;
  const it = r.queue[r.pos]!;
  const right = picked !== null && it.options[picked] === it.q.answer;
  Object.assign(r, { picked, result: right, answeredAt: Date.now(), toSay: true });
  playSound(right ? 'correct' : 'wrong');
  answerGrammar(state, it.topic.id, it.q.jp, right);
  save();
  if (!it.again) {
    r.asked++;
    if (right) r.score++;
    else r.missed.push(it);
  }
  if (!right) r.queue.push({ ...item(it), again: true });
  go('grammar-quiz');
}

Object.assign(actions, {
  grammarPractice: (id: string) => {
    const topic = TOPIC_BY_ID.get(id)!;
    start(shuffle(topic.questions.map((q) => ({ topic, q }))), `grammar/${id}`);
  },
  grammarReview: () => start(drawGrammar(state, REVIEW_SIZE), 'grammar'),
  grammarRetry: () => start(shuffle(run!.missed), run!.back),
  grammarPick: (i: string) => {
    if (run?.queue[run.pos] && run.result === null) grade(Number(i));
  },
  grammarSkip: () => grade(null),
  grammarNext: () => {
    // Continue appears where "I don't know" was, so a double tap must not skip the result.
    if (Date.now() - run!.answeredAt < DOUBLE_TAP_MS) return;
    hush();
    Object.assign(run!, { pos: run!.pos + 1, picked: null, result: null });
    go('grammar-quiz');
    window.scrollTo(0, 0);
  },
} satisfies typeof actions);

document.addEventListener('keydown', (e) => {
  const i = Number(e.key) - 1;
  if (run?.queue[run.pos]?.options[i] && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) actions.grammarPick!(String(i), document.body);
});

export const grammarQuiz = () =>
  `<div class="session">${waves('left')}${waves('right')}${run!.queue[run!.pos] ? questionView() : summary()}</div>`;

/** The sentence with its gap. The gap is always as wide as the longest option, so filling it moves nothing. */
function gapSentence({ q, options }: Item, done: boolean): string {
  const gap = `<span class="gap ${done ? 'filled' : ''}">${options
    .map((o) => `<span ${done && o === q.answer ? '' : 'class="ghost" aria-hidden="true"'}>${ruby(o, state.furigana)}</span>`)
    .join('')}${done ? '' : '<span class="sr-only">blank</span>'}</span>`;
  return `<p class="gap-line jp" lang="ja">${tokens(q.jp)
    .map((t, i) => (i === q.gap ? gap : `<span>${ruby(t, state.furigana)}</span>`))
    .join(' ')}</p>`;
}

function questionView(): string {
  const { queue, pos, picked, result, back } = run!;
  const it = queue[pos]!;
  const { q, options, topic } = it;
  const done = result !== null;
  const choices = options
    .map((o, i) => {
      const cls = !done ? '' : o === q.answer ? 'right' : i === picked ? 'wrong' : 'dim';
      return `<button class="choice ${cls}" data-a="grammarPick" data-v="${i}" ${done ? 'disabled' : ''}><kbd>${i + 1}</kbd><span class="jp" lang="ja">${ruby(o, state.furigana)}</span>${cls === 'right' ? icon('check') : cls === 'wrong' ? icon('close') : ''}</button>`;
    })
    .join('');
  return `${top(it.again ? 'One more try' : 'Grammar', pos, queue.length, back)}
    <main class="stage ask"><section class="card question"><h1 class="latin">${q.en}</h1>${gapSentence(it, done)}
      <p class="prompt ${done ? (result ? 'right' : 'wrong') : ''}" role="status">${done ? (result ? 'Correct' : 'Not quite') : 'Fill the gap'}</p>
      <div class="choices">${choices}</div>
      <div class="q-actions">${
        done
          ? `<div class="continue-row">${speakButton(spokenSentence(q.jp))}<button class="btn gold wide" data-a="grammarNext" data-focus>Continue ${icon('next')}</button></div>`
          : '<div class="links"><button class="link" data-a="grammarSkip">I don’t know</button></div>'
      }</div></section>
      ${done ? `<section class="card feedback ${result ? 'right' : 'wrong'}"><h2>${topic.title}</h2><p>${mixed(topic.tip)}</p>${sentenceBox(q, 'Tap a word')}</section>` : ''}</main>`;
}

function summary(): string {
  const { score, asked, missed, back } = run!;
  const toLesson = back !== 'grammar';
  return `${top('Done', 1, 1, back)}<main class="stage"><section class="card question">
    <h1 lang="ja">${missed.length ? 'お疲れさま！' : 'よくできました！'}</h1>
    <p class="prompt">${missed.length ? 'Good work today.' : 'Well done!'}</p>
    <p>${score} of ${asked} right on the first try.</p>
    ${missed.length ? `<ul class="missed">${missed.map(({ q }) => `<li><span class="jp" lang="ja">${ruby(q.jp, state.furigana)}</span><span>${q.en}</span></li>`).join('')}</ul>` : ''}
    <div class="row center">${missed.length ? '<button class="btn" data-a="grammarRetry">Practice what you missed</button>' : ''}
    ${toLesson ? `<button class="btn" data-a="go" data-v="${back}">Back to the lesson</button>` : ''}
    <button class="btn gold" data-a="go" data-v="grammar" data-focus>All lessons</button></div></section></main>`;
}

/** After each draw: say the finished sentence, and put the keyboard on the next button. */
export function afterGrammarDraw() {
  const r = run!;
  if (r.toSay) {
    r.toSay = false;
    if (state.autoplay && japaneseVoices().length) {
      const line = { text: spokenSentence(r.queue[r.pos]!.q.jp), el: document.querySelector('.q-actions .speak') };
      void sayAll([line], { auto: true, delay: state.sound ? AFTER_CHIME_MS : 0 });
    }
  }
  document.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true });
}
