// The nine kinds of notification (decision 0023). Each one is an Android channel, so the phone's own settings can mute one
// kind. `importance` follows the design: only the urgent kinds make a sound and slide in.
export const notificationKinds = [
  'due',
  'quiz',
  'reminder',
  'grade',
  'feedback',
  'announcement',
  'content',
  'summary',
  'signin',
] as const;

export type NotificationKind = (typeof notificationKinds)[number];

type KindInfo = { label: string; description: string; importance: 'high' | 'default' | 'low' };

export const notificationKindInfo: Record<NotificationKind, KindInfo> = {
  due: { label: 'Due soon', description: 'Work coming due', importance: 'high' },
  quiz: { label: 'Quiz opens or closes', description: 'A quiz you can take or must finish', importance: 'high' },
  reminder: { label: 'My reminders', description: 'Reminders you set yourself', importance: 'high' },
  grade: { label: 'New grade', description: 'A grade was posted (never shows the grade)', importance: 'default' },
  feedback: {
    label: 'New feedback',
    description: 'An instructor left a comment (never shows it)',
    importance: 'default',
  },
  announcement: { label: 'Announcements', description: 'New posts from your instructors', importance: 'default' },
  content: { label: 'Content opened', description: 'New course content is available', importance: 'low' },
  summary: { label: 'Daily summary', description: 'One quiet note each morning', importance: 'low' },
  signin: { label: 'Sign-in needed', description: 'Your Brightspace session ended', importance: 'default' },
};

export const channelIdFor = (kind: NotificationKind) => `nopulse-${kind}`;
