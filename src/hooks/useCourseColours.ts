import { useSyncExternalStore } from 'react';

import { CourseSummary } from '../types/course';

// The colours the owner picked, by course id. Held in memory so a change shows on every screen at once.
// Not saved yet: it should move to the local database (phase 3).
let overrides: Record<string, number> = {};
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCourseColours() {
  const current = useSyncExternalStore(subscribe, () => overrides);
  return {
    getHue: (course: CourseSummary) => current[course.id] ?? course.hue,
    // Pass null to go back to the automatic colour.
    setHue: (courseId: string, hue: number | null) => {
      const next = { ...overrides };
      if (hue === null) {
        delete next[courseId];
      } else {
        next[courseId] = hue;
      }
      overrides = next;
      listeners.forEach((listener) => listener());
    },
  };
}
