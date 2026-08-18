Status: ready-for-agent

## Parent

docs/prd/dedup-processed-flag.md

## What to build

Create the `MessageDedupStore` class that wraps a SQLite database for tracking which emails have been retrieved. Add `MCP_MAIL_DATA` as a required environment variable in `config.ts` so the store knows where to create the `dedup.db` file.

The store exposes a single method `markProcessed(messageId): boolean`:
- **First call** with a given `messageId` → INSERT row with `access_count=1`, return `false`
- **Subsequent calls** → UPDATE `access_count += 1`, return `true`
- No database writes for messages without a Message-ID header

Install `better-sqlite3` as a new production dependency.

Schema:

```sql
CREATE TABLE IF NOT EXISTS processed_messages (
  message_id TEXT PRIMARY KEY,
  first_accessed_at TEXT NOT NULL,
  access_count INTEGER NOT NULL DEFAULT 1
);
```

## Acceptance criteria
- [x] `better-sqlite3` added to `package.json` dependencies, `@types/better-sqlite3` to devDependencies
- [x] `src/config.ts` exports `MCP_MAIL_DATA` as a required env var (falls through `getRequiredEnvVar`)
- [x] `src/message-dedup-store.ts` exports `MessageDedupStore` class
- [x] `MessageDedupStore` opens/creates SQLite DB at `path.join(MCP_MAIL_DATA, 'dedup.db')` with WAL journal mode
- [x] `MessageDedupStore` creates the `processed_messages` table on init if not present
- [x] `markProcessed()` returns `false` on first call with a new `messageId`
- [x] `markProcessed()` returns `true` on subsequent calls with the same `messageId`
- [x] `close()` closes the database connection gracefully
- [x] Unit tests cover all return-value cases and the no-messageId skip case

## Blocked by

None — can start immediately
