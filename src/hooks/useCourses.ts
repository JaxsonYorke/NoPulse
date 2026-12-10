import { useQuery } from '@tanstack/react-query';

import { getCourses } from '../repository/courseRepository';

// Courses rarely change, so they are asked for again only after an hour (or on a pull down).
export function useCourses() {
  return useQuery({
    queryKey: ['courses'],
    queryFn: getCourses,
    staleTime: 60 * 60 * 1000,
    retry: false,
  });
}
