# Life Admin Vault

A full stack web app that keeps a family's important documents, expiry dates and subscriptions in one private place, and emails a reminder before anything runs out.

Passports, driving licences, insurance, MOT, warranties, streaming plans, the gym: everything with a date you should not miss, for you, your partner and your children.

**Try it without signing up:** open the live site and click **Try the demo**. You get a shared sample family, "The Taylors", that resets every night.

![Dashboard with expiry tiles, a needs attention list and a 90 day timeline](docs/screenshots/dashboard.png)

| Documents                                                                                | Subscriptions                                                                                  |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| ![Document list with search and filters](docs/screenshots/documents.png)                 | ![Monthly and yearly totals with a cost by category chart](docs/screenshots/subscriptions.png) |
| **Household and roles**                                                                  | **Settings, reminders and your data**                                                          |
| ![Members with roles, dependents and household settings](docs/screenshots/household.png) | ![Reminder timing, outbox, export and account deletion](docs/screenshots/settings.png)         |

<p align="center">
  <img src="docs/screenshots/mobile-dashboard.png" alt="Dashboard on a phone" width="260">
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-documents.png" alt="Documents on a phone" width="260">
</p>

## Features

- **Documents tracker** with clear status badges: valid, expiring soon, expired, no expiry.
- **Only the last 4 digits** of any document number are ever stored.
- **Private photos** of documents, compressed in the browser and shown through links that expire after 60 seconds.
- **Smart scan:** take a photo and the expiry date, name, number and country are read on your own device with Tesseract.js. No image goes to an AI service.
- **Subscriptions** with monthly and yearly totals per currency, a cost by category chart, and renewal dates that roll forward by themselves.
- **Email reminders** from a daily job. You choose when (for example 90, 30 and 7 days before), and every reminder is sent exactly once.
- **Households** with roles (owner, admin, member, viewer), email invites, ownership transfer, and dependents such as children who have no login.
- **Dashboard** with a 90 day timeline, a needs attention list and a getting started checklist.
- **Search and filters** on documents and subscriptions, kept in the URL so a filtered view can be bookmarked.
- **Your data:** download everything as JSON, or documents and subscriptions as CSV, and delete your account.
- **One click demo** that needs no password and resets nightly.

## Built with

Everything runs on free tiers. No paid APIs and no paid AI.

| Area           | Choice                                                                                |
| -------------- | ------------------------------------------------------------------------------------- |
| App            | Next.js 16 (App Router, Server Actions), React 19, TypeScript                         |
| UI             | Tailwind CSS 4, shadcn/ui, Lucide icons                                               |
| Data           | Supabase: Postgres with Row Level Security, Auth, Storage                             |
| Validation     | Zod (on the client and again on the server), React Hook Form                          |
| Email          | A dedicated Gmail account over SMTP (or Resend with your own domain), Mailpit locally |
| Scheduled jobs | Vercel Cron                                                                           |
| OCR            | Tesseract.js in the browser, served from this site                                    |
| Tests          | Vitest, pgTAP, GitHub Actions                                                         |
| Hosting        | Vercel                                                                                |

## How it fits together

```mermaid
flowchart LR
  Browser["Browser<br/>React, OCR, photo compression"]
  subgraph Vercel
    Proxy["proxy.ts<br/>CSP nonce, session refresh"]
    App["Server Components<br/>and Server Actions"]
    Cron["Cron routes<br/>reminders 07:00, demo reset 03:00"]
  end
  subgraph Supabase
    Auth["Auth"]
    DB[("Postgres<br/>RLS on every table")]
    Storage[("Private bucket<br/>document photos")]
  end
  Mail["Gmail SMTP<br/>or Resend"]

  Browser --> Proxy --> App
  App -- "user's session, RLS applies" --> DB
  App --> Auth
  Browser -- "direct upload, storage policies" --> Storage
  Cron -- "secret key, server only" --> DB
  Cron --> Mail
```

Pages read data in Server Components with the signed in user's session, so Postgres Row Level Security decides what each person can see. Only the two cron routes and a few audited server actions use the secret key, and that key never reaches the browser.

```text
src/
  app/            routes: (marketing), (auth), (app) for signed in pages, api/ for cron and exports
  features/       one folder per feature: schema, actions, queries, components
  lib/domain/     pure, unit tested logic: dates, status, money, renewals, reminders, timeline
  lib/security/   CSP and cron secret checks
  components/     shared UI
supabase/
  migrations/     schema, RLS helpers, policies, storage rules, triggers, functions
  tests/database/ pgTAP tests for access rules and functions
```

## Security

The data is personal, so security is part of the design rather than a layer on top.

**Database**

- **Row Level Security on every table.** Policies call small helper functions (in a private schema, with an empty search path) such as "households where I am at least a member". Viewers can read but not write, and only owners can delete a household.
- **Column level grants:** users cannot write columns like `created_by`, and triggers fill them from the session so nobody can pretend someone else made a row. Rows can never move to another household.
- **Storage policies match the table rules:** a photo path starts with its household and document, and access is checked against them.
- **84 pgTAP tests** sign in as different users and check what each one can and cannot see or change.

**Application**

- A **strict Content Security Policy with a fresh nonce per request**. No inline script runs without it.
- **Every input is validated with Zod on the server**, even when the browser already checked it.
- **Uploads are verified after the fact:** the server reads the file's first bytes (magic bytes) and its size, and deletes anything that is not a real JPEG, PNG or WebP. SVG and HTML are never accepted.
- **Photos never get public URLs**, only signed links that expire after 60 seconds.
- **Invites** use 32 random bytes shown once. Only a SHA256 hash is stored, links work for the invited email only, expire after 7 days, and are rate limited in the database.
- **Cron routes** require a secret, compared in constant time.
- **Unsubscribe links** are signed with HMAC and need a click to confirm, so email scanners cannot unsubscribe anyone. One click unsubscribe headers are included for Gmail and Outlook.
- **CSV exports** guard against formula injection and include a byte order mark so Excel shows accents correctly.

**The shared demo**

Everyone who clicks "Try the demo" shares one account, which brings its own risks:

- **No password exists.** The server creates a one time sign in token and uses it at once, so there is nothing to leak or change.
- **The account is marked as a demo by the server** (in `app_metadata`, which users cannot edit). The nightly reset refuses to delete any account without that mark, even if `DEMO_EMAIL` were set to a real address by mistake.
- **Locked on the server:** invites, member changes, password changes, account deletion and photo uploads. So a visitor cannot email strangers, lock others out, or show the next visitor an unwanted picture.
- Its addresses use `example.com`, a domain reserved for documentation that can never receive mail.

## Reminders that are sent exactly once

The daily job works out what is due in each person's own time zone and sends one email per person. Each reminder is **claimed in the database before sending** (a unique index plus `ON CONFLICT DO NOTHING`), so two jobs running at the same time cannot both send it. Failed sends are retried up to 3 times, a crashed run is picked up after an hour, and when Resend is used it also gets an idempotency key as a final guard.

Only the smallest reminder offset that has been reached is used. A document added 5 days before it expires gets one "expires in 5 days" email, not three late ones.

## Testing

```bash
npm run check     # lint, typecheck and 158 unit tests
npm run test:db   # 84 pgTAP tests against the local database
```

The date, money, renewal, reminder and timeline rules are pure functions with unit tests, including month end and leap year cases. GitHub Actions runs the unit tests, the build, every migration, the pgTAP tests, the database linter, and a check that the generated TypeScript types match the migrations.

## Run it locally

You need Node 22 and Docker Desktop (for the local Supabase stack).

```bash
npm install
npm run db:start             # starts Supabase in Docker and prints its URL and keys
cp .env.example .env.local   # paste the values printed by db:start
npm run dev
```

Open http://localhost:3000. Emails sent locally appear in Mailpit at http://127.0.0.1:54324.

To fill the demo account, keep the dev server running and run:

```bash
npm run demo:reset
```

To run the daily reminder job by hand:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/reminders
```

## Deploy your own

1. **Supabase:** create a free project, then link it and push the migrations:
   ```bash
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
   In Authentication, set the Site URL to your Vercel address and add `<your-site>/auth/confirm` to the redirect URLs. Copy the email templates from `supabase/templates`.
2. **Email (optional):** the simplest free choice is a new Gmail account just for the app. Turn on 2 Step Verification, create an app password, and set the `SMTP_*` variables below. Gmail allows 500 emails a day. Use the same SMTP details in Supabase (Authentication, Emails, SMTP Settings) so sign up and password reset emails come from it too and are not limited to a few per hour. If you own a domain, Resend works instead (`RESEND_API_KEY`). Free subdomains such as is-a.dev are refused by Resend. Without any of these the app still works and records reminders in the outbox without emailing them.
3. **Vercel:** import the repository and add the environment variables below. The two cron jobs in `vercel.json` are picked up automatically.

| Variable                                                           | Where it is used                                             |
| ------------------------------------------------------------------ | ------------------------------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser and server                                           |
| `SUPABASE_SECRET_KEY`                                              | Server only: cron jobs, demo, account deletion               |
| `NEXT_PUBLIC_SITE_URL`                                             | Links in emails                                              |
| `CRON_SECRET`                                                      | Protects the cron routes (Vercel sends it automatically)     |
| `UNSUBSCRIBE_SECRET`                                               | Signs unsubscribe links                                      |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`             | Sending email through Gmail or another SMTP server           |
| `RESEND_API_KEY`                                                   | Sending email through Resend instead (needs your own domain) |
| `EMAIL_FROM`                                                       | Sender name and address (with Gmail, the Gmail address)      |
| `DEMO_EMAIL`                                                       | Turns on the demo, for example `demo@example.com`            |

Generate secrets with `openssl rand -base64 32`.

## Scripts

| Script                                | What it does                                                                            |
| ------------------------------------- | --------------------------------------------------------------------------------------- |
| `npm run dev`                         | Start the dev server                                                                    |
| `npm run check`                       | Lint, typecheck and unit tests                                                          |
| `npm run test:db`                     | pgTAP database tests                                                                    |
| `npm run db:start`, `npm run db:stop` | Start or stop local Supabase                                                            |
| `npm run db:reset`                    | Rebuild the local database from the migrations                                          |
| `npm run db:types`                    | Regenerate TypeScript types from the database                                           |
| `npm run demo:reset`                  | Rebuild the demo account (refuses a hosted database unless you name it with `--target`) |
| `npm run demo:images`                 | Redraw the two sample document photos                                                   |

## Decisions worth explaining

- **Totals are kept per currency.** Converting would need a paid or rate limited exchange rate API, and a total that changes with the market is confusing. A household picks its main currency, and other currencies are shown beside it.
- **OCR runs in the browser.** It costs nothing, works offline, and the document image never leaves the device unless you choose to save it.
- **Dates are stored as plain dates** and compared as whole days in each person's time zone, so "expires today" means the same thing in London and in Khartoum.
- **Server Components instead of an API layer.** Pages query Postgres directly with the user's own session, which keeps Row Level Security in charge of every read.
- **The timeline is a list, not a chart.** Every row needs a name, a person, a date and a link, and a weekly plan would flood a chart.
