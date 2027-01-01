import { z } from 'zod';

const schema = z.object({
  ANTHROPIC_API_KEY: z.string().min(20, 'is missing'),
  MODEL_ID: z.string().regex(/^claude-[\w-]+$/).refine((id) => !id.endsWith('latest'), 'must be an exact model id').default('claude-opus-5-6'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(8787),
});

export type Env = z.infer<typeof schema>;

export function readEnv(source: NodeJS.ProcessEnv): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    // Field names only: the values may contain the key.
    throw new Error(`Invalid configuration. ${result.error.issues.map(({ path, message }) => `${path.join('.')}: ${message}`).join('; ')}`);
  }
  return result.data;
}
