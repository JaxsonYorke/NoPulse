// TEMPORARY. Fake placeholder data so the screens can be looked at before any real data exists.
// Nothing here comes from Brightspace (the repo is public, so never paste real names, courses or grades).
// Each screen reads its data through one hook in src/hooks/ (useTodayData and so on). To go real, change
// that hook and delete the matching function here. Delete this file when none are left.
import { Announcement } from '../types/announcement';
import { Course, CourseSummary } from '../types/course';
import { DueItem, DueItemGroup, DueItemType } from '../types/dueItem';
import { GradeCourse, GradeItem } from '../types/gradeCourse';
import { NotificationItem, NotificationKind } from '../types/notification';
import { Profile } from '../types/profile';
import { ScreenStatus } from '../types/screenStatus';

// Change this to 'loading', 'error' or 'offline' to look at those states on every screen.
export const fakeStatus: ScreenStatus = 'ready';
export const fakeMinutesSinceUpdate = 12;
export const fakeUnreadNotificationCount = 3;

const courseBases: [string, string, number][] = [
  ['Sample Course', 'SMPL', 3101],
  ['Example Studies', 'EXST', 2000],
  ['Fake Science', 'FKSC', 3000],
  ['Demo Arts', 'DMAR', 1500],
  ['Mock Maths', 'MKMT', 2200],
  ['Test Language', 'TSLG', 1100],
  ['Draft History', 'DRHS', 2400],
  ['Trial Biology', 'TRBI', 1300],
  ['Pilot Economics', 'PLEC', 2100],
  ['Model Physics', 'MDPH', 1900],
  ['Dummy Computing', 'DMCP', 1600],
  ['Placeholder Music', 'PHMU', 1200],
];

function fakeCourseSummary(index: number): CourseSummary {
  const base = courseBases[index % courseBases.length];
  return {
    id: `course-${index % courseBases.length}`,
    name: base[0],
    prefix: base[1],
    code: `${base[1]} ${base[2]}`,
    hue: ((index % courseBases.length) * 47) % 360,
  };
}

const nextDueTitles = ['Assignment 3', 'Quiz 4', 'Lab report 2', 'Essay draft', 'Reading response', 'Group milestone'];
const nextDueTimes = ['Tomorrow, 11:59 PM', 'Friday, 9:00 AM', 'Monday, 11:59 PM', 'in 3 days', 'Wednesday, 2:30 PM'];
const pastTerms = ['Winter 2026', 'Fall 2025', 'Summer 2025', 'Winter 2025', 'Fall 2024'];

export function getFakeCourses(): Course[] {
  const courses: Course[] = [];
  for (let index = 0; index < 11; index++) {
    const hasDue = (index * 37) % 100 < 35;
    const hasUnread = (index * 53) % 100 < 35;
    courses.push({
      ...fakeCourseSummary(index),
      term: 'Fall 2026',
      isPinned: index < 2,
      isHidden: false,
      dueCount: hasDue ? 1 + (index % 3) : 0,
      unreadCount: hasUnread ? 1 + (index % 5) : 0,
      nextDue: hasDue
        ? `${nextDueTitles[index % nextDueTitles.length]} · ${nextDueTimes[index % nextDueTimes.length]}`
        : '',
      isPast: false,
      canOpen: true,
    });
  }
  for (let index = 0; index < 6; index++) {
    courses.push({
      ...fakeCourseSummary(index + 3),
      id: `past-${index}`,
      term: pastTerms[index % pastTerms.length],
      isPinned: false,
      isHidden: false,
      dueCount: 0,
      unreadCount: 0,
      nextDue: '',
      isPast: true,
      canOpen: false,
    });
  }
  return courses;
}

const dueTitles: Record<DueItemType, string[]> = {
  assignment: ['Assignment 3', 'Lab report 2', 'Essay draft', 'Problem set 5', 'Project proposal'],
  quiz: ['Quiz 4', 'Midterm quiz', 'Chapter 6 quiz', 'Practice quiz'],
  discussion: ['Week 6 discussion post', 'Reply to two classmates', 'Case study discussion'],
  checklist: ['Weekly checklist', 'Reading checklist'],
  event: ['Guest lecture', 'Review session'],
  reminder: ['Ask about the extension'],
};
const dueTypeCycle: DueItemType[] = [
  'assignment',
  'assignment',
  'assignment',
  'assignment',
  'quiz',
  'quiz',
  'quiz',
  'discussion',
  'discussion',
  'checklist',
];
const dueTimes: Record<string, string[]> = {
  Today: ['9:00 AM', '1:30 PM', '11:59 PM'],
  Tomorrow: ['9:00 AM', '11:59 PM'],
  'This week': ['2:30 PM', '11:59 PM', '9:00 AM', '11:59 PM'],
  Later: ['11:59 PM', '9:00 AM', '5:00 PM'],
};
const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function getFakeDueItems(): DueItem[] {
  const itemCount = 14;
  const overdueCount = 1;
  const today = new Date();
  const items: DueItem[] = [];
  for (let index = 0; index < itemCount; index++) {
    let group: DueItemGroup;
    let dayOffset: number;
    let dueTime: string;
    let dueLabel: string;
    if (index < overdueCount) {
      group = 'Overdue';
      dayOffset = -(1 + (index % 5));
      dueTime = '11:59 PM';
      dueLabel = dayOffset === -1 ? '1 day ago' : `${-dayOffset} days ago`;
    } else {
      const position = (index - overdueCount) / Math.max(1, itemCount - overdueCount);
      group = position < 0.2 ? 'Today' : position < 0.4 ? 'Tomorrow' : position < 0.75 ? 'This week' : 'Later';
      dayOffset =
        group === 'Today'
          ? 0
          : group === 'Tomorrow'
            ? 1
            : group === 'This week'
              ? 2 + (index % 5)
              : 7 + ((index * 3) % 28);
      const times = dueTimes[group];
      dueTime = times[index % times.length];
      const weekday = weekdayNames[new Date(today.getTime() + dayOffset * 86400000).getDay()];
      dueLabel = group === 'This week' || group === 'Later' ? `${weekday} ${dueTime}` : dueTime;
    }
    const type = dueTypeCycle[(index * 7) % 10];
    const titles = dueTitles[type];
    items.push({
      id: `due-${index}`,
      title: titles[index % titles.length],
      type,
      course: fakeCourseSummary(index * 3 + Math.floor(index / 4)),
      group,
      dueAt: today.getTime() + dayOffset * 86400000,
      dayOffset,
      dueLabel,
      dueTime,
      isOverdue: group === 'Overdue',
      isSoon: group === 'Today' || group === 'Tomorrow',
      submittedDate: group !== 'Overdue' && (index * 11) % 100 < 20 ? `Nov ${20 + (index % 9)}` : '',
    });
  }
  return items;
}

const notificationTitles: Record<NotificationKind, string[]> = {
  due: [
    'Assignment %n is due tonight',
    'Quiz %n opens tomorrow',
    'Essay draft is due Friday',
    'Lab report %n is due soon',
    'Reading response is due',
    'Group project milestone is due',
  ],
  grade: [
    'New grade: Quiz %n',
    'New grade: Lab report %n',
    'New grade: Assignment %n',
    'Midterm grade posted',
    'New grade: Participation',
    'Final project graded',
  ],
  news: [
    'Midterm room has changed',
    'Reading list updated',
    'Office hours moved',
    'Class cancelled on Monday',
    'New study guide posted',
    'Reminder about the exam',
  ],
};

export function getFakeNotifications(): NotificationItem[] {
  const counts: Record<NotificationKind, number> = { due: 3, grade: 2, news: 2 };
  const keyed: { kind: NotificationKind; key: number; n: number }[] = [];
  (['due', 'grade', 'news'] as NotificationKind[]).forEach((kind, kindIndex) => {
    for (let n = 0; n < counts[kind]; n++) {
      keyed.push({ kind, key: (n + 0.5) / counts[kind] + kindIndex * 0.0001, n });
    }
  });
  keyed.sort((a, b) => a.key - b.key);
  const total = keyed.length;
  const unreadCount = Math.round((total * 43) / 100);
  return keyed.map((entry, index) => {
    let group: NotificationItem['group'];
    let timeLabel: string;
    if (index < Math.ceil(total * 0.4)) {
      group = 'Today';
      timeLabel = `${1 + Math.floor((index * 20) / Math.max(1, total * 0.4))}h`;
    } else if (index < Math.ceil(total * 0.65)) {
      group = 'Yesterday';
      timeLabel = '1d';
    } else if (index < Math.ceil(total * 0.85)) {
      group = 'This week';
      timeLabel = `${2 + (index % 5)}d`;
    } else {
      group = 'Earlier';
      timeLabel = `${1 + (index % 4)}w`;
    }
    const titles = notificationTitles[entry.kind];
    const outOf = [20, 10, 50, 100][index % 4];
    return {
      id: `notification-${index}`,
      kind: entry.kind,
      title: titles[index % titles.length].replace('%n', String(1 + (index % 9))),
      course: fakeCourseSummary(index * 7 + Math.floor(index / 3)),
      group,
      timeLabel,
      isUnread: index < unreadCount,
      scoreText: `${Math.round(outOf * 0.7)} / ${outOf}`,
      dueTime: '11:59 PM',
    };
  });
}

const gradeNames = [
  'Quiz 1',
  'Assignment 1',
  'Lab 1',
  'Midterm',
  'Quiz 2',
  'Assignment 2',
  'Lab 2',
  'Participation',
  'Quiz 3',
  'Project',
];
const gradeOutOf = [20, 10, 50, 100, 25];
const gradeWeights: Record<string, number> = {
  Quiz: 5,
  Assignment: 10,
  Lab: 10,
  Midterm: 25,
  Participation: 5,
  Project: 20,
};

export function getFakeGradeCourses(): GradeCourse[] {
  const courses: GradeCourse[] = [];
  for (let courseIndex = 0; courseIndex < 6; courseIndex++) {
    const items: GradeItem[] = [];
    let allWeightsKnown = true;
    let weightSum = 0;
    let weightedPercentSum = 0;
    let percentSum = 0;
    for (let itemIndex = 0; itemIndex < 4; itemIndex++) {
      const name = gradeNames[(courseIndex + itemIndex) % 10];
      const outOf = gradeOutOf[(courseIndex + itemIndex) % 5];
      const score = Math.min(outOf, Math.round(outOf * (0.55 + ((courseIndex * 7 + itemIndex * 13) % 40) / 100)));
      const percent = Math.round((100 * score) / outOf);
      const weight = (courseIndex * 7 + itemIndex * 5) % 100 < 50 ? gradeWeights[name.split(' ')[0]] : null;
      if (weight === null) {
        allWeightsKnown = false;
      } else {
        weightSum += weight;
        weightedPercentSum += weight * percent;
      }
      percentSum += percent;
      items.push({
        key: `${courseIndex}-${itemIndex}`,
        name,
        score,
        outOf,
        percent,
        weight,
        isNew: (courseIndex * 7 + itemIndex * 3) % 100 < 25,
      });
    }
    const isWeighted = allWeightsKnown && weightSum > 0;
    courses.push({
      course: fakeCourseSummary(courseIndex),
      items,
      isWeighted,
      percent: Math.round(isWeighted ? weightedPercentSum / weightSum : percentSum / items.length),
    });
  }
  return courses;
}

const announcementTitles = [
  'Midterm room has changed',
  'Reading list updated',
  'Office hours moved',
  'Class cancelled on Monday',
  'New study guide posted',
  'Reminder about the exam',
  'Lab groups are posted',
  'Welcome to the course',
];
const announcementPreviews = [
  'The midterm will now be held in the larger lecture hall on the second floor. Please bring your student card and arrive ten minutes early.',
  'I added three readings for next week and moved one to the following week. The updated list is in the content area under Week 7.',
  'Office hours this week move to Thursday afternoon because of a faculty meeting. The usual time is back next week.',
  "Because of the storm warning, Monday's class is cancelled. We will cover the material on Wednesday, and the quiz moves with it.",
];
const announcementTimes: Record<Announcement['group'], string[]> = {
  Today: ['2h', '5h', '9h'],
  Yesterday: ['1d'],
  'This week': ['3d', '4d', '5d'],
  Earlier: ['2w', '3w', '5w'],
};

export function getFakeAnnouncements(): Announcement[] {
  const count = 9;
  const unreadCount = Math.round((count * 40) / 100);
  const items: Announcement[] = [];
  let pinsGiven = 0;
  for (let index = 0; index < count; index++) {
    const position = index / count;
    const group: Announcement['group'] =
      position < 0.25 ? 'Today' : position < 0.45 ? 'Yesterday' : position < 0.75 ? 'This week' : 'Earlier';
    const isPinned = index % 4 === 1 && pinsGiven < 1;
    if (isPinned) {
      pinsGiven++;
    }
    const times = announcementTimes[group];
    items.push({
      id: `announcement-${index}`,
      title: announcementTitles[index % announcementTitles.length],
      preview: announcementPreviews[index % announcementPreviews.length],
      course: fakeCourseSummary(index * 5 + 2),
      group,
      timeLabel: times[index % times.length],
      isPinnedByInstructor: isPinned,
      isUnread: index < unreadCount,
    });
  }
  return items;
}

export function getFakeProfile(): Profile {
  return {
    name: 'Alex Student',
    userName: 'astudent',
    pronouns: 'they/them',
    initials: 'AS',
    notificationsSummary: '3 on',
    appearanceSummary: 'System',
    isNotificationPermissionBlocked: false,
  };
}
