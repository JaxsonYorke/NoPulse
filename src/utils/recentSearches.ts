const maxRecentSearches = 6;

// The new search goes first, an earlier copy of it (any capital letters) is dropped, and only the newest few are kept.
export function addRecentSearch(recent: string[], search: string): string[] {
  const text = search.trim();
  if (text.length < 2) return recent;
  const others = recent.filter((old) => old.toLowerCase() !== text.toLowerCase());
  return [text, ...others].slice(0, maxRecentSearches);
}

// What was saved is text; anything that is not a list of strings is treated as no searches.
export function parseRecentSearches(saved: string | null): string[] {
  if (!saved) return [];
  try {
    const parsed: unknown = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}
