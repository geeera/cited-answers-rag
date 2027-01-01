import { describe, expect, it } from 'vitest';
import { passages } from '../knowledge/documents';
import { SearchIndex } from './search-index';

const index = new SearchIndex(passages);

describe('SearchIndex', () => {
  /** A small evaluation set: real questions and the section that answers each of them. */
  it.each([
    ['Can I bring my bike?', 'Bicycles'],
    ['How much does it cost to take a bicycle?', 'Bicycles'],
    ['Can my dog travel without a carrier?', 'Animals'],
    ['What happens if the train is delayed?', 'If the train is late'],
    ['Do I get money back if I cancel a day before?', 'Refunds'],
    ['Can I change the date of my ticket?', 'Changing a ticket'],
    ['Is there a shower?', 'Showers and power'],
    ['When are the quiet hours?', 'Quiet hours'],
    ['Do kids pay for a ticket?', 'Children'],
    ['How heavy can my suitcase be?', 'Luggage'],
    ['Is the dining car open in the morning?', 'Food and drinks'],
    ['Can I bring fireworks?', 'What you cannot bring'],
  ])('finds the section for "%s"', (question, heading) => {
    expect(index.search(question)[0]?.passage.heading).toBe(heading);
  });

  it('finds nothing when no word matches', () => {
    expect(index.search('Who won the chess championship?')).toEqual([]);
  });

  it('refuses an empty set of documents', () => {
    expect(() => new SearchIndex([])).toThrow('at least one passage');
  });
});
