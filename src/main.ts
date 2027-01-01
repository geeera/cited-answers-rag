import Anthropic from '@anthropic-ai/sdk';
import { readEnv } from './config/env';
import { passages } from './knowledge/documents';
import { ClaudeModel } from './model/claude-model';
import { SearchIndex } from './retrieval/search-index';
import { createServer } from './server/create-server';
import { RateLimiter } from './server/rate-limiter';

const QUESTIONS_PER_MINUTE = 10;

const env = readEnv(process.env);
const server = createServer({
  index: new SearchIndex(passages),
  model: new ClaudeModel(new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }), env.MODEL_ID),
  limiter: new RateLimiter(QUESTIONS_PER_MINUTE, 60_000),
  logError: (error) => console.error(JSON.stringify({ event: 'request_failed', error: String(error) })),
});

server.listen(env.PORT, () => console.info(JSON.stringify({ event: 'server_started', port: env.PORT })));
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => server.close());
