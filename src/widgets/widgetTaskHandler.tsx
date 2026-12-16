import { WidgetTaskHandlerProps } from 'react-native-android-widget';

import { queryClient } from '../api/queryClient';
import { readAllItemState, writeItemState } from '../db/itemState';
import { withoutRow } from './buildDueSoonSnapshot';
import DueSoonWidget, { markDoneClickAction } from './DueSoonWidget';
import { dueSoonWidgetName, readDueSoonSnapshot, saveDueSoonSnapshot } from './updateDueSoonWidget';

// Called by Android when a widget is added, resized, refreshed, or tapped. It draws the snapshot the app last saved. Ticking a row
// is the same "done" tick as in the app (kept on the phone only, nothing is sent to Brightspace) and the next row moves up.
export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  if (props.widgetInfo.widgetName !== dueSoonWidgetName) return;
  if (props.widgetAction === 'WIDGET_DELETED') return;
  let snapshot = await readDueSoonSnapshot();

  if (props.widgetAction === 'WIDGET_CLICK') {
    const rowId = props.clickActionData?.id;
    if (props.clickAction !== markDoneClickAction || typeof rowId !== 'string' || !snapshot) return;
    try {
      const current = (await readAllItemState())[rowId] ?? {};
      await writeItemState(rowId, { ...current, doneAt: Date.now() });
      // The app's own copy of the ticks, if the app is running, so Today shows it without a restart.
      await queryClient.invalidateQueries({ queryKey: ['itemState'] });
      snapshot = withoutRow(snapshot, rowId);
      await saveDueSoonSnapshot(snapshot);
    } catch {
      // No one signed in or the database is busy: leave the widget as it was, so the row is still there to tick again.
    }
  }
  props.renderWidget(<DueSoonWidget snapshot={snapshot} />);
}
