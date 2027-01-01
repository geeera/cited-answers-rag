import type { Passage } from '../knowledge/split-document';
import type { LanguageModel } from '../model/language-model';
import type { SearchIndex } from '../retrieval/search-index';
import { type RejectedClaim, type VerifiedClaim, verifyDraft } from './verify-draft';

export interface Answer {
  /** `unknown` means the documents do not cover the question. It is a valid answer, not an error. */
  readonly status: 'answered' | 'unknown';
  readonly claims: readonly VerifiedClaim[];
  readonly rejected: readonly RejectedClaim[];
  readonly passages: readonly Passage[];
}

export interface AnswerDependencies {
  readonly index: SearchIndex;
  readonly model: LanguageModel;
}

export async function answerQuestion(
  question: string,
  { index, model }: AnswerDependencies,
  signal?: AbortSignal,
): Promise<Answer> {
  const passages = index.search(question).map(({ passage }) => passage);
  // Without sources there is nothing to cite, so the model is not called at all.
  if (passages.length === 0) return { status: 'unknown', claims: [], rejected: [], passages };
  const { accepted, rejected } = verifyDraft(await model.draft(question, passages, signal), passages);
  return { status: accepted.length > 0 ? 'answered' : 'unknown', claims: accepted, rejected, passages };
}
