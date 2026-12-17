import { CourseFile, listCourseFiles } from '../utils/listCourseFiles';
import { ContentModule } from '../types/courseContent';

// The course's syllabus: the file the person chose, else a file whose name looks like a syllabus or course outline.
export function findSyllabusFile(modules: ContentModule[], chosenUrl: string): CourseFile | undefined {
  const files = listCourseFiles(modules);
  return (
    (chosenUrl ? files.find((file) => file.url === chosenUrl) : undefined) ??
    files.find((file) => /syllab|course outline/i.test(file.name))
  );
}
