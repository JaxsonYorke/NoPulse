import { Course } from '../types/course';
import { ScreenStatus } from '../types/screenStatus';
import { fakeMinutesSinceUpdate, fakeStatus, getFakeCourses } from '../utils/fakeData';

export type CoursesData = { status: ScreenStatus; minutesSinceUpdate: number; courses: Course[] };

// Fake for now. Current and past courses are in one list, told apart by isPast.
export function useCoursesData(): CoursesData {
  return { status: fakeStatus, minutesSinceUpdate: fakeMinutesSinceUpdate, courses: getFakeCourses() };
}
