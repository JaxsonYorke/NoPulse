import { useEffect, useMemo, useRef } from 'react';

import { buildDueSoonSnapshot } from '../widgets/buildDueSoonSnapshot';
import { updateDueSoonWidget } from '../widgets/updateDueSoonWidget';
import { useItemState } from './useItemState';
import { useNotificationsData } from './useNotificationsData';
import { useTodayData } from './useTodayData';

// Keeps the "Due soon" home screen widget (its list and its notifications summary) in step with Today and the notification log. Only a settled list is used, and nothing is written unless what the
// widget would show changed.
export function useWidgetSync() {
  const { items, status } = useTodayData();
  const { stateById } = useItemState();
  const { notifications } = useNotificationsData();
  const doneIds = useMemo(
    () => new Set(Object.keys(stateById).filter((id) => stateById[id].doneAt !== undefined)),
    [stateById],
  );
  const lastShown = useRef('');
  useEffect(() => {
    if (status !== 'ready') return;
    const snapshot = buildDueSoonSnapshot(
      items,
      doneIds,
      notifications.map((notification) => ({
        title: notification.title,
        courseCode: notification.course.code,
        kind: notification.kind,
        isUnread: notification.isUnread,
      })),
      Date.now(),
    );
    const shown = JSON.stringify({ ...snapshot, updatedAt: 0 });
    if (shown === lastShown.current) return;
    lastShown.current = shown;
    updateDueSoonWidget(snapshot).catch(() => {
      lastShown.current = '';
    });
  }, [items, status, doneIds, notifications]);
}
