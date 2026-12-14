import { ApiCallName } from './analyticsEvents';

// Which kind of Brightspace request an address is, so a failure can be reported without the address itself (it holds course
// and item numbers).
export function apiCallNameFor(path: string): ApiCallName {
  if (path.includes('/enrollments/')) return 'courses';
  if (/dropbox\/folders\/\d+\/submissions/.test(path)) return 'assignment submissions';
  if (path.includes('/dropbox/folders')) return 'assignments';
  if (path.includes('/quizzes')) return 'quizzes';
  if (path.includes('/calendar/events')) return 'calendar events';
  if (path.includes('/grades/')) return 'grades';
  if (/discussions\/forums\/\d+\/topics/.test(path)) return 'discussion topics';
  if (path.includes('/discussions/forums')) return 'discussion forums';
  return 'other';
}
