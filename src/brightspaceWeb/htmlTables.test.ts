import { findTableBySummary, readHtmlTables } from './htmlTables';

describe('readHtmlTables', () => {
  it('reads headers and body rows with tidy text', () => {
    const tables = readHtmlTables(
      '<table summary="Things"><tr><th> A </th><th>B</th></tr><tr><td>1\n  x</td><td><b>2</b></td></tr></table>',
    );
    expect(tables).toEqual([{ summary: 'Things', headers: ['A', 'B'], rows: [['1 x', '2']] }]);
  });

  it('finds a table by words in its summary, ignoring case', () => {
    const tables = readHtmlTables('<table summary="List of FILE submissions"></table><table></table>');
    expect(findTableBySummary(tables, 'file submissions')?.summary).toBe('List of FILE submissions');
    expect(findTableBySummary(tables, 'missing')).toBeUndefined();
  });
});
