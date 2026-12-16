import { forgetGoogleAccessToken, googleAccessToken } from './googleAuth';
import { CalendarEventBody, ExistingCalendarEvent, appEventIdPrefix } from './planCalendarSync';

// Plain calls to Google Calendar's REST API (decision 0036). Only the calendar the app made is touched.
const base = 'https://www.googleapis.com/calendar/v3';

export class CalendarApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

// One request. A 401 (the token ran out) clears the saved token and tries once more with a fresh one.
async function call(method: string, path: string, body?: unknown, isRetry = false): Promise<unknown> {
  const token = await googleAccessToken();
  const response = await fetch(`${base}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 401 && !isRetry) {
    await forgetGoogleAccessToken(token);
    return call(method, path, body, true);
  }
  if (!response.ok) throw new CalendarApiError(`Google Calendar answered ${response.status}`, response.status);
  return response.status === 204 ? null : await response.json();
}

export async function createBrightspaceCalendar(): Promise<string> {
  const created = (await call('POST', '/calendars', { summary: 'Brightspace', timeZone: 'America/Halifax' })) as {
    id: string;
  };
  return created.id;
}

type GoogleEvent = {
  id: string;
  summary?: string;
  description?: string;
  start?: { dateTime?: string };
  end?: { dateTime?: string };
};

// The events the app made in this calendar from today on (a 404 means the calendar was deleted in Google).
export async function listAppEvents(calendarId: string, fromMs: number): Promise<ExistingCalendarEvent[]> {
  const events: ExistingCalendarEvent[] = [];
  let pageToken = '';
  do {
    const query = `?timeMin=${encodeURIComponent(new Date(fromMs).toISOString())}&singleEvents=true&maxResults=250${pageToken}`;
    const page = (await call('GET', `/calendars/${encodeURIComponent(calendarId)}/events${query}`)) as {
      items?: GoogleEvent[];
      nextPageToken?: string;
    };
    for (const event of page.items ?? []) {
      if (!event.id.startsWith(appEventIdPrefix) || !event.start?.dateTime || !event.end?.dateTime) continue;
      events.push({
        id: event.id,
        summary: event.summary ?? '',
        description: event.description ?? '',
        startMs: Date.parse(event.start.dateTime),
        endMs: Date.parse(event.end.dateTime),
      });
    }
    pageToken = page.nextPageToken ? `&pageToken=${encodeURIComponent(page.nextPageToken)}` : '';
  } while (pageToken);
  return events;
}

function googleEventFor(body: CalendarEventBody) {
  return {
    id: body.id,
    summary: body.summary,
    description: body.description,
    start: { dateTime: new Date(body.startMs).toISOString() },
    end: { dateTime: new Date(body.endMs).toISOString() },
    // No Google alarms: the app's own notifications already remind the person, and two alarms would be noise.
    reminders: { useDefault: false },
    status: 'confirmed',
  };
}

export async function addEvent(calendarId: string, body: CalendarEventBody) {
  const path = `/calendars/${encodeURIComponent(calendarId)}/events`;
  try {
    await call('POST', path, googleEventFor(body));
  } catch (error) {
    // 409: an event with this id was made and deleted before; Google keeps it as cancelled, so it is brought back instead.
    if (error instanceof CalendarApiError && error.status === 409) await changeEvent(calendarId, body);
    else throw error;
  }
}

export async function changeEvent(calendarId: string, body: CalendarEventBody) {
  await call('PUT', `/calendars/${encodeURIComponent(calendarId)}/events/${body.id}`, googleEventFor(body));
}

export async function removeEvent(calendarId: string, eventId: string) {
  try {
    await call('DELETE', `/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`);
  } catch (error) {
    // Already gone is fine.
    if (!(error instanceof CalendarApiError && (error.status === 404 || error.status === 410))) throw error;
  }
}
