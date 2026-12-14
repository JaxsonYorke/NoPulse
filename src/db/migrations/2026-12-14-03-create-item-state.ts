import { Migration } from './types';

// The student's own marks on things from Brightspace: when they ticked it done and a personal note. Kept only on the phone
// (nothing is written to Brightspace). item_id is the id Today builds, for example "assignment:12345:678".
export const createItemState: Migration = {
  name: '2026-12-14-03-create-item-state',
  sql: `
    CREATE TABLE item_state (
      item_id TEXT PRIMARY KEY NOT NULL,
      done_at INTEGER,
      note TEXT
    );
  `,
};
