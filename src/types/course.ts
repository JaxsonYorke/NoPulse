// The part of a course that other screens need (a row on Today shows the course code and colour).
export type CourseSummary = {
  id: string;
  name: string;
  // The letters, for example SMPL. Several courses in one faculty share them, so always show the number too.
  prefix: string;
  // The full code with the number, for example SMPL 3101.
  code: string;
  // Default colour. The owner can choose another one (see useCourseColours).
  hue: number;
};

// What the owner typed over Brightspace's wording (decision 0029). A field left out follows Brightspace.
export type CoursePrefs = {
  nickname?: string;
  title?: string;
  code?: string;
  term?: string;
  isPast?: boolean;
  // The owner's own choices for the course (see useCourseColours and the hold menu). A field left out means not chosen.
  hue?: number;
  isPinned?: boolean;
  isHidden?: boolean;
};

// What Brightspace's course name says, before the owner's changes. Shown in the edit sheet as the fallback.
export type CourseDetails = { title: string; code: string; term: string; isPast: boolean };

export type Course = CourseSummary & {
  term: string;
  isPinned: boolean;
  isHidden: boolean;
  dueCount: number;
  unreadCount: number;
  // For example "Assignment 3 · Tomorrow, 11:59 PM". Empty when nothing is due.
  nextDue: string;
  isPast: boolean;
  // False for a course from an earlier term: Brightspace no longer lets the student in (its pages return 403).
  canOpen: boolean;
};
