import { useQuery, useQueryClient } from '@tanstack/react-query';

import { readSetting, writeSetting } from '../db/settings';

// The first seven show at the start; the last four are optional and wait in "hidden" until added (decision 0025).
export const allCourseTabs = [
  'Overview',
  'Content',
  'Work',
  'Discussions',
  'Files',
  'News',
  'Grades',
  'Attendance',
  'Progress',
  'Bookmarks',
  'Completion',
] as const;
export type CourseTab = (typeof allCourseTabs)[number];
const startingCourseTabs: CourseTab[] = allCourseTabs.slice(0, 7);

export const allOverviewWidgets = [
  'Announcements',
  'Due soon',
  'New in Content',
  'Grades',
  'Instructors',
  'Course links',
  'Recent files',
] as const;
export type OverviewWidget = (typeof allOverviewWidgets)[number];

// A list the person has arranged (design: "Rearrange this page"): the shown names in their order, kept on the phone and the
// same for every course. A saved name that no longer exists is dropped; `required` cannot be hidden.
function useArrangeableList<T extends string>(
  settingKey: string,
  all: readonly T[],
  required?: T,
  startingList: readonly T[] = all,
) {
  const queryClient = useQueryClient();
  const queryKey = ['setting', settingKey];
  const query = useQuery({
    queryKey,
    queryFn: async () => (await readSetting(settingKey)) ?? '',
    staleTime: Infinity,
    retry: 5,
    retryDelay: 500,
  });
  const saved = (query.data ?? '').split(',').filter((name): name is T => all.includes(name as T));
  const shown: T[] = saved.length > 0 ? saved : [...startingList];
  if (required && !shown.includes(required)) shown.unshift(required);

  async function setShown(next: T[] | null) {
    const text = next ? next.join(',') : '';
    queryClient.setQueryData(queryKey, text);
    try {
      await writeSetting(settingKey, text);
    } finally {
      await queryClient.invalidateQueries({ queryKey });
    }
  }
  return { shown, hidden: all.filter((name) => !shown.includes(name)), setShown };
}

export const allWorkFilters = ['All', 'Assignments', 'Quizzes', 'To do', 'Submitted', 'Graded'] as const;
export type WorkFilterName = (typeof allWorkFilters)[number];

export function useWorkFilterLayout() {
  return useArrangeableList<WorkFilterName>('workFilters', allWorkFilters, 'All');
}

export function useCourseTabLayout() {
  return useArrangeableList<CourseTab>('courseTabs', allCourseTabs, 'Overview', startingCourseTabs);
}

export function useOverviewLayout() {
  return useArrangeableList<OverviewWidget>('courseWidgets', allOverviewWidgets);
}
