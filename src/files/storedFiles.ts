import { Directory, File, Paths } from 'expo-file-system';

// Files opened from a course are kept in the app's own folder, one folder per course (design: Downloads, "View in the app only").
// Other apps cannot see them and removing the app removes them. Why keep them: a file opens again without the network.
const root = () => new Directory(Paths.document, 'downloads');

export type StoredCourseFiles = { courseId: string; fileCount: number; bytes: number };

// A short fixed-length number from the address, so two files with the same name in one course do not collide.
function shortHash(text: string): string {
  let hash = 0;
  for (let index = 0; index < text.length; index++) hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
  return hash.toString(36);
}

function storedFileFor(courseId: string, url: string): File {
  const name = decodeURIComponent(url.split(/[?#]/)[0].split('/').pop() ?? 'file').replace(/[^A-Za-z0-9._-]/g, '_');
  return new File(root(), courseId, `${shortHash(url)}-${name}`);
}

export function readStoredFile(courseId: string, url: string): Uint8Array | null {
  try {
    const file = storedFileFor(courseId, url);
    return file.exists ? file.bytesSync() : null;
  } catch {
    return null;
  }
}

export function saveStoredFile(courseId: string, url: string, bytes: Uint8Array) {
  try {
    const folder = new Directory(root(), courseId);
    folder.create({ intermediates: true, idempotent: true });
    storedFileFor(courseId, url).write(bytes);
  } catch {
    // A file that cannot be kept is still shown; it is just fetched again next time.
  }
}

// Every course folder with how many files it holds and how big they are together.
export function listStoredCourses(): StoredCourseFiles[] {
  const top = root();
  if (!top.exists) return [];
  return top
    .list()
    .filter((entry): entry is Directory => entry instanceof Directory)
    .map((folder) => {
      const files = folder.list().filter((entry): entry is File => entry instanceof File);
      return { courseId: folder.name, fileCount: files.length, bytes: files.reduce((sum, file) => sum + file.size, 0) };
    })
    .filter((course) => course.fileCount > 0);
}

export function removeStoredCourse(courseId: string) {
  const folder = new Directory(root(), courseId);
  if (folder.exists) folder.delete();
}

// "42.3 MB", "812 KB".
export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
