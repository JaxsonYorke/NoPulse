import { Directory } from 'expo-file-system';
import { Alert } from 'react-native';

import { brightspaceBaseUrl } from '../api/brightspaceConfig';
import { fetchWithRequestLogging } from '../api/requestDebugLogger';
import { loadPdfBytes } from './loadPdfBytes';

const mimeTypes: Record<string, string> = {
  pdf: 'application/pdf',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv',
  txt: 'text/plain',
  rtf: 'application/rtf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  wav: 'audio/wav',
};

// What a file is called on the phone: the name in the address (it has the extension), else the title with the extension added.
function fileNameFor(url: string, title: string): { name: string; mime: string } {
  const fromUrl = decodeURIComponent(url.split(/[?#]/)[0].split('/').pop() ?? '');
  const extension = /\.([A-Za-z0-9]{2,5})$/.exec(fromUrl)?.[1]?.toLowerCase() ?? 'pdf';
  const base = (fromUrl.includes('.') ? fromUrl : title).replace(/[\\/:*?"<>|]/g, '_');
  const name = base.toLowerCase().endsWith(`.${extension}`) ? base : `${base}.${extension}`;
  return { name, mime: mimeTypes[extension] ?? 'application/octet-stream' };
}

export type SaveResult = { kind: 'saved'; name: string } | { kind: 'cancelled' } | { kind: 'failed'; message: string };

// "Download to the phone": fetches a course file with the person's own sign-in (a plain GET, as when opening it) and writes it
// into a folder the person picks (Android's folder chooser, so no storage permission is needed). A copy already kept in the
// app for a PDF is used instead of fetching again.
export async function saveFileToPhone(address: string, title: string, courseId?: string): Promise<SaveResult> {
  const url = address.startsWith('/') ? `${brightspaceBaseUrl}${address}` : address;
  const { name, mime } = fileNameFor(url, title);
  try {
    let bytes: Uint8Array;
    if (mime === 'application/pdf') {
      bytes = await loadPdfBytes(url, courseId);
    } else {
      const response = await fetchWithRequestLogging('course file download', 'GET', () =>
        fetch(url, { credentials: 'include' }),
      );
      if (!response.ok) return { kind: 'failed', message: `Brightspace answered ${response.status}.` };
      // A signed-out session answers 200 with a web page instead of the file.
      if ((response.headers.get('content-type') ?? '').startsWith('text/html') && mime !== 'text/plain') {
        return { kind: 'failed', message: 'Brightspace did not give the file. Check that you are signed in.' };
      }
      bytes = new Uint8Array(await response.arrayBuffer());
    }
    let folder: Directory;
    try {
      folder = await Directory.pickDirectoryAsync();
    } catch {
      // Closing the folder chooser without choosing lands here, which is not a failure.
      return { kind: 'cancelled' };
    }
    folder.createFile(name, mime).write(bytes);
    return { kind: 'saved', name };
  } catch {
    return { kind: 'failed', message: 'The file could not be saved.' };
  }
}

// Runs the save and tells the person how it went (nothing is said when they close the folder chooser).
export async function saveFileAndTell(address: string, title: string, courseId?: string) {
  const result = await saveFileToPhone(address, title, courseId);
  if (result.kind === 'saved') Alert.alert('Saved', `${result.name} is in the folder you chose.`);
  if (result.kind === 'failed') Alert.alert('Could not download', result.message);
}
