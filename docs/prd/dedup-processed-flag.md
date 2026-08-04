# PRD: Deduplizierung und `processed`-Flag für abgerufene E-Mails

Status: ready-for-agent

## Problem Statement

Wenn ein MCP-Client (z. B. ein KI-Agent) wiederholt dieselbe E-Mail über `get_message` oder `get_messages` abruft, hat er keine Möglichkeit zu erkennen, ob er diese Nachricht bereits gesehen hat. Das führt dazu, dass der Agent eine E-Mail mehrfach verarbeitet, obwohl sie sich seit dem letzten Abruf nicht verändert hat — Doppelarbeit, Reaktionsschleifen und Ineffizienz sind die Folge.

## Solution

Jeder erfolgreiche Abruf einer E-Mail via `get_message` oder `get_messages` wird persistent in einer SQLite-Datenbank mit der `messageId` als Schlüssel vermerkt. Bei erneutem Abruf derselben `messageId` setzt der Server im Response-JSON das Attribut `processed` auf `true`. Der Client kann dieses Flag auswerten, um bereits verarbeitete Nachrichten zu überspringen.

Nachrichten ohne `messageId` (fehlender Message-ID-Header) werden nicht getrackt — sie erhalten kein `processed`-Attribut.

## User Stories

1. Als MCP-Client möchte ich beim Abruf einer E-Mail (`get_message`) erkennen, ob ich sie bereits abgerufen habe, damit ich sie nicht doppelt verarbeite.
2. Als MCP-Client möchte ich beim Abruf mehrerer E-Mails (`get_messages`) für jede einzelne erkennen, ob ich sie bereits abgerufen habe, damit ich nur neue Nachrichten verarbeite.
3. Als MCP-Client möchte ich, dass `processed` auf `true` gesetzt wird, sobald eine Nachricht zum zweiten Mal abgerufen wird, damit ich den Status nicht selbst verwalten muss.
4. Als MCP-Client möchte ich, dass `processed` auf `false` gesetzt wird (oder das Feld fehlt), wenn eine Nachricht zum ersten Mal abgerufen wird, damit ich weiss, dass sie neu ist.
5. Als Betreiber möchte ich, dass die Deduplizierungs-Datenbank keine versteckten Fehler produziert — ein nicht lesbarer oder korrupter Speicher-Ordner darf den MCP-Server nicht blockieren.
6. Als Entwickler möchte ich, dass die Datenbank im per Umgebungsvariable konfigurierten `MCP_MAIL_DATA`-Verzeichnis liegt, damit ich Speicherorte zentral steuern kann.
7. Als Entwickler möchte ich eine einfach testbare Schnittstelle für den `processed`-Mechanismus, damit ich die Logik isoliert prüfen kann.

## Implementation Decisions

### Datenbank-Technologie

- **SQLite via `better-sqlite3`** — synchrone API, gut getestet, einfach, passt zum `SerialTaskQueue`-Pattern.
- Kein ORM — direkte SQL-Statements. Die Tabelle ist simpel genug.

### Datenbank-Schema

```sql
CREATE TABLE IF NOT EXISTS processed_messages (
  message_id TEXT PRIMARY KEY,
  first_accessed_at TEXT NOT NULL,
  access_count INTEGER NOT NULL DEFAULT 1
);
```

- `message_id`: der Wert des Message-ID-Headers (ohne spitze Klammern, wie von `mailparser` geliefert).
- `first_accessed_at`: ISO-8601-Zeitstempel des ersten Abrufs.
- `access_count`: wird bei jedem weiteren Abruf inkrementiert.

### Speicherort

Der Pfad ergibt sich aus der Umgebungsvariable `MCP_MAIL_DATA` + `dedup.db`. Der Ordner muss bereits existieren und beschreibbar sein — die DB-Datei wird von `better-sqlite3` automatisch angelegt.

### Datenbank-Verbindungsmanagement

- WAL-Modus für bessere Leseleistung.
- Verbindung wird beim Start des Servers geöffnet und beim Shutdown geschlossen.
- Kein Connection-Pool nötig — ein einzelnes `Database`-Objekt, da die `SerialTaskQueue` alle Requests serialisiert.

### Integration in `EmailMessage`

Das Interface `EmailMessage` erhält ein neues optionales Feld:

```typescript
export interface EmailMessage {
  // … bestehende Felder …
  processed?: boolean;
}
```

- `processed` ist `true`, wenn die `messageId` bereits in der DB existiert.
- `processed` ist `false` beim ersten Eintrag.
- `processed` fehlt, wenn die Nachricht keine `messageId` hat.

### Scope

- Nur `get_message` und `get_messages` markieren Nachrichten als processed.
- `search_messages` und `find_unreplied_messages` tun dies nicht (sie listen nur).

### Fehlerbehandlung

- Wenn keine `messageId` vorhanden ist → überspringen, kein `processed`-Feld.
- Wenn die DB nicht beschreibbar ist → Fehler wird vom bestehenden Error-Handler abgefangen (`isError: true`).
- Wenn die DB-Datei korrupt ist → `better-sqlite3` wirft einen Error → wird ebenso abgefangen.
- WAL-Mode minimiert Korruptionsrisiko.

### Neue Module / Dateien

- **NEU:** `src/message-dedup-store.ts` — Kapselt die SQLite-DB, bietet `markProcessed(messageId): boolean` und `close()`.
- **Geändert:** `src/config.ts` — `MCP_MAIL_DATA` als `getRequiredEnvVar`.
- **Geändert:** `src/imap-client.ts` — `processed?: boolean` in `EmailMessage`.
- **Geändert:** `src/mail-mcp-server.ts` — `MessageDedupStore` initialisieren/schliessen; Aufruf in `handleGetMessage` und `handleGetMessages`.

## Testing Decisions

- **Teste externes Verhalten, nicht Implementierungsdetails.** Die Tests prüfen: (1) `markProcessed` gibt korrekt `false`/`true` zurück, (2) `processed`-Flag erscheint im JSON-Response, (3) Verhalten bei fehlender `messageId`.
- **Unit-Test für `MessageDedupStore`**: In-Memory-SQLite (oder temporäre Datei) — `markProcessed` erstes Mal → `false`, zweites Mal → `true`.
- **Handler-Test für `handleGetMessage`/`handleGetMessages`**: Server instanziieren, `dedupStore` mocken, Handler aufrufen, `processed` aus JSON-Response parsen und asserten.
- **Prior Art**: Handler-Tests in `core.test.ts` (z. B. `handleMoveMessage`, `handleDeleteMessage`) — gleiches Pattern: Server instanziieren, Dependencies mocken, Handler aufrufen, Response parsen.

## Out of Scope

- Keine Retro-Aktiv-Markierung bereits abgerufener E-Mails.
- Keine automatische Bereinigung der DB (wird später entschieden, wenn die DB wächst).
- Keine Integration in `search_messages` oder `find_unreplied_messages`.
- Keine Webhook- oder Event-Benachrichtigung bei erstmaligem Abruf.
- Keine Anbindung an externe Tracking-Systeme.
- Kein CLI-Tool zur DB-Inspektion.

## Further Notes

- Der `package.json`-Eintrag für `better-sqlite3` wird als `dependency` hinzugefügt.
- Die DB-Datei `.gitignore` sollte `dedup.db` umfassen (wird von `npm start` lokal erzeugt).
- Der Default-Pfad ist nicht anderkweitig konfiguriert — `MCP_MAIL_DATA` muss gesetzt sein, sonst schlägt der Server beim Start fehl (wie alle Required-Env-Vars).
