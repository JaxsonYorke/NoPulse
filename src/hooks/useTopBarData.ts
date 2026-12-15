import { useQuery } from '@tanstack/react-query';

import { readLoggedNotifications } from '../db/notificationLog';
import { getInitials } from '../utils/getInitials';
import { loggedNotificationsKey } from './useNotificationsData';
import { useSession } from './useSession';

// The initials come from who-am-I. The count is the unread notifications the background check posted.
export function useTopBarData(): { initials: string; unreadCount: number } {
  const { user } = useSession();
  const { data } = useQuery({ queryKey: loggedNotificationsKey, queryFn: readLoggedNotifications, staleTime: 0 });
  return {
    initials: user ? getInitials(user.FirstName, user.LastName) : '',
    unreadCount: (data ?? []).filter((entry) => !entry.isRead).length,
  };
}
