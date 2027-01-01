import type { Draft, DraftClaim } from '../answer/draft';
import type { Passage } from '../knowledge/split-document';
import { tokenize } from '../retrieval/tokenize';
import type { LanguageModel } from './language-model';

const MAX_CLAIMS = 2;
/** Share of the question's words that the best passage has to contain. */
const MIN_COVERAGE = 0.5;

const splitSentences = (text: string): string[] => text.match(/[^.]+(?:\.(?=\S)[^.]*)*\./g)?.map((part) => part.trim()) ?? [];

/**
 * Stand-in for a language model that needs no key or network. It does not write anything:
 * it picks the sentences closest to the question and returns them as quotes.
 */
export class QuotingModel implements LanguageModel {
  async draft(question: string, passages: readonly Passage[]): Promise<Draft> {
    const wanted = new Set(tokenize(question));
    const covers = (text: string) => [...wanted].filter((term) => tokenize(text).includes(term)).length;
    const best = passages[0];
    if (!best || covers(`${best.heading} ${best.text}`) / wanted.size < MIN_COVERAGE) return { claims: [] };
    const claims = splitSentences(best.text)
      .map((sentence, order) => ({ sentence, order, overlap: covers(sentence) }))
      .sort((a, b) => b.overlap - a.overlap || a.order - b.order)
      .slice(0, MAX_CLAIMS)
      .map(({ sentence }): DraftClaim => ({ text: sentence, sourceId: best.id, quote: sentence }));
    return { claims };
  }
}

/** Adds typical model mistakes to a real draft, to show what the verification catches. */
export class UnreliableModel implements LanguageModel {
  constructor(private readonly inner: LanguageModel) {}

  async draft(question: string, passages: readonly Passage[], signal?: AbortSignal): Promise<Draft> {
    const { claims } = await this.inner.draft(question, passages, signal);
    const [first] = claims;
    const sourceId = passages[0]?.id ?? 'none';
    const invented: DraftClaim = {
      text: 'Members of the loyalty club get this for free.',
      sourceId,
      quote: 'Loyalty club members do not pay any fees.',
    };
    const number = first?.text.match(/\d+/)?.[0];
    const altered = first && number ? [{ ...first, text: first.text.replace(number, String(Number(number) * 2)) }] : [];
    return { claims: [...claims, ...altered, invented] };
  }
}
