import { GradeCourse } from '../types/gradeCourse';
import { ScreenStatus } from '../types/screenStatus';
import { fakeMinutesSinceUpdate, fakeStatus, getFakeGradeCourses } from '../utils/fakeData';

export type GradesData = { status: ScreenStatus; minutesSinceUpdate: number; gradeCourses: GradeCourse[] };

// Fake for now.
export function useGradesData(): GradesData {
  return { status: fakeStatus, minutesSinceUpdate: fakeMinutesSinceUpdate, gradeCourses: getFakeGradeCourses() };
}
