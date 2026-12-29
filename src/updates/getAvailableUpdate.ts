import { z } from 'zod';

import { AvailableUpdate, findUpdate } from './findUpdate';
import { releasesUrl } from './updateConfig';
import { fetchWithRequestLogging } from '../api/requestDebugLogger';

const releasesSchema = z.array(
  z.object({
    tag_name: z.string(),
    body: z.string().nullish(),
    draft: z.boolean().nullish(),
    prerelease: z.boolean().nullish(),
    published_at: z.string().nullish(),
    assets: z.array(z.object({ name: z.string(), browser_download_url: z.string(), size: z.number() })),
  }),
);

// Asks GitHub for the releases and picks the update, or null when up to date. No cookies and no Brightspace sign-in are sent.
export async function getAvailableUpdate(
  currentVersion: string,
  options: { includePrereleases: boolean; skippedVersion: string },
): Promise<AvailableUpdate | null> {
  const response = await fetchWithRequestLogging('GitHub releases', 'GET', () =>
    fetch(releasesUrl, {
      credentials: 'omit',
      headers: { Accept: 'application/vnd.github+json' },
    }),
  );
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  return findUpdate(releasesSchema.parse(await response.json()), currentVersion, options);
}
