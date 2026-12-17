import { createBackupText, restoreBackupText } from './backup';

const mockRunAsync = jest.fn();
const mockDatabase = {
  withTransactionAsync: async (work: () => Promise<void>) => work(),
  getAllAsync: jest.fn(async (sql: string) => {
    if (sql.startsWith('PRAGMA')) return [{ name: 'key' }, { name: 'value' }, { name: 'item_id' }, { name: 'note' }];
    return [{ key: 'theme', value: 'Dark' }];
  }),
  runAsync: mockRunAsync,
};
jest.mock('./database', () => ({ getDatabase: async () => mockDatabase }));

describe('backup', () => {
  beforeEach(() => mockRunAsync.mockClear());

  it('makes text that restores', async () => {
    const text = await createBackupText();
    const result = await restoreBackupText(text);
    expect(result).toMatchObject({ ok: true });
    expect(mockRunAsync).toHaveBeenCalledWith('DELETE FROM settings');
  });

  it('includes reminders, so a restored phone rings them again', async () => {
    const backup = JSON.parse(await createBackupText()) as { tables: Record<string, unknown> };
    expect(Object.keys(backup.tables)).toEqual(['settings', 'course_prefs', 'item_state', 'reminders']);
  });

  it('refuses text that is not a backup and changes nothing', async () => {
    expect(await restoreBackupText('hello')).toMatchObject({ ok: false });
    expect(await restoreBackupText('{"app":"Other","version":1,"tables":{}}')).toMatchObject({ ok: false });
    expect(mockRunAsync).not.toHaveBeenCalled();
  });

  it('ignores columns the table does not have', async () => {
    const text = JSON.stringify({
      app: 'NoPulse',
      version: 1,
      tables: { settings: [{ key: 'a', value: 'b', 'x); DROP TABLE settings; --': 'c' }] },
    });
    await restoreBackupText(text);
    const inserts = mockRunAsync.mock.calls.filter(([sql]) => String(sql).startsWith('INSERT'));
    expect(inserts).toHaveLength(1);
    expect(String(inserts[0][0])).not.toContain('DROP');
  });
});
