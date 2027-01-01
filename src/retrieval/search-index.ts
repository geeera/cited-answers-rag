import type { Passage } from '../knowledge/split-document';
import { tokenize } from './tokenize';

/** Standard BM25 constants: how fast repeated words saturate, and how much long passages are penalised. */
const SATURATION = 1.4;
const LENGTH_WEIGHT = 0.6;
/** A match in the heading says more about the topic than one in the text. */
const HEADING_WEIGHT = 2;

export interface SearchHit {
  readonly passage: Passage;
  readonly score: number;
}

interface IndexedPassage {
  readonly passage: Passage;
  readonly length: number;
  readonly frequencies: ReadonlyMap<string, number>;
}

/** BM25 over passages. Needs no vector database, which is enough for a few hundred pages of rules. */
export class SearchIndex {
  private readonly entries: readonly IndexedPassage[];
  private readonly averageLength: number;
  private readonly passagesWithTerm = new Map<string, number>();

  constructor(passages: readonly Passage[]) {
    if (passages.length === 0) throw new Error('The index needs at least one passage');
    this.entries = passages.map((passage) => {
      const heading = tokenize(passage.heading);
      const terms = [...tokenize(passage.text), ...Array.from({ length: HEADING_WEIGHT }, () => heading).flat()];
      const frequencies = new Map<string, number>();
      for (const term of terms) frequencies.set(term, (frequencies.get(term) ?? 0) + 1);
      for (const term of frequencies.keys()) this.passagesWithTerm.set(term, (this.passagesWithTerm.get(term) ?? 0) + 1);
      return { passage, length: terms.length, frequencies };
    });
    this.averageLength = this.entries.reduce((sum, { length }) => sum + length, 0) / this.entries.length;
  }

  search(question: string, limit = 3): SearchHit[] {
    const terms = new Set(tokenize(question));
    return this.entries
      .map((entry) => ({ passage: entry.passage, score: this.score(entry, terms) }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score || a.passage.id.localeCompare(b.passage.id))
      .slice(0, limit);
  }

  private score({ frequencies, length }: IndexedPassage, terms: ReadonlySet<string>): number {
    let score = 0;
    for (const term of terms) {
      const frequency = frequencies.get(term);
      const spread = this.passagesWithTerm.get(term);
      if (!frequency || !spread) continue;
      const rarity = Math.log(1 + (this.entries.length - spread + 0.5) / (spread + 0.5));
      const normalizedLength = 1 - LENGTH_WEIGHT + (LENGTH_WEIGHT * length) / this.averageLength;
      score += (rarity * frequency * (SATURATION + 1)) / (frequency + SATURATION * normalizedLength);
    }
    return score;
  }
}
