import { useQuery } from '@tanstack/react-query';

import { readNotificationSettings } from '../db/notificationSettings';
import { Profile } from '../types/profile';
import { ScreenStatus } from '../types/screenStatus';
import { getInitials } from '../utils/getInitials';
import { useSession } from './useSession';
import { useThemeChoice } from './useThemeChoice';

export type ProfileData = { status: ScreenStatus; minutesSinceUpdate: number; profile: Profile };

// The kinds on the Notification settings screen, for the "2 on" summary.
const shownKinds = ['due', 'grade', 'announcement'] as const;

// REAL data: the name, user name and initials come from Brightspace's "who am I"; the two summaries come from what the person
// saved on this phone. Used by Profile and by the pages it opens.
export function useProfileData(): ProfileData {
  const { user } = useSession();
  const { value: theme } = useThemeChoice();
  const { data: notificationSettings } = useQuery({
    queryKey: ['notificationSettings'],
    queryFn: readNotificationSettings,
    staleTime: Infinity,
  });
  const onCount = shownKinds.filter((kind) => !notificationSettings?.isOff[kind]).length;
  const profile: Profile = {
    name: user ? `${user.FirstName} ${user.LastName}` : '',
    userName: user ? user.UniqueName : '',
    initials: user ? getInitials(user.FirstName, user.LastName) : '',
    // Brightspace does not give pronouns.
    pronouns: undefined,
    notificationsSummary: onCount === 0 ? 'Off' : `${onCount} on`,
    appearanceSummary: theme,
  };
  return { status: 'ready', minutesSinceUpdate: 0, profile };
}
