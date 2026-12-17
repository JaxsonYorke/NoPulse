import { GoogleApiError, googleRequest } from './googleRequest';
import { ExistingTask, TaskBody, itemIdFromNotes } from './planTaskSync';

// Plain calls to Google Tasks' REST API (decision 0036). Only the task list the app made is touched.
const base = 'https://tasks.googleapis.com/tasks/v1';

function call(method: string, path: string, body?: unknown) {
  return googleRequest(`${base}${path}`, method, body);
}

export async function createBrightspaceTaskList(): Promise<string> {
  const created = (await call('POST', '/users/@me/lists', { title: 'Brightspace' })) as { id: string };
  return created.id;
}

type GoogleDate = { year?: number; month?: number; day?: number };
type GoogleTask = {
  id: string;
  title?: string;
  notes?: string;
  due?: string;
  deadline?: { date?: GoogleDate };
  status?: string;
};

function deadlineText(date?: GoogleDate) {
  if (!date?.year || !date.month || !date.day) return '';
  return `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
}

// The tasks the app made in this list, ticked ones too (a 404 means the list was deleted in Google).
export async function listAppTasks(listId: string): Promise<ExistingTask[]> {
  const tasks: ExistingTask[] = [];
  let pageToken = '';
  do {
    const query = `?showCompleted=true&showHidden=true&maxResults=100${pageToken}`;
    const page = (await call('GET', `/lists/${encodeURIComponent(listId)}/tasks${query}`)) as {
      items?: GoogleTask[];
      nextPageToken?: string;
    };
    for (const task of page.items ?? []) {
      const itemId = itemIdFromNotes(task.notes ?? '');
      if (!itemId) continue;
      tasks.push({
        id: task.id,
        itemId,
        title: task.title ?? '',
        notes: task.notes ?? '',
        deadline: deadlineText(task.deadline?.date),
        scheduled: task.due ? task.due.slice(0, 10) : '',
        isDone: task.status === 'completed',
      });
    }
    pageToken = page.nextPageToken ? `&pageToken=${encodeURIComponent(page.nextPageToken)}` : '';
  } while (pageToken);
  return tasks;
}

function googleTaskFor(body: TaskBody, isChange: boolean) {
  // Status is only sent for a submitted item, so a task the person ticked themselves is never un-ticked.
  return {
    title: body.title,
    notes: body.notes,
    // `due` is Google's scheduled date (the "date/time" field), set to the day the work was released. On a change an empty
    // one is sent as null so a date that is no longer right is cleared.
    ...(body.scheduled ? { due: `${body.scheduled}T00:00:00.000Z` } : isChange ? { due: null } : {}),
    deadline: {
      date: {
        year: Number(body.deadline.slice(0, 4)),
        month: Number(body.deadline.slice(5, 7)),
        day: Number(body.deadline.slice(8, 10)),
      },
    },
    ...(body.isDone ? { status: 'completed' } : {}),
  };
}

export async function addTask(listId: string, body: TaskBody) {
  await call('POST', `/lists/${encodeURIComponent(listId)}/tasks`, googleTaskFor(body, false));
}

export async function changeTask(listId: string, taskId: string, body: TaskBody) {
  await call('PATCH', `/lists/${encodeURIComponent(listId)}/tasks/${taskId}`, googleTaskFor(body, true));
}

export async function removeTask(listId: string, taskId: string) {
  try {
    await call('DELETE', `/lists/${encodeURIComponent(listId)}/tasks/${taskId}`);
  } catch (error) {
    // Already gone is fine.
    if (!(error instanceof GoogleApiError && (error.status === 404 || error.status === 410))) throw error;
  }
}
