import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { readSetting, writeSetting } from '../db/settings';
import { CourseSchemes, parseCourseSchemes, schemesKey, selectedSchemeOf } from '../grades/gradeScheme';

// The grading schemes saved for one course (kept as JSON text in `settings`, see decision 0040). `saved` is null until the person
// makes one, and then the course follows Brightspace's own weights.
export function useCourseSchemes(courseId: string) {
  const queryClient = useQueryClient();
  const queryKey = ['setting', schemesKey(courseId)];
  const query = useQuery({
    queryKey,
    queryFn: async () => (await readSetting(schemesKey(courseId))) ?? '',
    staleTime: Infinity,
    retry: 5,
    retryDelay: 500,
  });
  const saved = useMemo(() => parseCourseSchemes(query.data), [query.data]);

  async function save(next: CourseSchemes) {
    const text = JSON.stringify(next);
    queryClient.setQueryData(queryKey, text);
    await writeSetting(schemesKey(courseId), text);
  }
  function select(schemeId: string) {
    if (saved) void save({ ...saved, selectedId: schemeId });
  }
  return { saved, selected: selectedSchemeOf(saved), save, select, isLoaded: query.isSuccess };
}
