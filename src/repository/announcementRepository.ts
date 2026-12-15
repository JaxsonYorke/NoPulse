import { z } from 'zod';

import { learningEnvironmentApiVersion } from '../api/brightspaceConfig';
import { HttpError } from '../api/brightspaceErrors';
import { Cached, cachedGet } from '../api/cachedGet';
import { Course } from '../types/course';
import { AnnouncementSource } from '../utils/buildAnnouncements';

// Announcements from the given courses (the Inbox asks about pinned courses only, to keep the requests few).
// UNVERIFIED on Dal's data until run on the phone: Body, CreatedDate and IsPinned are from Brightspace's documented API.
function listOf<T extends z.ZodType>(item: T) {
  return z.union([z.array(item), z.object({ Objects: z.array(item) }).transform((page) => page.Objects)]);
}

const newsSchema = z.object({
  Id: z.number(),
  Title: z.string(),
  Body: z.object({ Text: z.string().nullish(), Html: z.string().nullish() }).nullish(),
  StartDate: z.string().nullish(),
  CreatedDate: z.string().nullish(),
  IsHidden: z.boolean().nullish(),
  IsPinned: z.boolean().nullish(),
});

// Only used when a body has Html but no Text.
function stripTags(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

async function getCourseAnnouncements(course: Course): Promise<Cached<AnnouncementSource[]>> {
  const path = `le/${learningEnvironmentApiVersion}/${course.id}/news/`;
  try {
    const result = await cachedGet(path, listOf(newsSchema));
    const sources: AnnouncementSource[] = [];
    for (const item of result.data) {
      const postedAt = Date.parse(item.StartDate ?? item.CreatedDate ?? '');
      if (item.IsHidden || Number.isNaN(postedAt)) continue;
      sources.push({
        courseId: course.id,
        id: item.Id,
        title: item.Title,
        body: item.Body?.Text ?? stripTags(item.Body?.Html ?? ''),
        postedAt,
        isPinnedByInstructor: item.IsPinned === true,
      });
    }
    return { ...result, data: sources };
  } catch (error) {
    // A course without the News tool, or one a student cannot read, has no announcements. It is not a failure.
    if (error instanceof HttpError && (error.status === 403 || error.status === 404)) {
      return { data: [], fetchedAt: Date.now(), fromCache: false };
    }
    throw error;
  }
}

export async function getAnnouncementSources(courses: Course[]): Promise<Cached<AnnouncementSource[]>> {
  const results = await Promise.all(courses.map(getCourseAnnouncements));
  return {
    data: results.flatMap((result) => result.data),
    fetchedAt: results.length ? Math.min(...results.map((result) => result.fetchedAt)) : Date.now(),
    fromCache: results.some((result) => result.fromCache),
  };
}
