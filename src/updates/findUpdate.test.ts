import { compareVersions } from './compareVersions';
import { findUpdate, GithubRelease } from './findUpdate';

const hash = 'a'.repeat(64);
function release(tag: string, extra: Partial<GithubRelease> = {}): GithubRelease {
  return {
    tag_name: tag,
    body: `Fixes things.\n\nSHA-256: ${hash}\n`,
    assets: [{ name: `NoPulse-${tag}.apk`, browser_download_url: `https://example.test/${tag}.apk`, size: 1000 }],
    ...extra,
  };
}
const options = { includePrereleases: false, skippedVersion: '' };

describe('compareVersions', () => {
  it('orders numbers, not text', () => {
    expect(compareVersions('1.10.0', '1.9.0')).toBe(1);
    expect(compareVersions('v1.0.0', '1.0.0')).toBe(0);
    expect(compareVersions('1.0', '1.0.1')).toBe(-1);
  });
  it('puts a pre-release before its release', () => {
    expect(compareVersions('1.1.0-beta.1', '1.1.0')).toBe(-1);
    expect(compareVersions('1.1.0-beta.2', '1.1.0-beta.10')).toBe(-1);
  });
});

describe('findUpdate', () => {
  it('offers the newest release with the notes and checksum split apart', () => {
    const update = findUpdate([release('v1.1.0'), release('v1.2.0'), release('v1.0.0')], '1.0.0', options);
    expect(update).toMatchObject({ version: '1.2.0', sha256: hash, apkBytes: 1000 });
    expect(update?.notes).toBe('Fixes things.');
  });
  it('offers nothing when already up to date', () => {
    expect(findUpdate([release('v1.0.0')], '1.0.0', options)).toBeNull();
  });
  it('skips drafts, releases without an APK, pre-releases (unless allowed) and a skipped version', () => {
    const releases = [
      release('v2.0.0', { draft: true }),
      release('v1.9.0', { assets: [] }),
      release('v1.8.0-beta.1', { prerelease: true }),
      release('v1.5.0'),
    ];
    expect(findUpdate(releases, '1.0.0', options)?.version).toBe('1.5.0');
    expect(findUpdate(releases, '1.0.0', { ...options, includePrereleases: true })?.version).toBe('1.8.0-beta.1');
    expect(findUpdate(releases, '1.0.0', { ...options, skippedVersion: '1.5.0' })).toBeNull();
  });
});
