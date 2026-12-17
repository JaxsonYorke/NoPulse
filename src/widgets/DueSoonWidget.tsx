import { FlexWidget, TextWidget } from 'react-native-android-widget';

import { DueSoonSnapshot, dueSoonRowsDrawn } from './buildDueSoonSnapshot';

export const markDoneClickAction = 'MARK_DONE';

const textColor = '#222222';
const mutedColor = '#6b6b66';

// The "Due soon" home screen widget (decision 0037). Drawn by react-native-android-widget, which turns these elements into
// Android views, so only its own elements can be used here, not React Native's. The left side lists open work, each with a circle that
// ticks it off; the right side summarises unread notifications. Tapping anything else opens the app.
export default function DueSoonWidget({ snapshot }: { snapshot: DueSoonSnapshot | null }) {
  const rows = snapshot?.rows.slice(0, dueSoonRowsDrawn) ?? [];
  const moreCount = snapshot ? snapshot.moreCount + Math.max(0, snapshot.rows.length - dueSoonRowsDrawn) : 0;
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        flexDirection: 'row',
        width: 'match_parent',
        height: 'match_parent',
        backgroundColor: '#ffffff',
        borderRadius: 16,
        padding: 12,
      }}
    >
      <FlexWidget style={{ flexDirection: 'column', flex: 3, height: 'match_parent' }}>
        <TextWidget text="Due soon" style={{ fontSize: 15, fontWeight: 'bold', color: textColor }} />
        {!snapshot ? (
          <TextWidget text="Open NoPulse to fill this in." style={{ fontSize: 13, color: mutedColor, marginTop: 8 }} />
        ) : rows.length === 0 ? (
          <TextWidget text="Nothing due." style={{ fontSize: 13, color: mutedColor, marginTop: 8 }} />
        ) : (
          rows.map((row) => (
            <FlexWidget
              key={row.id}
              style={{ flexDirection: 'row', width: 'match_parent', alignItems: 'center', marginTop: 4 }}
            >
              <FlexWidget
                clickAction={markDoneClickAction}
                clickActionData={{ id: row.id }}
                accessibilityLabel={`Mark ${row.title} done`}
                style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}
              >
                <FlexWidget
                  style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: mutedColor }}
                />
              </FlexWidget>
              <FlexWidget style={{ flexDirection: 'column', flex: 1 }}>
                <TextWidget
                  text={row.title}
                  maxLines={1}
                  truncate="END"
                  style={{ fontSize: 13, fontWeight: '600', color: textColor }}
                />
                <TextWidget
                  text={`${row.courseCode} · ${row.whenLabel}`}
                  maxLines={1}
                  truncate="END"
                  style={{ fontSize: 11, color: row.isOverdue ? '#b42318' : mutedColor }}
                />
              </FlexWidget>
            </FlexWidget>
          ))
        )}
        {moreCount > 0 ? (
          <TextWidget text={`+${moreCount} more`} style={{ fontSize: 11, color: mutedColor, marginTop: 4 }} />
        ) : null}
      </FlexWidget>
      <FlexWidget
        style={{
          flexDirection: 'column',
          flex: 2,
          height: 'match_parent',
          marginLeft: 8,
          paddingLeft: 10,
          borderLeftWidth: 1,
          borderLeftColor: '#e4e4df',
        }}
      >
        <TextWidget
          text={snapshot && snapshot.unreadCount > 0 ? `Notifications · ${snapshot.unreadCount}` : 'Notifications'}
          style={{ fontSize: 13, fontWeight: 'bold', color: textColor }}
        />
        {!snapshot || snapshot.latestUnread.length === 0 ? (
          <TextWidget text="Nothing new." style={{ fontSize: 12, color: mutedColor, marginTop: 6 }} />
        ) : (
          snapshot.latestUnread.map((entry, index) => (
            <FlexWidget key={index} style={{ flexDirection: 'column', width: 'match_parent', marginTop: 5 }}>
              <TextWidget
                text={entry.title}
                maxLines={1}
                truncate="END"
                style={{ fontSize: 12, fontWeight: '600', color: textColor }}
              />
              <TextWidget
                text={`${entry.kindLabel} · ${entry.courseCode}`}
                maxLines={1}
                truncate="END"
                style={{ fontSize: 10, color: mutedColor }}
              />
            </FlexWidget>
          ))
        )}
      </FlexWidget>
    </FlexWidget>
  );
}
