import { Profile } from '../types/profile';
import { ScreenStatus } from '../types/screenStatus';
import { fakeMinutesSinceUpdate, fakeStatus, getFakeProfile } from '../utils/fakeData';
import { getInitials } from '../utils/getInitials';
import { useSession } from './useSession';

export type ProfileData = { status: ScreenStatus; minutesSinceUpdate: number; profile: Profile };

// The name, user name and initials come from Brightspace's "who am I". The rest is still fake.
// Used by Profile and by the pages it opens.
export function useProfileData(): ProfileData {
  const { user } = useSession();
  const profile: Profile = {
    ...getFakeProfile(),
    name: user ? `${user.FirstName} ${user.LastName}` : '',
    userName: user ? user.UniqueName : '',
    initials: user ? getInitials(user.FirstName, user.LastName) : '',
    pronouns: undefined,
  };
  return { status: fakeStatus, minutesSinceUpdate: fakeMinutesSinceUpdate, profile };
}
