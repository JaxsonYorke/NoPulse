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

export type Course = CourseSummary & {
  term: string;
  isPinned: boolean;
  dueCount: number;
  unreadCount: number;
  // For example "Assignment 3 · Tomorrow, 11:59 PM". Empty when nothing is due.
  nextDue: string;
  isPast: boolean;
};
