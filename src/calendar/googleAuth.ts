import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';

// Decision 0036. The narrowest Google Calendar permission there is: the app may see and change only calendars it made itself,
// so it cannot read or touch the person's other calendars.
const calendarScope = 'https://www.googleapis.com/auth/calendar.app.created';
// Google has no narrower Tasks permission: this one covers all of the person's task lists, but the app only ever touches the
// list it made, named Brightspace. Asked for only when the person turns the tasks option on.
const tasksScope = 'https://www.googleapis.com/auth/tasks';
let isConfigured = false;

function configure() {
  if (isConfigured) return;
  // No client id here: on Android Google matches the app by its package name and signing key (set up in the Google Cloud
  // project, see docs/guides/google-calendar-setup.md), so there is no secret in the code.
  GoogleSignin.configure({ scopes: [calendarScope] });
  isConfigured = true;
}

// Opens Google's own sign-in sheet. Returns the account's email to show, or null when the person backed out.
export async function connectGoogle(): Promise<string | null> {
  configure();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  try {
    const response = await GoogleSignin.signIn();
    return isSuccessResponse(response) ? response.data.user.email : null;
  } catch (error) {
    if (isErrorWithCode(error) && error.code === statusCodes.SIGN_IN_CANCELLED) return null;
    throw error;
  }
}

// The connected account's email, without showing anything, or null when nobody is connected.
export async function connectedGoogleEmail(): Promise<string | null> {
  configure();
  try {
    const response = await GoogleSignin.signInSilently();
    return response.type === 'success' ? response.data.user.email : null;
  } catch {
    return null;
  }
}

export async function disconnectGoogle() {
  configure();
  await GoogleSignin.signOut();
}

// A fresh access token for one request. Google's library renews it by itself when it has run out.
export async function googleAccessToken(): Promise<string> {
  configure();
  const { accessToken } = await GoogleSignin.getTokens();
  return accessToken;
}

export async function forgetGoogleAccessToken(token: string) {
  await GoogleSignin.clearCachedAccessToken(token);
}

// Asks Google (in its own sheet) to let the app use Tasks. False when the person backed out.
export async function allowGoogleTasks(): Promise<boolean> {
  configure();
  const response = await GoogleSignin.addScopes({ scopes: [tasksScope] });
  if (response?.type !== 'success') return false;
  // The saved token was made before this permission, so it is dropped and a new one is asked for next time.
  const { accessToken } = await GoogleSignin.getTokens();
  await GoogleSignin.clearCachedAccessToken(accessToken);
  return true;
}
