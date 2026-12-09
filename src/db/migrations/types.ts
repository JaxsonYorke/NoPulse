// One migration: a unique, dated name and the SQL that makes the change.
export type Migration = {
  name: string;
  sql: string;
};
