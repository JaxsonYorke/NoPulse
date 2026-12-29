import { requestWhoAmI } from '../api/whoAmIRequest';
import { appendSessionLog, SessionCheckResult, SessionCheckSource } from '../db/sessionLog';

// Writes one line to the session log. A log problem (for example nobody is signed in, so there is no database) must never
// break the thing being logged, so it is swallowed.
export async function recordSessionCheck(source: SessionCheckSource, result: SessionCheckResult): Promise<void> {
  try {
    await appendSessionLog(source, result);
  } catch {
    // Nothing to do: the log is only for testing.
  }
}

// Asks Brightspace "who am I" once and logs the answer. Used by the background task and the Check now button.
// It does not change what the app thinks about the session. It only measures.
export async function runSessionCheck(
  source: SessionCheckSource,
  options?: { autoRefresh?: boolean },
): Promise<SessionCheckResult> {
  let result: SessionCheckResult;
  try {
    result = (await requestWhoAmI(options)) === null ? 'signedOut' : 'signedIn';
  } catch {
    // A network failure says nothing about the session.
    result = 'offline';
  }
  await recordSessionCheck(source, result);
  return result;
}
