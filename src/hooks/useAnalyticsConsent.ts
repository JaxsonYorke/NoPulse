import { useSyncExternalStore } from 'react';

import { readSetting, writeSetting } from '../db/settings';

// Whether this person allows usage counts (decision 0033). Error reports do not depend on this: they are always on.
// The answer belongs to the person, so it is saved in their own database (decision 0031) and a different person
// signing in on the same phone is asked for their own. The PostHog filter needs the answer at once and cannot wait for
// the database, so it is read into memory when the person is known (loadAnalyticsConsent) and dropped on sign-out.
const settingKey = 'analyticsConsent';

// 'on' or 'off' once they have answered. undefined means not asked yet, or nobody is signed in. Both count as off.
type ConsentAnswer = 'on' | 'off' | undefined;

let answer: ConsentAnswer;
const listeners = new Set<() => void>();

function setAnswer(newAnswer: ConsentAnswer) {
  answer = newAnswer;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Called once Brightspace has said who is signed in, so the right person's database is the one that is read.
export async function loadAnalyticsConsent(): Promise<void> {
  try {
    const saved = await readSetting(settingKey);
    setAnswer(saved === 'on' ? 'on' : saved === 'off' ? 'off' : undefined);
  } catch {
    // If the database cannot be read, the safe answer is no, and it is not asked again until it can be saved.
    setAnswer('off');
  }
}

// Called on sign-out, so nothing of this person's answer stays in memory for the next one.
export function clearAnalyticsConsent() {
  setAnswer(undefined);
}

export function hasAnalyticsConsent(): boolean {
  return answer === 'on';
}

export async function setAnalyticsConsent(isAllowed: boolean): Promise<void> {
  // Memory first, so switching off takes effect at once. Then it is saved for next time.
  setAnswer(isAllowed ? 'on' : 'off');
  await writeSetting(settingKey, isAllowed ? 'on' : 'off');
}

export function useAnalyticsConsent(): boolean {
  return useSyncExternalStore(subscribe, hasAnalyticsConsent);
}

// True while a signed-in person has not answered yet. The navigator shows the onboarding page then.
export function useHasNotAnsweredAnalytics(): boolean {
  return useSyncExternalStore(subscribe, () => answer === undefined);
}
