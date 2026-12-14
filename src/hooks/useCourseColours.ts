import { useQuery } from '@tanstack/react-query';

import { getCoursePrefs, saveCoursePrefs } from '../repository/courseRepository';
import { CourseSummary } from '../types/course';
import { trackFeature } from '../api/analytics';
import { queryClient } from '../api/queryClient';

// The colours the owner picked, by course id. They are saved on the phone with the rest of the course choices
// (course_prefs), so they survive closing the app and show on every screen at once.
export function useCourseColours() {
  const { data: prefs = {} } = useQuery({ queryKey: ['coursePrefs'], queryFn: getCoursePrefs });
  return {
    getHue: (course: CourseSummary) => prefs[course.id]?.hue ?? course.hue,
    // Pass null to go back to the automatic colour.
    setHue: async (courseId: string, hue: number | null) => {
      await saveCoursePrefs(courseId, { ...prefs[courseId], hue: hue ?? undefined });
      await queryClient.invalidateQueries({ queryKey: ['coursePrefs'] });
      trackFeature('course colour changed');
    },
  };
}
