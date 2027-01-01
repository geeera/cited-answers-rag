import { createServer as createHttpServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { z } from 'zod';
import { type AnswerDependencies, answerQuestion } from '../answer/answer-question';
import { ModelError } from '../model/language-model';
import type { RateLimiter } from './rate-limiter';

const MAX_BODY_BYTES = 4_096;
const requestSchema = z.object({ question: z.string().trim().min(3).max(300) }).strict();

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, 'The question is too long');
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'The body must be valid JSON');
  }
}

function send(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  response.end(JSON.stringify(body));
}

export interface ServerOptions extends AnswerDependencies {
  readonly limiter: RateLimiter;
  readonly logError: (error: unknown) => void;
}

/** POST /api/answer with { "question": "..." }. Put it behind a proxy that terminates TLS. */
export function createServer({ limiter, logError, ...dependencies }: ServerOptions): Server {
  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    if (request.url !== '/api/answer') throw new HttpError(404, 'Not found');
    if (request.method !== 'POST') throw new HttpError(405, 'Use POST');
    if (!limiter.tryAcquire(request.socket.remoteAddress ?? 'unknown')) throw new HttpError(429, 'Too many questions, try again in a minute');
    const body = requestSchema.safeParse(await readJson(request));
    if (!body.success) throw new HttpError(400, 'Send a question of 3 to 300 characters');
    // A visitor who closes the page should not keep a paid request running.
    const abort = new AbortController();
    response.once('close', () => abort.abort());
    send(response, 200, await answerQuestion(body.data.question, dependencies, abort.signal));
  }

  return createHttpServer(async (request, response) => {
    try {
      await handle(request, response);
    } catch (error) {
      if (response.destroyed) return;
      if (error instanceof HttpError) return send(response, error.status, { error: error.message });
      logError(error);
      if (error instanceof ModelError) return send(response, 502, { error: 'The answer service is unavailable, try again later' });
      send(response, 500, { error: 'Something went wrong' });
    }
  });
}
