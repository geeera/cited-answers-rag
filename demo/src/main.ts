import './style.css';
import { type Answer, answerQuestion } from '../../src/answer/answer-question';
import type { RejectionReason, VerifiedClaim } from '../../src/answer/verify-draft';
import { passages } from '../../src/knowledge/documents';
import type { Passage } from '../../src/knowledge/split-document';
import { QuotingModel, UnreliableModel } from '../../src/model/quoting-model';
import { SearchIndex } from '../../src/retrieval/search-index';

const SAMPLES = ['Can I bring my bike?', 'What happens if the train is delayed?', 'Can my dog travel without a carrier?', 'Is there wifi?'];

const REASONS: Readonly<Record<RejectionReason, string>> = {
  'unknown-source': 'the source does not exist',
  'quote-not-found': 'the quote is not in the rules',
  'quote-too-short': 'the quote is too short to prove anything',
  'number-not-in-quote': 'the number is not in the quote',
};

function byId<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) throw new Error(`The page has no #${id}`);
  return element;
}

const input = byId('question', HTMLInputElement);
const unreliable = byId('unreliable', HTMLInputElement);
const output = byId('answer', HTMLDivElement);
const rules = byId('rules', HTMLElement);

const index = new SearchIndex(passages);
const honestModel = new QuotingModel();
const careless = new UnreliableModel(honestModel);
const isMotionReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function createElement(tag: string, className = '', ...children: (Node | string)[]): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}

function highlight({ text }: Passage, claims: readonly { claim: VerifiedClaim; number: number }[]): (Node | string)[] {
  const parts: (Node | string)[] = [];
  let position = 0;
  for (const { claim, number } of [...claims].sort((a, b) => a.claim.start - b.claim.start)) {
    if (claim.start < position) continue;
    parts.push(text.slice(position, claim.start), createElement('mark', '', text.slice(claim.start, claim.end), createElement('sup', '', String(number))));
    position = claim.end;
  }
  return [...parts, text.slice(position)];
}

function renderRules(claims: readonly VerifiedClaim[] = []): void {
  const numbered = claims.map((claim, order) => ({ claim, number: order + 1 }));
  let title = '';
  rules.replaceChildren(
    ...passages.flatMap((passage) => {
      const cited = numbered.filter(({ claim }) => claim.sourceId === passage.id);
      const article = createElement('article', cited.length > 0 ? 'cited' : '', createElement('h3', '', passage.heading), createElement('p', '', ...highlight(passage, cited)));
      article.id = passage.id;
      if (title === passage.documentTitle) return [article];
      title = passage.documentTitle;
      return [createElement('h2', '', title), article];
    }),
  );
}

function scrollToSource(id: string): void {
  const article = document.getElementById(id);
  if (!article) return;
  // Scrolls the rules only: the visitor keeps reading the answer on the left.
  rules.scrollTo({ top: article.offsetTop - 24, behavior: isMotionReduced ? 'auto' : 'smooth' });
}

function renderAnswer({ status, claims, rejected }: Answer): void {
  const items = claims.map(({ text, sourceId }, order) => {
    const passage = passages.find(({ id }) => id === sourceId);
    const source = createElement('button', 'source', `${order + 1}. ${passage?.heading ?? sourceId}`);
    source.addEventListener('click', () => {
      // On a phone the rules are below the answer.
      rules.scrollIntoView({ block: 'nearest' });
      scrollToSource(sourceId);
    });
    return createElement('li', '', createElement('p', '', text), source);
  });
  const removed = rejected.map(({ text, reason }) =>
    createElement('li', 'removed', createElement('del', '', text), createElement('p', 'reason', `Removed: ${REASONS[reason]}`)),
  );
  output.replaceChildren(
    ...(status === 'unknown' ? [createElement('p', 'unknown', 'The rules do not say. Better no answer than a guess.')] : []),
    createElement('ul', '', ...items, ...removed),
  );
}

async function ask(question: string): Promise<void> {
  if (question.trim().length < 3) {
    input.focus();
    return;
  }
  try {
    const answer = await answerQuestion(question, { index, model: unreliable.checked ? careless : honestModel });
    renderAnswer(answer);
    renderRules(answer.claims);
    if (answer.claims[0]) scrollToSource(answer.claims[0].sourceId);
  } catch (error) {
    console.error('The question failed', error);
    output.replaceChildren(createElement('p', 'unknown', 'Something went wrong. Try another question.'));
  }
}

byId('samples', HTMLDivElement).append(
  ...SAMPLES.map((sample) => {
    const button = createElement('button', '', sample);
    button.addEventListener('click', () => {
      input.value = sample;
      void ask(sample);
    });
    return button;
  }),
);
byId('send', HTMLButtonElement).addEventListener('click', () => void ask(input.value));
input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') void ask(input.value);
});
unreliable.addEventListener('change', () => void ask(input.value));

input.value = SAMPLES[0] ?? '';
void ask(input.value);
