# Supabase

SQL migrations live in `migrations/` and run in filename order.

| File | What it does |
|---|---|
| `20261205000100_core_schema.sql` | Tables, statuses, constraints and the approval-link function |
| `20261205000200_row_level_security.sql` | Grants and row-level security policies |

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

## Tests

`tests/` holds SQL tests for all of the above, including a cross-organization read test for every table. They run on plain Postgres 15+ with no Docker and no Supabase project:

```sh
npm run test:db
```

`tests/local/supabase-stub.sql` stands in for the bits of Supabase the migrations rely on (`auth.users`, `auth.uid()` and the `anon`, `authenticated` and `service_role` roles).

## Types

TypeScript types for these tables are in `packages/db` (`@reviewiro/db`). Regenerate them after changing a migration (see the top of `packages/db/src/database.types.ts`).
