import { readStoredFile, saveStoredFile } from './storedFiles';
import { fetchWithRequestLogging } from '../api/requestDebugLogger';

// Turns the file's bytes into base64 in small pieces, because one huge String.fromCharCode call would overflow.
export function toBase64(bytes: Uint8Array) {
  let binary = '';
  for (let start = 0; start < bytes.length; start += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
  }
  return btoa(binary);
}

// A PDF from Brightspace. A copy kept on the phone is used when there is one; otherwise the file is fetched with the person's
// own sign-in (a plain GET to Brightspace, the same cookies as every other request) and kept when it belongs to a course.
export async function loadPdfBytes(url: string, courseId?: string): Promise<Uint8Array> {
  const kept = courseId ? readStoredFile(courseId, url) : null;
  if (kept) return kept;
  const response = await fetchWithRequestLogging('course file download', 'GET', () =>
    fetch(url, { credentials: 'include' }),
  );
  if (!response.ok) throw new Error(`Status ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  // A signed-out session answers 200 with a web page; a real PDF starts with "%PDF".
  if (String.fromCharCode(...bytes.slice(0, 4)) !== '%PDF') throw new Error('Not a PDF');
  if (courseId) saveStoredFile(courseId, url, bytes);
  return bytes;
}
