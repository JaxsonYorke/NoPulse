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
};

export type GradeCourse = {
  course: CourseSummary;
  items: GradeItem[];
  percent: number;
  // False means a plain average of the items, shown as an estimate.
  isWeighted: boolean;
};
