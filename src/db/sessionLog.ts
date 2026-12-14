import { getDatabase } from './database';

export type SessionCheckSource = 'background' | 'manual' | 'app' | 'probe';
export type SessionCheckResult = 'signedIn' | 'signedOut' | 'offline';

export type SessionLogEntry = {
  id: number;
  checkedAt: number;
  source: SessionCheckSource;
  result: SessionCheckResult;
  minutesSinceLastCheck: number | null;
  minutesSinceLastSignedIn: number | null;
};

type SessionLogRow = {
  id: number;
  checked_at: number;
  source: SessionCheckSource;
  result: SessionCheckResult;
  minutes_since_last_check: number | null;
  minutes_since_last_signed_in: number | null;
};

function toEntry(row: SessionLogRow): SessionLogEntry {
  return {
    id: row.id,
    checkedAt: row.checked_at,
    source: row.source,
    result: row.result,
    minutesSinceLastCheck: row.minutes_since_last_check,
    minutesSinceLastSignedIn: row.minutes_since_last_signed_in,
  };
}

// Adds one check to the log. The two gaps are worked out here, from the earlier rows, so the log reads on its own.
export async function appendSessionLog(source: SessionCheckSource, result: SessionCheckResult): Promise<void> {
  const database = await getDatabase();
  const now = Date.now();
  const lastCheck = await database.getFirstAsync<{ checked_at: number }>(
    'SELECT checked_at FROM session_log ORDER BY id DESC LIMIT 1',
  );
  const lastSignedIn = await database.getFirstAsync<{ checked_at: number }>(
    "SELECT checked_at FROM session_log WHERE result = 'signedIn' ORDER BY id DESC LIMIT 1",
  );
  const minutesSince = (row: { checked_at: number } | null) =>
    row ? Math.round((now - row.checked_at) / 60000) : null;
  await database.runAsync(
    `INSERT INTO session_log (checked_at, source, result, minutes_since_last_check, minutes_since_last_signed_in)
     VALUES (?, ?, ?, ?, ?)`,
    [now, source, result, minutesSince(lastCheck), minutesSince(lastSignedIn)],
  );
}

export async function readSessionLog(limit: number): Promise<SessionLogEntry[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<SessionLogRow>('SELECT * FROM session_log ORDER BY id DESC LIMIT ?', [limit]);
  return rows.map(toEntry);
}

export async function clearSessionLog(): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM session_log');
}

// When the session last answered "signed in", from any source. Opening the app counts: it is activity too.
export async function readLastSignedInAt(): Promise<number | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ checked_at: number }>(
    "SELECT checked_at FROM session_log WHERE result = 'signedIn' ORDER BY id DESC LIMIT 1",
  );
  return row ? row.checked_at : null;
}
