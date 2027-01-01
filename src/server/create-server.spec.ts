import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { passages } from '../knowledge/documents';
import { type LanguageModel, ModelError } from '../model/language-model';
import { QuotingModel } from '../model/quoting-model';
import { SearchIndex } from '../retrieval/search-index';
import { createServer } from './create-server';
import { RateLimiter } from './rate-limiter';

let close: (() => void) | undefined;
afterEach(() => close?.());

async function start(model: LanguageModel = new QuotingModel(), limit = 100) {
  const logError = vi.fn();
  const server = createServer({ index: new SearchIndex(passages), model, limiter: new RateLimiter(limit, 60_000), logError });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  close = () => server.close();
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/answer`;
  return { logError, url, ask: (body: string) => fetch(url, { method: 'POST', body }) };
}

describe('the answer endpoint', () => {
  it('answers a question', async () => {
    const { ask } = await start();
    const response = await ask(JSON.stringify({ question: 'Is there a shower?' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: 'answered' });
  });

  it.each([
    ['{', 400],
    ['{"question":"x"}', 400],
    ['{"question":"Is there a shower?","model":"other"}', 400],
    [JSON.stringify({ question: 'x'.repeat(5_000) }), 413],
  ])('refuses the body %s', async (body, status) => {
    expect((await (await start()).ask(body)).status).toBe(status);
  });

  it('refuses other methods', async () => {
    expect((await fetch((await start()).url)).status).toBe(405);
  });

  it('limits the number of questions', async () => {
    const { ask } = await start(undefined, 1);
    const body = JSON.stringify({ question: 'Is there a shower?' });
    expect([(await ask(body)).status, (await ask(body)).status]).toEqual([200, 429]);
  });

  it('hides the details of a model failure from the visitor and logs them', async () => {
    const { ask, logError } = await start({ draft: async () => Promise.reject(new ModelError('key sk-secret was refused')) });
    const response = await ask(JSON.stringify({ question: 'Is there a shower?' }));
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain('sk-secret');
    expect(logError).toHaveBeenCalledOnce();
  });
});
