import { notificationTargetFor } from './notificationTarget';

describe('notificationTargetFor', () => {
  it('opens the course named by the data or the item id', () => {
    expect(notificationTargetFor({ kind: 'grade', courseId: '5' })).toEqual({ screen: 'Course', courseId: '5' });
    expect(notificationTargetFor({ kind: 'due', itemId: 'assignment:7:9' })).toEqual({
      screen: 'Course',
      courseId: '7',
    });
  });
  it('opens Reminders for a reminder and nothing for sign-in', () => {
    expect(notificationTargetFor({ kind: 'reminder', itemId: null })).toEqual({ screen: 'Reminders' });
    expect(notificationTargetFor({ kind: 'signin' })).toBeNull();
  });
  it('falls back to the Notifications page', () => {
    expect(notificationTargetFor({ kind: 'due', itemId: null })).toEqual({ screen: 'Notifications' });
    expect(notificationTargetFor(undefined)).toEqual({ screen: 'Notifications' });
  });
});
