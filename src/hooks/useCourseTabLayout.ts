import { useQuery, useQueryClient } from '@tanstack/react-query';

import { readSetting, writeSetting } from '../db/settings';

export const allCourseTabs = ['Overview', 'Content', 'Work', 'Discussions', 'Files', 'News', 'Grades'] as const;
export type CourseTab = (typeof allCourseTabs)[number];

const settingKey = 'courseTabs';

// The Course page tabs the person has arranged (design: "Rearrange this page"): the shown tabs in their order, kept on the
// phone and the same for every course. A saved name that no longer exists is dropped; Overview cannot be hidden.
export function useCourseTabLayout() {
  const queryClient = useQueryClient();
  const queryKey = ['setting', settingKey];
  const query = useQuery({
    queryKey,
    queryFn: async () => (await readSetting(settingKey)) ?? '',
    staleTime: Infinity,
    retry: 5,
    retryDelay: 500,
  });
  const saved = (query.data ?? '')
    .split(',')
    .filter((name): name is CourseTab => allCourseTabs.includes(name as CourseTab));
  const shown: CourseTab[] = saved.length > 0 ? saved : [...allCourseTabs];
  if (!shown.includes('Overview')) shown.unshift('Overview');

  async function setShown(next: CourseTab[] | null) {
    const text = next ? next.join(',') : '';
    queryClient.setQueryData(queryKey, text);
    try {
      await writeSetting(settingKey, text);
    } finally {
      await queryClient.invalidateQueries({ queryKey });
    }
  }
  return { shown, hidden: allCourseTabs.filter((name) => !shown.includes(name)), setShown };
}
