# Security policy

## Reporting a vulnerability

Do not open a public issue for a suspected vulnerability or exposed credential. Contact the repository owner privately with:

- the affected route or component;
- reproduction steps and expected impact;
- whether any real personal or payment-related data may be involved; and
- a safe proof of concept that avoids accessing other people's data.

The maintainer should acknowledge reports within three business days, validate severity, rotate any affected credential immediately, and coordinate disclosure after a fix is available.

## Security boundaries

- Supabase secret keys, Stripe secret keys, webhook secrets, Resend keys, Gemini API keys, and rate-limit keys are server-only.
- Supabase RLS is required on every exposed table. Application checks do not replace database authorization.
- Admin access requires Supabase password authentication and an active database role. This deployment intentionally uses password-only access; use a unique strong password and rotate it immediately if it may have been disclosed.
- Translation requests require an authorized admin session, accept only bounded public editorial fields, and are rate-limited. Never extend translation to applicant messages, contact details, credentials, or other private content.
- Card data is accepted only by Stripe-hosted Checkout.
- Rich content must remain structured and rendered through allowlisted components; do not add `dangerouslySetInnerHTML`.
- Logs must not contain passwords, tokens, request notes, donor email addresses, or full form payloads.

## Supported versions

Only the latest `main` branch is supported before the first tagged release. Security updates should be applied promptly through Dependabot or a reviewed manual upgrade.

## Operational response

For a suspected credential leak: revoke or rotate the credential first, inspect provider audit logs, invalidate affected sessions, review Git history, and only then restore service. Deleting a secret from the current branch does not remove it from history.

## Staff lifecycle

Supabase Auth inserts require a single-use server reservation, valid for two minutes. Also disable public signups in the Supabase dashboard for defense in depth. Only staff profiles issued by authorized managers receive access. The original login mapping stays server-side. Additional accounts use generated internal Auth identifiers and individual usernames. Share the temporary password privately once. First login and resets require a new password before protected access. Rotate credentials after any exposure.

The server checks the live profile and session on protected requests. RLS checks section and publishing rights independently. Account edits, suspension, reactivation and reset invalidate earlier sessions for protected work. Staff changes run through a server-only database function. Only the owner can transfer to an active trusted administrator who completed onboarding. Transfer demotes the previous owner and requires fresh logins. Never distribute Supabase service credentials.

Private proposals use a separate table and private bucket. Preview links expire after five minutes. Published media uses a public bucket, so hiding an entry does not revoke an existing public URL. Activity history records actors, actions, target identifiers and timestamps without form bodies or passwords.
