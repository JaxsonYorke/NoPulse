import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';

// Decision 0036. The narrowest Google Calendar permission there is: the app may see and change only calendars it made itself,
// so it cannot read or touch the person's other calendars.
const calendarScope = 'https://www.googleapis.com/auth/calendar.app.created';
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
