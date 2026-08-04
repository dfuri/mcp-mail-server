import Database from 'better-sqlite3';

export class MessageDedupStore {
  private db: Database.Database;

  constructor(dbPath: string) {
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS processed_messages (
        message_id TEXT PRIMARY KEY,
        first_accessed_at TEXT NOT NULL,
        access_count INTEGER NOT NULL DEFAULT 1
      )
    `);
  }

  markProcessed(messageId: string): boolean {
    const existing = this.db.prepare(
      'SELECT access_count FROM processed_messages WHERE message_id = ?',
    ).get(messageId);

    if (existing) {
      this.db.prepare(
        'UPDATE processed_messages SET access_count = access_count + 1 WHERE message_id = ?',
      ).run(messageId);
      return true;
    }

    this.db.prepare(
      'INSERT INTO processed_messages (message_id, first_accessed_at) VALUES (?, ?)',
    ).run(messageId, new Date().toISOString());
    return false;
  }

  close(): void {
    this.db.close();
  }
}
