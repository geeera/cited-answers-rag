import type { Passage } from '../knowledge/split-document';
import type { Draft, DraftClaim } from './draft';

export type RejectionReason = 'unknown-source' | 'quote-not-found' | 'quote-too-short' | 'number-not-in-quote';

export interface VerifiedClaim extends DraftClaim {
  /** Position of the quote in the passage, so that the page can highlight it. */
  readonly start: number;
  readonly end: number;
}

export interface RejectedClaim extends DraftClaim {
  readonly reason: RejectionReason;
}

export interface VerifiedDraft {
  readonly accepted: readonly VerifiedClaim[];
  readonly rejected: readonly RejectedClaim[];
}

const MIN_QUOTE_LENGTH = 12;
const NUMBER = /\d+(?:[.:,]\d+)*/g;

const escapePattern = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Tolerates different whitespace and letter case, but not different words. */
function locate(quote: string, text: string): { start: number; end: number } | null {
  const pattern = quote.trim().split(/\s+/).map(escapePattern).join('\\s+');
  const match = new RegExp(pattern, 'iu').exec(text);
  return match && { start: match.index, end: match.index + match[0].length };
}

/** Keeps only the claims whose quote really exists in a passage the model was shown. */
export function verifyDraft(draft: Draft, passages: readonly Passage[]): VerifiedDraft {
  const byId = new Map(passages.map((passage) => [passage.id, passage]));
  const accepted: VerifiedClaim[] = [];
  const rejected: RejectedClaim[] = [];
  for (const claim of draft.claims) {
    const passage = byId.get(claim.sourceId);
    const reject = (reason: RejectionReason) => rejected.push({ ...claim, reason });
    if (!passage) {
      reject('unknown-source');
      continue;
    }
    if (claim.quote.trim().length < MIN_QUOTE_LENGTH) {
      reject('quote-too-short');
      continue;
    }
    const position = locate(claim.quote, passage.text);
    if (!position) {
      reject('quote-not-found');
      continue;
    }
    // A real quote can still be attached to a wrong price or time.
    const quoted = new Set(claim.quote.match(NUMBER));
    if ((claim.text.match(NUMBER) ?? []).some((value) => !quoted.has(value))) {
      reject('number-not-in-quote');
      continue;
    }
    accepted.push({ ...claim, ...position });
  }
  return { accepted, rejected };
}
