import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';

import { runNotificationCheck } from '../repository/notificationCheckRepository';
import { runSessionCheck } from '../repository/sessionCheckRepository';
import { isSessionTestRunning, runSessionTestTick } from '../repository/sessionTestRepository';

export const sessionCheckTaskName = 'session-check';

// Must be defined when the app's JavaScript loads (index.ts imports this file), because Android starts the task without
// any screen. Android decides the real time: the interval is only a minimum, and it is never shorter than 15 minutes.
TaskManager.defineTask(sessionCheckTaskName, async () => {
  // A running test decides for itself whether to ask Brightspace. With no test running, every tick is a plain keep-alive ping.
  if (isSessionTestRunning()) {
    await runSessionTestTick();
  } else {
    await runSessionCheck('background');
    // The same wake-up looks for new announcements, grades and feedback (phase 6).
    await runNotificationCheck();
  }
  return BackgroundTask.BackgroundTaskResult.Success;
});

export async function isSessionCheckScheduled(): Promise<boolean> {
  return TaskManager.isTaskRegisteredAsync(sessionCheckTaskName);
}

export async function startSessionChecks(): Promise<void> {
  await BackgroundTask.registerTaskAsync(sessionCheckTaskName, { minimumInterval: 15 });
}

export async function stopSessionChecks(): Promise<void> {
  await BackgroundTask.unregisterTaskAsync(sessionCheckTaskName);
}

// Android cancels a scheduled job when the app is force-stopped, but the task manager still says it is registered. Registering
// again each time the JavaScript loads puts the job back, and does nothing if it is already there.
isSessionCheckScheduled()
  .then((isScheduled) => (isScheduled ? startSessionChecks() : undefined))
  .catch(() => undefined);
