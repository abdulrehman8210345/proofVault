# ProofVault

**Every receipt, warranty and move-in photo, kept as proof.**

ProofVault is a full-stack web application that turns the paperwork you already have into a searchable, verifiable vault. You upload receipts, warranty cards, photos, PDFs and emails. AI reads them, works out warranty and return deadlines, reminds you before they expire, answers questions with citations, and drafts the claim letter when something goes wrong. Nothing is sent until you approve it.

[![CI](https://github.com/abdulrehman8210345/proofVault/actions/workflows/ci.yml/badge.svg)](https://github.com/abdulrehman8210345/proofVault/actions/workflows/ci.yml)

## Contents

- [Features](#features)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Security and reliability](#security-and-reliability)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [Project structure](#project-structure)

## Features

**Documents and items**
- Upload PDFs, images and `.eml` email files directly to object storage using signed URLs.
- Each document is classified, its fields are extracted, and an **item** is created with a warranty end date and return deadline.
- Duplicate uploads are detected by file fingerprint and linked to the existing document.
- Receipts with several products get a separate warranty per product.
- Warranty cards and manuals are linked to the right item automatically, or manually.

**Ask your vault**
- Ask natural-language questions such as "Am I covered?" and get a streamed answer.
- Every answer cites the exact document and page, or says honestly that nothing was found.
- Multiple saved conversations, scoped to everything, one item or one case.

**Reminders and dashboard**
- Email reminders 30, 7 and 1 days before a warranty ends or a return window closes.
- A dashboard of upcoming deadlines, recent documents and open claims.
- Dates follow each user's own time zone.

**Claims**
- An AI agent checks eligibility against your documents and the warranty terms.
- If it is unsure, it asks you a clarifying question.
- It drafts a letter, critiques its own draft, then **waits for your approval**.
- After approval it renders a PDF, emails it, and stores the sent letter as a document.

**Rental deposit cases**
- Create a case with rooms, upload the lease and move-in and move-out photos.
- AI compares the photos and lists findings; you confirm or reject each one.
- Confirmed findings feed a deposit-dispute letter.

**Evidence and trust**
- An append-only evidence timeline records every upload and action in a per-user hash chain.
- One click verifies that nothing was altered.
- Evidence reports for an item or a case can be downloaded as a PDF.

**Billing and account**
- Free tier with limits, plus a one-off paid pack through Stripe Checkout.
- Credits are tracked in a ledger; unused claim credits are refunded when a claim is cancelled or fails.
- Export all your data as a ZIP, or delete your account.

## How it works

```
Browser ──signed upload──▶ Object storage (S3-compatible)
   │
   ▼
Next.js ──events──▶ Inngest ──durable steps──▶ AI pipeline
   │                                            extract · chunk · embed · grade · answer
   ▼                                            │
PostgreSQL + pgvector ◀─────────────────────────┘
documents · chunks · items · claims · evidence chain
```

1. A file is uploaded straight from the browser to storage, then verified server side (type, size, hash).
2. An Inngest function processes it: text extraction, classification, field extraction, chunking and embeddings.
3. Chunks are stored with vectors and a full-text index for hybrid search.
4. Questions run through retrieval, a relevance grader, answer generation and a groundedness check.
5. Claims run as a LangGraph graph that can pause for human input and resume.

## Tech stack

| Area | Tools |
|---|---|
| Framework | Next.js 16 (App Router, Cache Components), React 19, TypeScript |
| UI | Tailwind CSS 4, shadcn/ui, Radix, Motion |
| State and forms | TanStack Query, Zustand, React Hook Form, Zod, nuqs |
| Database | PostgreSQL with pgvector, Prisma 7 |
| Auth | Auth.js v5 (Google, JWT sessions) |
| AI | LangChain, LangGraph, Google Gemini, Groq |
| Background jobs | Inngest |
| Storage | S3-compatible object storage |
| Payments | Stripe |
| Email | Resend, React Email |
| PDF | React PDF |
| Observability | Sentry, Pino structured logging |
| Rate limiting | Upstash Redis |
| Tooling | pnpm, ESLint, Docker, GitHub Actions |

## Architecture

**Layers.** Each feature follows Route → Service → Repository. Route handlers only validate input and shape the response; services hold business rules; repositories are the only code that talks to the database.

**Validated edges.** Every request body is parsed with Zod, environment variables are validated at start-up, and all model output is parsed into typed schemas.

**Hybrid retrieval (RAG).** Vector similarity and keyword search are combined with reciprocal rank fusion. Passages are graded for relevance, and the final answer is checked for groundedness before it is shown.

**Agents with LangGraph.** The claim workflow is a graph of nodes: load context, compute facts, retrieve terms, check eligibility, ask the user, draft, critique, human approval and finalize. State is checkpointed in Postgres, so a claim can wait days for an answer and resume.

**Multi-provider AI.** Calls go to Gemini first and fall back to Groq. Prompts are versioned, and every call is recorded with provider, model, tokens, latency and status for the in-app usage view.

**Durable jobs.** Document processing, claims, reminders, exports and integrity checks run as retryable Inngest functions with idempotency keys.

**Tamper-evident log.** The evidence table is protected by database triggers that block updates, deletes and truncation. Each event stores the hash of the previous one, so any edit breaks the chain and is detected by verification.

## Security and reliability

- Ownership checks on every resource; all queries are scoped to the signed-in user.
- Signed, short-lived upload and download URLs; file types are checked by content, not by extension.
- Content Security Policy and other security headers.
- Rate limiting on expensive routes.
- Stripe webhooks verified by signature and processed idempotently.
- AI and user text is rendered as plain text, never as HTML.
- Errors are reported to Sentry with a correlation ID, without personal data.
- Personal data export and account deletion with a grace period.

## Getting started

**Requirements:** Node.js 22 or newer, pnpm, Docker, and accounts or keys for the services listed in `.env.example`.

```bash
pnpm install
docker compose up -d            # PostgreSQL with pgvector on port 5433
cp .env.example .env.local      # fill in the values
pnpm db:deploy                  # apply database migrations
pnpm dev                        # http://localhost:3000
```

Start the Inngest dev server in a second terminal so background jobs run:

```bash
npx inngest-cli@latest dev -u http://localhost:3000/api/inngest
```

To test payments locally, forward Stripe webhooks with the Stripe CLI:

```bash
stripe listen \
  --events checkout.session.completed,checkout.session.async_payment_failed,charge.refunded \
  --forward-to localhost:3000/api/webhooks/stripe
```

### Testing payments

Payments run in Stripe test mode, so no real money moves. At checkout use:

| Field | Value |
|---|---|
| Card number | `4242 4242 4242 4242` |
| Expiry | any future date |
| CVC | any 3 digits |
| Name and postcode | anything |

Make sure the `stripe listen` command above is running so the purchase is confirmed and credits are applied.

## Environment variables

All variables are documented in [`.env.example`](.env.example) and validated at start-up in `src/env.ts`. The main groups are:

| Group | Purpose |
|---|---|
| App and auth | Public URL, Auth.js secret, Google OAuth credentials |
| Database | Pooled connection for the app, direct connection for migrations |
| Storage | S3-compatible endpoint, bucket and credentials |
| AI | Gemini and Groq keys and model names |
| Payments | Stripe key, price ID and webhook secret |
| Email | Resend key and sender address |
| Jobs | Inngest event and signing keys |
| Monitoring | Sentry DSNs, Upstash Redis credentials |

## Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start the development server |
| `pnpm build` | Generate the Prisma client and build for production |
| `pnpm start` | Run the production build |
| `pnpm lint` | Run ESLint |
| `pnpm typecheck` | Generate route types and run the TypeScript compiler |
| `pnpm db:generate` | Generate the Prisma client |
| `pnpm db:validate` | Validate the Prisma schema |
| `pnpm db:deploy` | Apply pending database migrations |

## Project structure

```
src/
  app/              Pages and API routes
  components/       UI components by feature
  lib/              Shared helpers and validators
  server/
    modules/        Feature logic: items, documents, claims, cases, billing, evidence, ...
    ai/             Prompts, chains, LangGraph graphs, retrieval, guardrails
    inngest/        Background job functions
    integrations/   Storage, email, Stripe and other external clients
    security/       Rate limiting and request protection
prisma/             Schema and migrations
scripts/            Maintenance scripts
Dockerfile          Production image
.github/workflows/  CI and database migration workflows
```
