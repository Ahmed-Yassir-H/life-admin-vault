# Life Admin Vault

A full stack web app that helps people and families keep track of important documents, expiry dates and subscriptions, with email reminders before anything runs out.

> Work in progress. The full README (screenshots, architecture and security notes, deployment guide) arrives in the final phase.

## Tech stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS · shadcn/ui · Supabase (Postgres, Auth, Storage) · Zod · React Hook Form · Vitest

## Run locally

Requirements: Node 22 and Docker Desktop (for the local Supabase stack).

```bash
npm install
npm run db:start          # starts Supabase locally in Docker
cp .env.example .env.local # then paste the URL and keys printed by db:start
npm run dev
```

Open http://localhost:3000. Emails sent locally (sign up confirmation, password reset) appear in Mailpit at http://127.0.0.1:54324.

## Scripts

| Script                         | What it does                                |
| ------------------------------ | ------------------------------------------- |
| `npm run dev`                  | Start the dev server                        |
| `npm run check`                | Lint, typecheck and run unit tests          |
| `npm run db:start` / `db:stop` | Start or stop local Supabase                |
| `npm run db:reset`             | Recreate the local database from migrations |
| `npm run db:types`             | Generate TypeScript types from the database |
