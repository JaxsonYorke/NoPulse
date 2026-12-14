import { DomUtils, parseDocument } from 'htmlparser2';
import { isTag, type Element } from 'domhandler';

// The one place that knows how to read HTML (htmlparser2). Page files use these two functions and never touch the parser,
// so a page file stays a short list of "which table, which column".
export type HtmlTable = {
  // The table's own `summary` text, which Brightspace fills in for screen readers and which changes less than classes do.
  summary: string;
  headers: string[];
  // One entry per body row (a row with at least one td), each cell's text with the spacing tidied.
  rows: string[][];
};

function tidyText(element: Element): string {
  return DomUtils.textContent(element).replace(/\s+/g, ' ').trim();
}

function cellsOf(row: Element, cellName: 'td' | 'th'): Element[] {
  return DomUtils.getChildren(row).filter((child): child is Element => isTag(child) && child.name === cellName);
}

export function readHtmlTables(html: string): HtmlTable[] {
  const document = parseDocument(html);
  return DomUtils.getElementsByTagName('table', document, true).map((table) => {
    const rows = DomUtils.getElementsByTagName('tr', table, true);
    const headerRow = rows.find((row) => cellsOf(row, 'th').length > 0);
    return {
      summary: (table.attribs.summary ?? '').trim(),
      headers: headerRow ? cellsOf(headerRow, 'th').map(tidyText) : [],
      rows: rows.filter((row) => cellsOf(row, 'td').length > 0).map((row) => cellsOf(row, 'td').map(tidyText)),
    };
  });
}

// Finds the table whose summary contains the given words (case does not matter), or undefined.
export function findTableBySummary(tables: HtmlTable[], words: string): HtmlTable | undefined {
  return tables.find((table) => table.summary.toLowerCase().includes(words.toLowerCase()));
}
