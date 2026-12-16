import { halifaxDayOffset, formatHalifaxShortDate, formatHalifaxTime } from './halifaxTime';

// One assignment or quiz of a course, cut down to what the Work tab needs.
export type WorkSource = {
  // Same id as the Today row for the item, so the phone's own Done tick is shared.
  id: string;
  title: string;
  type: 'assignment' | 'quiz';
  dueAt?: number;
  submittedAt?: number;
  isGraded?: boolean;
  // Quiz details and the instructor's feedback, shown as small tags on the row. Left out when not known.
  opensAt?: number;
  timeLimitMinutes?: number;
  attemptsAllowed?: number;
  hasFeedback?: boolean;
};

export type WorkStatus = 'todo' | 'overdue' | 'submitted' | 'graded' | 'done' | 'none';

export type WorkGroup = 'Overdue' | 'Coming up' | 'No due date' | 'Finished';

export type WorkItem = {
  id: string;
  title: string;
  type: 'assignment' | 'quiz';
  group: WorkGroup;
  status: WorkStatus;
  // For example "Tomorrow, 11:59 PM" or "Nov 21". Empty without a due date.
  dueLabel: string;
  // For example "Nov 21". Empty when not known.
  submittedDate: string;
  // "Dec 7" while a quiz has not opened yet, else empty.
  opensDate: string;
  timeLimitMinutes?: number;
  attemptsAllowed?: number;
  hasFeedback: boolean;
};

// A graded item was handed in, and a submission date means the same. The phone's Done tick counts as finished too. A quiz has
// no readable attempts for a student (test T6), so a past-due quiz gets no status: it may well have been taken.
function statusOf(source: WorkSource, doneAt: number | undefined, now: number): WorkStatus {
  if (source.isGraded) return 'graded';
  if (source.submittedAt !== undefined) return 'submitted';
  if (doneAt !== undefined) return 'done';
  if (source.type === 'quiz') return source.dueAt !== undefined && source.dueAt > now ? 'todo' : 'none';
  return source.dueAt !== undefined && source.dueAt < now ? 'overdue' : 'todo';
}

function dueLabelOf(dueAt: number | undefined, now: number): string {
  if (dueAt === undefined) return '';
  const dayOffset = halifaxDayOffset(dueAt, now);
  if (dayOffset === 0) return `Today, ${formatHalifaxTime(dueAt)}`;
  if (dayOffset === 1) return `Tomorrow, ${formatHalifaxTime(dueAt)}`;
  return `${formatHalifaxShortDate(dueAt)}, ${formatHalifaxTime(dueAt)}`;
}

const groupOrder: WorkGroup[] = ['Overdue', 'Coming up', 'No due date', 'Finished'];

// Overdue first (oldest first), then what is coming up (soonest first), then undated work, then finished work (newest first).
export function buildWorkItems(
  sources: WorkSource[],
  doneAtById: Record<string, number | undefined>,
  now: number,
): WorkItem[] {
  const items = sources.map((source) => {
    const status = statusOf(source, doneAtById[source.id], now);
    const isFinished = status === 'graded' || status === 'submitted' || status === 'done';
    const group: WorkGroup = isFinished
      ? 'Finished'
      : status === 'overdue'
        ? 'Overdue'
        : source.dueAt === undefined
          ? 'No due date'
          : source.dueAt >= now
            ? 'Coming up'
            : 'Finished';
    return {
      sortKey: source.dueAt,
      item: {
        id: source.id,
        title: source.title,
        type: source.type,
        group,
        status,
        dueLabel: dueLabelOf(source.dueAt, now),
        submittedDate: source.submittedAt !== undefined ? formatHalifaxShortDate(source.submittedAt) : '',
        opensDate: source.opensAt !== undefined && source.opensAt > now ? formatHalifaxShortDate(source.opensAt) : '',
        timeLimitMinutes: source.timeLimitMinutes,
        attemptsAllowed: source.attemptsAllowed,
        hasFeedback: source.hasFeedback ?? false,
      } satisfies WorkItem,
    };
  });
  const byDate = (a: (typeof items)[number], b: (typeof items)[number]) => (a.sortKey ?? 0) - (b.sortKey ?? 0);
  return groupOrder.flatMap((group) => {
    const inGroup = items.filter((entry) => entry.item.group === group).sort(byDate);
    return (group === 'Finished' ? inGroup.reverse() : inGroup).map((entry) => entry.item);
  });
}
