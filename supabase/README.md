# Supabase

SQL migrations live in `migrations/` and run in filename order.

| File | What it does |
|---|---|
| `20261205000100_core_schema.sql` | Tables, statuses, constraints and the approval-link function |
| `20261205000200_row_level_security.sql` | Grants and row-level security policies |
| `20261205000300_onboarding.sql` | `organizations.onboarding_completed_at` and `create_organization()` for sign-up |
| `20261205000600_service_role_grants.sql` | Table access for the server (`service_role`), which new Supabase projects no longer grant by default |
| `20261205000700_waitlist.sql` | The early-access waitlist from the website. Server only |

## Tables

| Table | Holds |
|---|---|
| `organizations` | The business: business type (picks the rule pack), tone, sign-off, phone, plan and billing |
| `members` | Who belongs: role (`owner`, `approver` = can approve, `suggester` = needs approval), alerts, quiet hours |
| `invites` | Open team invites (only a hash of the link is stored) |
| `google_connections` | The connected Google account, with the refresh token encrypted by `@reviewiro/core` |
| `locations` | Google locations. Active ones are synced and billed |
| `reviews` | Google reviews, their status, and the audit of replies that were already there |
| `drafts` | Every reply version with its `checkReply()` result. Never edited: an edit is a new draft |
| `approvals` | A request to approve one draft: pending, approved, sent back or expired |
| `approval_tokens` | Hashes of one-tap approval links. Single use, 24 hours at most |
| `posted_replies` | What was sent to Google and whether it went live or was held |
| `audit_log` | Append-only history of who did what |
| `waitlist` | Early-access sign-ups from the website: email, and optionally business name and type. The browser has no access at all |

`reviews.inbox_tab` works out the inbox tab (`needs_reply`, `replied`, `needs_fix`) from the status, so web and mobile always agree.

## Rules the database enforces

- **The browser only reads.** Signed-in users can `SELECT` rows of their own organizations and nothing else. Every insert, update and delete goes through server routes using the service role.
- **Secrets stay on the server.** The browser can't read the encrypted Google token, invite token hashes or approval tokens.
- **Only owners read the audit log**, and nobody can edit or delete its rows (they go only when the organization is deleted).
- **Rows can't cross organizations.** Composite foreign keys make a child's `org_id` match its parent's.
- **The checker is the guarantee.** A draft that failed `checkReply()` can't be sent for approval or posted, and a posted reply must be exactly the checked draft's text.
- **Approval links** are single use and expire within 24 hours. `consume_approval_token(hash)` marks a link used and returns it, or returns nothing; double taps can't both succeed.
- **One pending approval per review.**
- **Google refresh tokens must be encrypted.** Google's plain token format is refused.

## Sign-in setup (once the project exists)

The app signs people in with Google or a one-time email link (no passwords). In the Supabase dashboard:

1. **Authentication > URL Configuration**: set Site URL to the app's address, and add these redirect URLs:
   `http://localhost:3000/auth/callback`, `https://reviewiro.vercel.app/auth/callback`, and later `https://reviewiro.com/auth/callback` (or `https://app.reviewiro.com/auth/callback`).
2. **Authentication > Sign In / Providers > Google**: turn it on with an OAuth client from Google Cloud (type "Web application"). Its authorized redirect URI is the callback Supabase shows on that screen (`https://<project>.supabase.co/auth/v1/callback`). Sign-in only asks for name and email. The Business Profile permission is asked for later, separately, when connecting Google.
3. **Authentication > Emails**: in both the "Magic link" and "Confirm signup" templates, change the link to:

   ```html
   <a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email">Sign in to Reviewiro</a>
   ```

   This lets an owner ask for a link on a laptop and tap it on their phone. Supabase's default link only works in the browser that asked for it.
4. **Authentication > SMTP**: use Resend, so sign-in emails come from Reviewiro and aren't capped at Supabase's few emails an hour.

`create_organization()` makes the organization and its owner in one step when onboarding starts. Only the server can call it, and calling it twice returns the same organization.

## Tests

`tests/` holds SQL tests for all of the above, including a cross-organization read test for every table. They run on plain Postgres 15+ with no Docker and no Supabase project:

```sh
npm run test:db
```

`tests/local/supabase-stub.sql` stands in for the bits of Supabase the migrations rely on (`auth.users`, `auth.uid()` and the `anon`, `authenticated` and `service_role` roles).

## Types

TypeScript types for these tables are in `packages/db` (`@reviewiro/db`). Regenerate them after changing a migration (see the top of `packages/db/src/database.types.ts`).
