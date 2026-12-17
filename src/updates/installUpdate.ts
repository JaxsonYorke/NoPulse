import * as IntentLauncher from 'expo-intent-launcher';
import * as LegacyFileSystem from 'expo-file-system/legacy';

import { AvailableUpdate } from './findUpdate';

// Downloads the release APK into the app's cache and hands it to Android's installer. Android itself refuses an APK that was not
// signed with the same key as the installed app, so a tampered file cannot replace NoPulse; the size check below only catches
// a download that stopped early. (An in-app SHA-256 check would need expo-crypto; the checksum is in the notes for checking by hand.)
// The legacy file API is used because it can report progress and make the content address the installer needs.
export async function downloadAndInstallUpdate(update: AvailableUpdate, onProgress: (fraction: number) => void) {
  const target = `${LegacyFileSystem.cacheDirectory}NoPulse-${update.version}.apk`;
  await LegacyFileSystem.deleteAsync(target, { idempotent: true });
  const download = LegacyFileSystem.createDownloadResumable(update.apkUrl, target, {}, (progress) => {
    const total = progress.totalBytesExpectedToWrite > 0 ? progress.totalBytesExpectedToWrite : update.apkBytes;
    onProgress(Math.min(1, progress.totalBytesWritten / total));
  });
  const result = await download.downloadAsync();
  if (!result || result.status !== 200) throw new Error('The download did not finish.');
  const info = await LegacyFileSystem.getInfoAsync(target);
  if (!info.exists || info.size !== update.apkBytes) throw new Error('The download is incomplete.');
  const contentUri = await LegacyFileSystem.getContentUriAsync(target);
  // 1 is FLAG_GRANT_READ_URI_PERMISSION, so the installer may read the file.
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: contentUri,
    flags: 1,
    type: 'application/vnd.android.package-archive',
  });
}
