import { useEffect, useState } from 'react';

// The current time in milliseconds, refreshed once a minute, so Today's groups (Today, Tomorrow, Overdue) stay right when
// the app is left open past midnight or past a due time. The clock is read here, never while a screen draws.
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  return now;
}
