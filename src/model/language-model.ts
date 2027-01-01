import type { Draft } from '../answer/draft';
import type { Passage } from '../knowledge/split-document';

export interface LanguageModel {
  draft(question: string, passages: readonly Passage[], signal?: AbortSignal): Promise<Draft>;
}

export class ModelError extends Error {
  override readonly name = 'ModelError';
}
