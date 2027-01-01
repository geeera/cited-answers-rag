import { z } from 'zod';

/** What a model is asked to return. Nothing in it is trusted until `verifyDraft` has checked the quotes. */
export const draftSchema = z.object({
  claims: z.array(
    z.object({
      text: z.string().describe('One short statement that answers the question'),
      sourceId: z.string().describe('The id of the passage that supports the statement'),
      quote: z.string().describe('The words from that passage, copied exactly, that prove the statement'),
    }),
  ),
});

export type Draft = z.infer<typeof draftSchema>;
export type DraftClaim = Draft['claims'][number];
