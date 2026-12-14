import { useEffect, useState } from 'react';

// Whole minutes since `timestamp` (milliseconds), or 0 when there is none. It updates once a minute, so "12 minutes ago"
// stays right while a screen stays open. The clock is read here, not while a screen draws, so a redraw never changes it.
export function useMinutesSince(timestamp: number | undefined): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  return timestamp === undefined ? 0 : Math.max(0, Math.round((now - timestamp) / 60000));
}
