import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { trackFeature } from '../api/analytics';
import { applyCoursePrefs, getCoursePrefs, saveCoursePrefs } from '../repository/courseRepository';
import { Course, CourseDetails, CoursePrefs } from '../types/course';
import { ScreenStatus } from '../types/screenStatus';
import { useCourses } from './useCourses';
import { useMinutesSince } from './useMinutesSince';

export type CoursesData = {
  status: ScreenStatus;
  minutesSinceUpdate: number;
  courses: Course[];
  // What Brightspace's name says for each course id, before the owner's changes (shown in the edit sheet).
  originals: Record<string, CourseDetails>;
  // What the owner typed for each course id (decision 0029).
  prefs: Record<string, CoursePrefs>;
  // Replaces the typed details (Edit details). The colour, pin and hide choices are kept.
  saveDetails: (courseId: string, details: CoursePrefs) => Promise<void>;
  // Changes only the fields given (pin, hide). A field set to undefined goes back to not chosen.
  changePrefs: (courseId: string, change: CoursePrefs) => Promise<void>;
  refresh: () => void;
  isRefreshing: boolean;
};

const noPrefs: Record<string, CoursePrefs> = {};

// REAL data (slice 1), through the course repository, with the owner's own wording laid over it.
// This hook also turns the query state into the screen's status.
export function useCoursesData(): CoursesData {
  const query = useCourses();
  const queryClient = useQueryClient();
  const prefsQuery = useQuery({ queryKey: ['coursePrefs'], queryFn: getCoursePrefs });
  const prefs = prefsQuery.data ?? noPrefs;
  const minutesSinceUpdate = useMinutesSince(query.data?.fetchedAt);

  const merged = useMemo(() => applyCoursePrefs(query.data?.data ?? [], prefs), [query.data, prefs]);

  let status: ScreenStatus = 'ready';
  if (query.isPending) {
    status = 'loading';
  } else if (query.data === undefined) {
    status = 'error';
  } else if (query.data.fromCache) {
    status = 'offline';
  }

  return {
    status,
    minutesSinceUpdate,
    courses: merged.courses,
    originals: merged.originals,
    prefs,
    // Only the saved prefs are read again, so an edit shows at once without asking Brightspace.
    saveDetails: async (courseId, details) => {
      const { hue, isPinned, isHidden } = prefs[courseId] ?? {};
      await saveCoursePrefs(courseId, { ...details, hue, isPinned, isHidden });
      await queryClient.invalidateQueries({ queryKey: ['coursePrefs'] });
      trackFeature('course details edited');
    },
    changePrefs: async (courseId, change) => {
      await saveCoursePrefs(courseId, { ...prefs[courseId], ...change });
      await queryClient.invalidateQueries({ queryKey: ['coursePrefs'] });
      // `undefined` means the field was cleared (unpin, unhide), so the key being present is what counts.
      if ('isPinned' in change) {
        trackFeature(change.isPinned ? 'course pinned' : 'course unpinned');
      }
      if ('isHidden' in change) {
        trackFeature(change.isHidden ? 'course hidden' : 'course unhidden');
      }
    },
    refresh: () => {
      query.refetch();
    },
    isRefreshing: query.isRefetching,
  };
}
