import { fakeUnreadNotificationCount } from '../utils/fakeData';
import { getInitials } from '../utils/getInitials';
import { useSession } from './useSession';

// The initials come from who-am-I. The count is still fake until the notifications screen has real data.
export function useTopBarData(): { initials: string; unreadCount: number } {
  const { user } = useSession();
  return {
    initials: user ? getInitials(user.FirstName, user.LastName) : '',
    unreadCount: fakeUnreadNotificationCount,
  };
}
