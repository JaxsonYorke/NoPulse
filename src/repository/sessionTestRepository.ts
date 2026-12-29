import Storage from 'expo-sqlite/kv-store';

import { readLastSignedInAt } from '../db/sessionLog';
import { runSessionCheck } from './sessionCheckRepository';

// The two session experiments from decision 0024, run by the background task.
// - idle: stay quiet and ask "who am I" after longer and longer gaps. The first gap that finds the session ended
//   brackets the idle timeout.
// - keepAlive: ask every tick (about every 15 minutes). If the session outlives the idle timeout found above, pings work.
// Each ends by itself when the session ends, and keeps its result. It only records times and yes/no answers.
export type SessionTestMode = 'idle' | 'keepAlive';

export type SessionTest = {
  mode: SessionTestMode;
  startedAt: number;
  // Idle test only: which gap (index into idleGapMinutes) the next probe waits for.
  gapIndex: number;
  finishedAt?: number;
  outcome?: string;
};

// Minutes of silence before each probe. Android may run a tick late, so the real gap is measured and written in the outcome.
export const idleGapMinutes = [15, 30, 60, 120, 240, 480, 720, 1440];

const sessionTestKey = 'sessionTest';

export function readSessionTest(): SessionTest | null {
  const saved = Storage.getItemSync(sessionTestKey);
  return saved ? (JSON.parse(saved) as SessionTest) : null;
}

function writeSessionTest(test: SessionTest | null) {
  if (test === null) {
    Storage.removeItemSync(sessionTestKey);
  } else {
    Storage.setItemSync(sessionTestKey, JSON.stringify(test));
  }
}

export function isSessionTestRunning(): boolean {
  const test = readSessionTest();
  return test !== null && test.finishedAt === undefined;
}

// Starts a test. The person should have just signed in. The first check is the baseline and must say signed in.
export async function startSessionTest(mode: SessionTestMode): Promise<boolean> {
  const result = await runSessionCheck('probe', { autoRefresh: false });
  if (result !== 'signedIn') {
    return false;
  }
  writeSessionTest({ mode, startedAt: Date.now(), gapIndex: 0 });
  return true;
}

export function stopSessionTest() {
  writeSessionTest(null);
}

function finish(test: SessionTest, outcome: string) {
  writeSessionTest({ ...test, finishedAt: Date.now(), outcome });
}

function minutesBetween(from: number, to: number): number {
  return Math.round((to - from) / 60000);
}

// One step of the running test, called by the background task. A test that is not running does nothing.
export async function runSessionTestTick(): Promise<void> {
  const test = readSessionTest();
  if (!test || test.finishedAt !== undefined) {
    return;
  }
  const now = Date.now();

  if (test.mode === 'keepAlive') {
    const result = await runSessionCheck('probe', { autoRefresh: false });
    if (result === 'signedOut') {
      finish(
        test,
        `Session ended ${minutesBetween(test.startedAt, now)} minutes after the test started, with a check every tick.`,
      );
    }
    return;
  }

  const lastSignedIn = (await readLastSignedInAt()) ?? test.startedAt;
  const quietMinutes = minutesBetween(lastSignedIn, now);
  const wantedMinutes = idleGapMinutes[test.gapIndex];
  if (quietMinutes < wantedMinutes) {
    return;
  }
  const result = await runSessionCheck('probe', { autoRefresh: false });
  if (result === 'signedOut') {
    const survived = test.gapIndex === 0 ? 0 : idleGapMinutes[test.gapIndex - 1];
    finish(
      test,
      `Idle timeout: still signed in after ${survived} minutes of silence, ended by ${quietMinutes} minutes.`,
    );
  } else if (result === 'signedIn') {
    if (test.gapIndex + 1 >= idleGapMinutes.length) {
      finish(test, `Still signed in after ${quietMinutes} minutes of silence, the longest gap tested.`);
    } else {
      writeSessionTest({ ...test, gapIndex: test.gapIndex + 1 });
    }
  }
}
