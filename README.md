# reviewiro

Reviewiro: privacy-safe Google review replies for local businesses, approved in one tap. Next.js, Supabase, TypeScript monorepo.

## Layout

| Path | What it is |
|---|---|
| `apps/web` | Next.js app (marketing and app), deployed on Vercel |
| `packages/core` | Rule packs and `checkReply()`, draft prompts, approval tokens, encryption |
| `packages/google` | Google Business Profile client |
| `packages/email` | Resend sender and email templates |
| `packages/db` | TypeScript types for the database |
| `supabase/migrations` | Database schema with row-level security |

Every reply, from the AI or a person, must pass `checkReply()` from `@reviewiro/core` before posting.

## Getting started

Requires Node 22+.

```sh
npm install
cp .env.example apps/web/.env.local   # fill in values; never commit them
npm run dev        # starts apps/web on http://localhost:3000
npm run dev:fake -w @reviewiro/web   # same, with a stand-in Supabase: try sign-in and onboarding with no project
npm test           # runs package tests
npm run typecheck
npm run test:db    # database tests on a throwaway local Postgres (needs Postgres 15+)
npm run build
```
