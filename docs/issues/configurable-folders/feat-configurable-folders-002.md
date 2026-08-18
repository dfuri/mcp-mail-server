Status: ready-for-agent

## Parent

docs/prd/configurable-folders.md

## What to build

Replace the two hardcoded folder name strings in `src/mail-mcp-server.ts` with `EMAIL_CONFIG.FOLDERS.outbox` and `EMAIL_CONFIG.FOLDERS.deleted`. Update the corresponding test assertions in `test/core.test.ts` to match the new defaults.

### Changes in `src/mail-mcp-server.ts`

- `saveToOutbox()` (line 724): Replace `'emas-outbox'` with `EMAIL_CONFIG.FOLDERS.outbox`
- `handleDeleteMessage()` (line 376): Replace `'emas-deleted'` with `EMAIL_CONFIG.FOLDERS.deleted`

### Changes in `test/core.test.ts`

- Line 1659: `assert.equal(targetMailbox, 'emas-deleted')` → `assert.equal(targetMailbox, 'INBOX.emas-deleted')`
- Line 1673: `assert.equal(result.targetMailbox, 'emas-deleted')` → `assert.equal(result.targetMailbox, 'INBOX.emas-deleted')`

## Acceptance criteria
- [x] `saveToOutbox()` uses `EMAIL_CONFIG.FOLDERS.outbox` instead of hardcoded `'emas-outbox'`
- [x] `handleDeleteMessage()` uses `EMAIL_CONFIG.FOLDERS.deleted` instead of hardcoded `'emas-deleted'`
- [x] Test assertions updated to expect `'INBOX.emas-deleted'` as the default deleted folder
- [x] All existing tests pass (`npm test`)
- [x] Build succeeds (`npm run build`)

## Blocked by

- `feat-configurable-folders-001`
