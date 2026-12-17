import { useQuery, useQueryClient } from '@tanstack/react-query';

import { readSetting, writeSetting } from '../db/settings';

const keyFor = (courseId: string) => `syllabusFile-${courseId}`;

// The file the person chose as a course's syllabus (its Brightspace address), kept on the phone. Empty when none was chosen, in
// which case the course header falls back to a file named like a syllabus. `choose('')` goes back to that automatic choice.
export function useSyllabusChoice(courseId: string) {
  const queryClient = useQueryClient();
  const queryKey = ['setting', keyFor(courseId)];
  const query = useQuery({
    queryKey,
    queryFn: async () => (await readSetting(keyFor(courseId))) ?? '',
    staleTime: Infinity,
    retry: 5,
    retryDelay: 500,
  });

  async function choose(fileUrl: string) {
    queryClient.setQueryData(queryKey, fileUrl);
    await writeSetting(keyFor(courseId), fileUrl);
  }
  return { chosenUrl: query.data ?? '', choose };
}
