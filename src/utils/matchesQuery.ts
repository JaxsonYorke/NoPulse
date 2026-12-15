// True when every word typed appears somewhere in the given texts, ignoring case. An empty query matches nothing, so a search
// screen shows no results until something is typed.
export function matchesQuery(query: string, ...texts: (string | undefined)[]): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return false;
  const haystack = texts.join(' ').toLowerCase();
  return words.every((word) => haystack.includes(word));
}
