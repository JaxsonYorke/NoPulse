import { getDatabase } from './database';

const retainedRequestLogCount = 500;

export type RequestLogEntry = {
  id: number;
  startedAt: number;
  label: string;
  method: string;
  status: number | null;
  durationMs: number;
  errorType: string | null;
};

export type NewRequestLogEntry = Omit<RequestLogEntry, 'id'>;

type RequestLogRow = {
  id: number;
  started_at: number;
  label: string;
  method: string;
  status: number | null;
  duration_ms: number;
  error_type: string | null;
};

const listeners = new Set<() => void>();
let lastWriteError: string | null = null;

export async function appendRequestLog(entry: NewRequestLogEntry): Promise<void> {
  const database = await getDatabase();
  await database.withTransactionAsync(async () => {
    await database.runAsync(
      `INSERT INTO request_log (started_at, label, method, status, duration_ms, error_type)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [entry.startedAt, entry.label, entry.method, entry.status, entry.durationMs, entry.errorType],
    );
    await database.runAsync(
      'DELETE FROM request_log WHERE id NOT IN (SELECT id FROM request_log ORDER BY id DESC LIMIT ?)',
      [retainedRequestLogCount],
    );
  });
  lastWriteError = null;
  listeners.forEach((listener) => listener());
}

export async function readRequestLog(limit = 200): Promise<RequestLogEntry[]> {
  const database = await getDatabase();
  const safeLimit = Math.max(1, Math.min(retainedRequestLogCount, Math.trunc(limit)));
  const rows = await database.getAllAsync<RequestLogRow>(
    'SELECT * FROM request_log ORDER BY id DESC LIMIT ?',
    [safeLimit],
  );
  return rows.map((row) => ({
    id: row.id,
    startedAt: row.started_at,
    label: row.label,
    method: row.method,
    status: row.status,
    durationMs: row.duration_ms,
    errorType: row.error_type,
  }));
}

export async function clearRequestLog(): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM request_log');
  lastWriteError = null;
  listeners.forEach((listener) => listener());
}

export function reportRequestLogWriteError(error: unknown): void {
  lastWriteError = error instanceof Error ? error.name : 'Unknown error';
  listeners.forEach((listener) => listener());
}

export function readRequestLogWriteError(): string | null {
  return lastWriteError;
}

export function subscribeRequestLogWriteError(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
