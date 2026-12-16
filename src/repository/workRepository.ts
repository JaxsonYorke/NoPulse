import { Cached } from '../api/cachedGet';
import { Course } from '../types/course';
import { WorkSource } from '../utils/buildWorkItems';
import {
  dropboxFolderSchema,
  foldersPath,
  getOrEmpty,
  gradesPath,
  gradeValuesSchema,
  listOf,
  parseTime,
  quizSchema,
  quizzesPath,
  readSubmittedAt,
} from './dueRepository';

// Which assignment folder a grade item belongs to, by the grade item's id, so a grade can open its assignment. Asks for the
// same list as the Work tab, so the saved copy is shared.
export async function getAssignmentsByGradeItem(
  courseId: string,
): Promise<Record<string, { folderId: string; title: string }>> {
  const folders = await getOrEmpty(foldersPath(courseId), listOf(dropboxFolderSchema), []);
  const byGradeItem: Record<string, { folderId: string; title: string }> = {};
  for (const folder of folders.data) {
    if (folder.GradeItemId != null && !folder.IsHidden) {
      byGradeItem[String(folder.GradeItemId)] = { folderId: String(folder.Id), title: folder.Name };
    }
  }
  return byGradeItem;
}

// Every assignment and quiz of one course (the Work tab), with when it was handed in and whether a grade is posted.
// Hidden folders and inactive quizzes are left out. A quiz's Password field is never read (Zod drops it).
// Submissions are asked for only on folders with no posted grade (a grade already proves the hand-in), to keep the
// number of requests down. UNVERIFIED on a course with many assignments (U14).
export async function getCourseWork(course: Course): Promise<Cached<WorkSource[]>> {
  const [folders, quizzes, grades] = await Promise.all([
    getOrEmpty(foldersPath(course.id), listOf(dropboxFolderSchema), []),
    getOrEmpty(quizzesPath(course.id), listOf(quizSchema), []),
    getOrEmpty(gradesPath(course.id), listOf(gradeValuesSchema), []),
  ]);
  const gradedIds = new Set(
    grades.data.filter((grade) => grade.PointsNumerator != null).map((grade) => String(grade.GradeObjectIdentifier)),
  );
  const visibleFolders = folders.data.filter((folder) => !folder.IsHidden);
  const feedbackIds = new Set(
    grades.data
      .filter((grade) => (grade.Comments?.Text ?? '').trim() !== '' || (grade.Comments?.Html ?? '').trim() !== '')
      .map((grade) => String(grade.GradeObjectIdentifier)),
  );
  const isGraded = (gradeItemId: number | null | undefined) =>
    gradeItemId != null && gradedIds.has(String(gradeItemId));
  const submissions = await Promise.all(
    visibleFolders.map((folder) =>
      isGraded(folder.GradeItemId) ? Promise.resolve(undefined) : readSubmittedAt(course.id, folder.Id),
    ),
  );

  const sources: WorkSource[] = visibleFolders.map((folder, index) => ({
    id: `assignment:${course.id}:${folder.Id}`,
    title: folder.Name,
    type: 'assignment',
    dueAt: parseTime(folder.DueDate),
    submittedAt: submissions[index]?.submittedAt,
    isGraded: isGraded(folder.GradeItemId),
    hasFeedback: folder.GradeItemId != null && feedbackIds.has(String(folder.GradeItemId)),
  }));
  for (const quiz of quizzes.data) {
    if (quiz.IsActive === false) continue;
    sources.push({
      id: `quiz:${course.id}:${quiz.QuizId}`,
      title: quiz.Name,
      type: 'quiz',
      dueAt: parseTime(quiz.DueDate),
      opensAt: parseTime(quiz.StartDate),
      timeLimitMinutes: quiz.SubmissionTimeLimit?.IsEnforced
        ? (quiz.SubmissionTimeLimit.TimeLimitValue ?? undefined)
        : undefined,
      attemptsAllowed:
        quiz.AttemptsAllowed && !quiz.AttemptsAllowed.IsUnlimited
          ? (quiz.AttemptsAllowed.NumberOfAttemptsAllowed ?? undefined)
          : undefined,
    });
  }

  const results = [folders, quizzes, grades, ...submissions.filter((result) => result !== undefined)];
  return {
    data: sources,
    fetchedAt: Math.min(...results.map((result) => result.fetchedAt)),
    fromCache: results.some((result) => result.fromCache),
  };
}
