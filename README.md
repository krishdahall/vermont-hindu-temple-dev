# Vermont Hindu Temple · भर्मन्ट हिन्दू मन्दिर

**A bilingual community website and staff portal built for the Greater Burlington area of Vermont.**

[Public experience](#public-experience) · [Staff portal](#staff--permissions) · [Local setup](#local-setup) · [Security](SECURITY.md)

![Illustrated Vermont mountains at sunset with a temple and a lit diya](public/temple-vermont-hero.png)

I built this project as a volunteer so families can find temple information in English or Nepali and temple staff can keep both versions current without editing code.

## Public experience

Visitors can check worship times and special dates, browse celebrations, read announcements, and request a pooja. Switching languages keeps visitors on the same page. Online donations are marked **coming soon**.

## Engineering highlights

- **Bilingual publishing.** Staff can draft Nepali translations with Gemini, revise individual fields, and save both languages together. Private pooja requests stay out of the translation workflow.
- **Editorial review.** A volunteer can propose a change to a published event while the original stays live. A publisher reviews the proposal before applying it.
- **Access control.** Section permissions govern navigation, server actions, database policies, and media uploads. An activity log records who changed what and when.
- **Community insights.** A staff dashboard tracks visits and selected interactions, including language changes, gallery opens, and service request links. Tracking is limited to the configured production origin.

**Designed and developed by [Krish Dahal](https://github.com/krishdahall)**

## Architecture

| Area | Technology |
| --- | --- |
| Web application | Next.js 16 App Router, React 19, TypeScript, Tailwind CSS |
| Database and authentication | Supabase Postgres, Auth, RLS |
| Payments | Stripe Checkout and signed webhooks (deferred) |
| Transactional email | Resend |
| Hosting target | Vercel |

The browser never receives Supabase secret keys, Stripe secret keys, Resend credentials, or the Gemini API key. Public mutations enter through validated same-origin route handlers. Stripe alone handles card details.

## Local setup

Requirements: Node.js 24+, npm, Docker Desktop for the local Supabase stack, and Git.

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Copy `.env.example` to `.env.local`. Keep unused variables commented out. The public UI runs without external credentials. Never commit `.env.local`.

3. Start the website:

   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000/en` or `http://localhost:3000/ne`. The admin preview is at `http://localhost:3000/admin` while Supabase is not configured.

5. To use a local database, start Docker Desktop and run:

   ```bash
   npx supabase start
   npx supabase db reset
   ```

   Copy the local URL, publishable key, and secret key printed by Supabase into `.env.local`.

## First admin owner

Existing installations retain their original owner. For a fresh installation, create the first Auth user before the staff migrations or reserve their email using the service-only `reserve_staff_email` function immediately before creating the Auth account. The database rejects registrations without a short-lived reservation.

Public registration is disabled. After creating or inviting the first user in Supabase Auth, add the matching user ID with the SQL editor:

```sql
insert into public.admin_profiles (user_id, display_name, role, preset, must_change)
values ('AUTH_USER_UUID', 'Temple Owner', 'owner', 'Owner', false);
```

Set `ADMIN_LOGIN_USERNAME` and `ADMIN_LOGIN_EMAIL` as server-only environment variables. The username is mapped to the Supabase owner email on the server; the password remains managed by Supabase Auth. Every protected admin page verifies the authenticated user and active database role, and RLS independently checks that role.

Use a unique strong password and rotate it from Supabase after any suspected disclosure. Keep recovery credentials outside the website.

## Staff & Permissions

Use `/admin/users` for individual accounts. Each preset includes the dashboard and analytics by default.

| Preset | Default access |
| --- | --- |
| Viewer | Dashboard and analytics |
| Editor | Viewer plus schedules, events, announcements, services, gallery, publishing and archiving |
| Admin | Editor plus team, settings, requests and deletion |
| Trusted Admin | Admin plus activity history and lower account management |
| Owner | Full control including appointing trusted administrators and transferring ownership |

Choose a preset before changing individual checkboxes. Trusted administrators can manage only lower accounts whose permissions they hold. Changing permissions requires a new login. Expiration runs through the selected UTC day. Suspend for a break or deactivate to retain a former colleague's history.

Without publishing access, saves create separate proposals at `/admin/drafts`. A publisher with the corresponding section permission can review and apply the submitted values or discard a proposal. Review visibility and any more recent changes first. Applying a proposal replaces the current values. Search the most recent 1,000 actions at `/admin/logs`.

## Stripe test setup (optional, deferred)

1. Create or connect a Stripe sandbox and add `STRIPE_SECRET_KEY` to `.env.local`.
2. Forward test webhooks:

   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```

3. Add the returned `whsec_...` value as `STRIPE_WEBHOOK_SECRET`.
4. Use Stripe test cards only. Never place card data in source, logs, or tests.

The donation endpoint validates amounts server-side and applies fail-closed per-client and global Checkout limits through Supabase. On Vercel, the limiter uses the platform-owned `x-vercel-forwarded-for` address; other production hosts must implement and test an equivalent trusted-proxy contract. The webhook reads the raw request body, verifies the Stripe signature, deduplicates events, and stores payment metadata without card numbers.

## Resend setup

Create a Resend account, verify the temple's sending domain, and configure `RESEND_API_KEY`, `EMAIL_FROM`, and `ADMIN_NOTIFICATION_EMAIL`. Until a domain is verified, use Resend's testing sender only. Configure the same verified SMTP provider in Supabase before relying on password recovery.

## Nepali translation assistant

The bilingual admin editors can generate editable Nepali drafts from English public website copy. Create a Gemini API key in Google AI Studio and set `GEMINI_API_KEY` in `.env.local` and the corresponding server-only Vercel environment variable. `GEMINI_TRANSLATION_MODEL` is optional and defaults to `gemini-3.5-flash-lite`.

Translation is deliberately separate from saving: generated text remains an unsaved form draft until an administrator reviews it and submits the normal content form. Bulk generation fills only empty Nepali fields, while replacing existing Nepali text requires an explicit confirmation. The feature is not available in the pooja-request inbox, so applicant details and private comments are never sent to the translation provider. Do not expose the Gemini key through a `NEXT_PUBLIC_` variable.

## Validation and security checks

```bash
npm run lint
npm run typecheck
npm run test
npm run secretlint
npm run build
```

`npm run check` runs the full sequence. Husky runs secret scanning and type checking before commits. GitHub Actions repeat validation and run Gitleaks on every push and pull request.

Database changes belong in timestamped files created with `npx supabase migration new <name>`. Enable RLS and set explicit grants on every exposed table. Run `npx supabase test db` and database advisors before applying changes to a hosted project.

The `temple-media` public Storage bucket is created by migration with a 6 MB limit and a JPEG/PNG/WebP allowlist. Public URLs are intentional for published website media; upload, replacement, and deletion remain restricted to staff with the relevant section and publishing permissions, plus delete permission for removal through Storage RLS. Gallery photos are organized into publishable collections so a celebration can hold several images without overwhelming the public page. Use the admin Gallery and Our Team editors instead of modifying `storage.objects` directly.

## Deployment checklist

1. Replace every item labelled sample or pending with temple-approved information in both languages.
2. Create separate Supabase development and production projects; apply migrations through CI or `supabase db push` after review.
3. Add environment variables separately to Vercel Development, Preview, and Production. Never connect preview deployments to production data.
4. Verify email delivery and staff password resets. Leave payment credentials unset until donations are approved.
5. Test each role, public request throttling, draft visibility, CSP/security headers, keyboard navigation, and 200% zoom.
6. Confirm the selected hosting plans permit the temple's real production use. Free tiers are intended for development in this project.

## Data handling

Pooja requests collect only contact details, requested service, date, notes, locale, and consent. The migration schedules a private daily Supabase Cron cleanup for completed or cancelled requests older than 12 months; monitor that job in production. Donor card details never reach this application. See [SECURITY.md](SECURITY.md) for reporting and operational expectations.

## Generated artwork

`public/temple-vermont-hero.png` is an original AI-generated editorial illustration. It is intentionally non-photographic and does not depict the real temple building.
