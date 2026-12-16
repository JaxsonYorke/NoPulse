import { Course } from '../types/course';

// The courses the app keeps up with (Today, Inbox, Grades, notifications, calendar and widget): every current course the person
// can open and has not hidden. Pinning only moves a course to the top of the Courses list. Replaces "pinned courses only".
export function isFollowedCourse(course: Pick<Course, 'canOpen' | 'isPast' | 'isHidden'>): boolean {
  return course.canOpen && !course.isPast && !course.isHidden;
}
