# Cited answers

A question-answering service (RAG) that shows its sources. Ask about the rules of a fictional night railway, and every statement in the answer comes with a highlighted quote.

Pet project. The railway and its rules are made up.

## How it works

1. **Split.** Each document is cut into passages, one per heading.
2. **Search.** BM25 ranks the passages by the words they share with the question and keeps the best three. If nothing matches, the model is not called.
3. **Draft.** The model gets the question and those passages, and returns claims as structured data: a statement, the id of a passage and an exact quote.
4. **Check.** The answer of a model is untrusted input. A claim is removed when its passage was not shown to the model, when the quote is not in that passage, or when a number in the claim is missing from the quote.
5. **Answer or admit.** If no claim survives, the service says that the rules do not cover the question.

Turn on "Let the model make things up" in the demo to see step 4 at work.

## What the check does not do

It proves that the quote is real and the numbers match. It does not prove that the statement follows from the quote: "Dogs need a muzzle" with a real quote about cats would pass. Search works by words, so a question that uses none of the words in the documents needs a synonym or an embedding index.

## Run

The demo needs no key. It uses `QuotingModel`, a stand-in that only picks sentences.

```sh
npm install
npm run dev
npm test
```

The server calls Claude. Copy `.env.example` to `.env`, add a key from [platform.claude.com](https://platform.claude.com), then:

```sh
npm start
curl localhost:8787/api/answer -d '{"question":"Can I bring my bike?"}'
```

The server limits the size of a question and the number of questions per minute. The limiter counts by network address, so behind a proxy it has to read the address that the proxy passes on.

To use your own documents, replace `src/knowledge/documents.ts`.

## Stack

TypeScript, Node.js, Claude API, Zod, Vite, Vitest
