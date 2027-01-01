import { describe, expect, it, vi } from 'vitest';
import { passages } from '../knowledge/documents';
import type { LanguageModel } from '../model/language-model';
import { QuotingModel, UnreliableModel } from '../model/quoting-model';
import { SearchIndex } from '../retrieval/search-index';
import { answerQuestion } from './answer-question';
import { verifyDraft } from './verify-draft';

const index = new SearchIndex(passages);
const late = passages.find(({ heading }) => heading === 'If the train is late')!;
const check = (text: string, quote: string, sourceId = late.id) => verifyDraft({ claims: [{ text, quote, sourceId }] }, [late]);

describe('verifyDraft', () => {
  const quote = 'When the train arrives more than 60 minutes late, you receive 25% of the ticket price.';

  it('accepts an exact quote and reports where it is', () => {
    const [claim] = check('You receive 25% back.', quote).accepted;
    expect(late.text.slice(claim!.start, claim!.end)).toBe(quote);
  });

  it('accepts a quote that differs only in whitespace and case', () => {
    expect(check('Yes.', quote.toUpperCase().replaceAll(' ', '\n ')).accepted).toHaveLength(1);
  });

  it.each([
    ['You receive 25% back.', 'you receive 25% of the full ticket price', late.id, 'quote-not-found'],
    ['You receive 75% back.', quote, late.id, 'number-not-in-quote'],
    ['You receive money.', quote, 'tickets-99', 'unknown-source'],
    ['You receive money.', 'receive', late.id, 'quote-too-short'],
  ])('rejects "%s" with the quote "%s"', (text, badQuote, sourceId, reason) => {
    const { accepted, rejected } = check(text, badQuote, sourceId);
    expect(accepted).toEqual([]);
    expect(rejected[0]?.reason).toBe(reason);
  });

  it('treats regular expression characters in a quote as plain text', () => {
    expect(check('Yes.', '.*.*.*.*.*.*.*').rejected[0]?.reason).toBe('quote-not-found');
  });
});

describe('answerQuestion', () => {
  it('answers with verified quotes', async () => {
    const { status, claims } = await answerQuestion('Can I bring a bike?', { index, model: new QuotingModel() });
    expect(status).toBe('answered');
    expect(claims.map(({ sourceId }) => sourceId)).toEqual(['luggage-2', 'luggage-2']);
  });

  it('removes invented claims and keeps the real ones', async () => {
    const model = new UnreliableModel(new QuotingModel());
    const { claims, rejected } = await answerQuestion('When are the quiet hours?', { index, model });
    expect(claims.length).toBeGreaterThan(0);
    expect(rejected.map(({ reason }) => reason).sort()).toEqual(['number-not-in-quote', 'quote-not-found']);
  });

  it('says it does not know when every claim fails', async () => {
    const model: LanguageModel = {
      draft: async () => ({ claims: [{ text: 'Sure.', sourceId: 'luggage-2', quote: 'Bicycles are always free.' }] }),
    };
    expect((await answerQuestion('Is a bike free?', { index, model })).status).toBe('unknown');
  });

  it('does not call the model when nothing was found', async () => {
    const draft = vi.fn();
    expect((await answerQuestion('Who won the chess championship?', { index, model: { draft } })).status).toBe('unknown');
    expect(draft).not.toHaveBeenCalled();
  });
});
