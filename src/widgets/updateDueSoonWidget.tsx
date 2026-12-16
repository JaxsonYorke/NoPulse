import { requestWidgetUpdate } from 'react-native-android-widget';

import { readSetting, writeSetting } from '../db/settings';
import { DueSoonSnapshot } from './buildDueSoonSnapshot';
import DueSoonWidget from './DueSoonWidget';

export const dueSoonWidgetName = 'DueSoon';
const snapshotKey = 'widgetDueSoon';

export async function readDueSoonSnapshot(): Promise<DueSoonSnapshot | null> {
  try {
    const saved = await readSetting(snapshotKey);
    return saved ? (JSON.parse(saved) as DueSoonSnapshot) : null;
  } catch {
    // Nobody signed in yet, or an unreadable copy: the widget asks the person to open the app.
    return null;
  }
}

export async function saveDueSoonSnapshot(snapshot: DueSoonSnapshot): Promise<void> {
  await writeSetting(snapshotKey, JSON.stringify(snapshot));
}

// Saves the snapshot (the widget runs apart from the app screens and reads it back) and redraws every "Due soon" widget on the
// home screen. With no widget added, nothing is drawn.
export async function updateDueSoonWidget(snapshot: DueSoonSnapshot): Promise<void> {
  await saveDueSoonSnapshot(snapshot);
  await requestWidgetUpdate({
    widgetName: dueSoonWidgetName,
    renderWidget: () => <DueSoonWidget snapshot={snapshot} />,
  });
}
