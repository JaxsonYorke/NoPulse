import { Profile } from '../types/profile';
import { ScreenStatus } from '../types/screenStatus';
import { fakeMinutesSinceUpdate, fakeStatus, getFakeProfile } from '../utils/fakeData';

export type ProfileData = { status: ScreenStatus; minutesSinceUpdate: number; profile: Profile };

// Fake for now. Used by Profile and by the pages it opens.
export function useProfileData(): ProfileData {
  return { status: fakeStatus, minutesSinceUpdate: fakeMinutesSinceUpdate, profile: getFakeProfile() };
}
