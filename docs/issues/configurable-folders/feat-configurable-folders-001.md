Status: ready-for-agent

## Parent

docs/prd/configurable-folders.md

## What to build

Add two new optional environment variables to `src/config.ts` and expose them via a new `FOLDERS` object in `EMAIL_CONFIG`:

- `MAIL_OUTBOX_FOLDER` → Default `INBOX.emas-outbox`
- `MAIL_DELETED_FOLDER` → Default `INBOX.emas-deleted`

Use the existing `getOptionalEnvVar` helper (same pattern as `EMAIL_ADDRESS`).

New config structure:

```typescript
FOLDERS: {
  outbox: string;
  deleted: string;
}
```

## Acceptance criteria
- [x] `MAIL_OUTBOX_FOLDER` env var read with default `INBOX.emas-outbox`
- [x] `MAIL_DELETED_FOLDER` env var read with default `INBOX.emas-deleted`
- [x] `EMAIL_CONFIG.FOLDERS` object exported with `outbox` and `deleted` properties
- [x] Both env vars are optional — server starts without them using defaults
- [x] Config follows existing patterns (no new helper functions needed)

## Blocked by

None — can start immediately
