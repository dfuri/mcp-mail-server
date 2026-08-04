Status: ready-for-agent

## Parent

docs/prd/dedup-processed-flag.md

## What to build

Integrate `MessageDedupStore` into the `MailMCPServer` so that every successful `get_message` / `get_messages` call records the retrieved email's `messageId` in the dedup store. Add a `processed?: boolean` field to the `EmailMessage` interface that reflects whether the message has been seen before.

When a message is retrieved:
- Has `messageId` + **first access** → `processed: false` in the response JSON
- Has `messageId` + **repeat access** → `processed: true` in the response JSON
- No `messageId` → `processed` field is absent from the response

## Acceptance criteria

- [ ] `processed?: boolean` added to `EmailMessage` interface in `src/imap-client.ts`
- [ ] `MailMCPServer` creates `MessageDedupStore` in constructor using `MCP_MAIL_DATA`
- [ ] `MailMCPServer.shutdown()` calls `dedupStore.close()`
- [ ] `handleGetMessage` calls `markProcessed` after fetching and sets `processed` on the message
- [ ] `handleGetMessages` calls `markProcessed` for each message after fetching and sets `processed` per message
- [ ] `processed` is included in the serialized JSON response
- [ ] Messages without `messageId` do NOT get a `processed` field
- [ ] Handler tests verify `processed` flag behavior for `handleGetMessage` (single + repeat call)
- [ ] Handler tests verify `processed` flag behavior for `handleGetMessages` (mixed known/unknown messageIds)

## Blocked by

- `feat-dedup-processed-flag-001`
