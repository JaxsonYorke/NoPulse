import { compareVersions } from './compareVersions';

export type GithubRelease = {
  tag_name: string;
  body?: string | null;
  draft?: boolean | null;
  prerelease?: boolean | null;
  published_at?: string | null;
  assets: { name: string; browser_download_url: string; size: number }[];
};

export type AvailableUpdate = {
  version: string;
  // What changed, written by the owner, without the checksum line.
  notes: string;
  apkUrl: string;
  apkBytes: number;
  // From the last line of the notes ("SHA-256: ..."), for checking by hand. Empty when the notes have none.
  sha256: string;
  isPrerelease: boolean;
};

const checksumLine = /^\s*SHA-256:\s*([0-9a-f]{64})\s*$/im;

// The newest release that is newer than what is installed, has an APK, and is not skipped. Drafts are never offered, and
// pre-releases only when the person turned them on.
export function findUpdate(
  releases: GithubRelease[],
  currentVersion: string,
  options: { includePrereleases: boolean; skippedVersion: string },
): AvailableUpdate | null {
  let best: AvailableUpdate | null = null;
  for (const release of releases) {
    const version = release.tag_name.replace(/^v/, '');
    const apk = release.assets.find((asset) => asset.name.toLowerCase().endsWith('.apk'));
    if (release.draft || !apk) continue;
    if (release.prerelease && !options.includePrereleases) continue;
    if (version === options.skippedVersion) continue;
    if (compareVersions(version, currentVersion) <= 0) continue;
    if (best && compareVersions(version, best.version) <= 0) continue;
    const body = release.body ?? '';
    best = {
      version,
      notes: body.replace(checksumLine, '').trim(),
      apkUrl: apk.browser_download_url,
      apkBytes: apk.size,
      sha256: checksumLine.exec(body)?.[1].toLowerCase() ?? '',
      isPrerelease: Boolean(release.prerelease),
    };
  }
  return best;
}
