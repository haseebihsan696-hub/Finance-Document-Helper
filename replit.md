# Finance AI Assistant

A multimodal AI assistant for finance and operations teams. Upload credit card statements, invoices, receipts, or expense reports — the AI extracts structured fields and lets you ask natural-language questions to understand any charge.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/finance-ai run dev` — run the frontend (port 18304)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `GROQ_API_KEY` — Groq API key for vision LLM (free at console.groq.com)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- LLM: Groq (meta-llama/llama-4-scout-17b-16e-instruct) via groq-sdk
- File uploads: multer (images + PDFs up to 10MB)
- Frontend: React + Vite + TailwindCSS + shadcn/ui + wouter

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/documents.ts` — documents table schema
- `lib/db/src/schema/messages.ts` — messages (chat history) table schema
- `artifacts/api-server/src/lib/groq.ts` — Groq vision LLM client + extraction logic
- `artifacts/api-server/src/routes/documents.ts` — document CRUD, upload, SSE chat
- `artifacts/api-server/src/routes/analytics.ts` — analytics summary + activity feed
- `artifacts/api-server/uploads/` — uploaded document files (persisted on disk)
- `artifacts/finance-ai/src/` — React frontend

## Architecture decisions

- File uploads are handled with multer directly (not via OpenAPI codegen) because multipart schemas with `File`/`Blob` types don't compile in Node.js lib targets.
- AI responses stream via SSE (`text/event-stream`) — the frontend does a raw `fetch` with `ReadableStream` instead of using the generated React Query mutation hook.
- Document extraction runs async after the upload response is sent (non-blocking) — the document status transitions from `pending` → `analyzed` or `error`.
- Groq's `meta-llama/llama-4-scout-17b-16e-instruct` is used for both extraction (vision) and Q&A (streaming text).
- All prior conversation turns are passed as context on each Q&A call for multi-turn coherence.

## Product

- **Workspace**: Upload a financial document, see extracted fields (vendor, total, tax, date, line items), and chat with the document in real time via streaming AI.
- **History**: Browse all previously uploaded documents with their metadata.
- **Analytics**: Summary stats (total documents, questions, document types), recent activity feed.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After changing `lib/db/src/schema/`, run `pnpm run typecheck:libs` before checking artifact packages — stale lib declarations cause TS2305 errors.
- After changing `lib/api-spec/openapi.yaml`, always re-run codegen before using new types.
- The `DocumentUpload` schema was removed from OpenAPI because `File`/`Blob` types are browser-only and break the Node.js typecheck step.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
