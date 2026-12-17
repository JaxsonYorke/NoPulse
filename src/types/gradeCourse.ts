import { CourseSummary } from './course';

export type GradeItem = {
  key: string;
  name: string;
  score: number;
  outOf: number;
  percent: number;
  // Percent of the course grade. Null when unknown, so the owner can type it in.
  weight: number | null;
  isNew: boolean;
  // Set when Brightspace gives only a letter (no points). The item is listed but left out of the percentage.
  letter?: string;
};

export type GradeCourse = {
  course: CourseSummary;
  items: GradeItem[];
  percent: number;
  // False means a plain average of the items, shown as an estimate.
  isWeighted: boolean;
  // The grading scheme the percent follows, when the person set one up from the syllabus.
  schemeName?: string;
};
