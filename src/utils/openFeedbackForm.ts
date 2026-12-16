import * as Application from 'expo-application';
import { Linking, Platform } from 'react-native';

const repositoryUrl = 'https://github.com/JaxsonYorke/NoPulse';

export type FeedbackKind = 'bug' | 'idea';

export const feedbackKinds: Record<FeedbackKind, { label: string; about: string; template: string; word: string }> = {
  bug: {
    label: 'Something is broken',
    about: 'Crashes, wrong information, things that do not work',
    template: 'bug_report.yml',
    word: 'a bug',
  },
  idea: {
    label: 'I have an idea',
    about: 'A feature or a change you would like',
    template: 'idea.yml',
    word: 'an idea',
  },
};

// Longer text is cut, because the whole form travels in the link and very long links are refused.
const longestText = 4000;

type FeedbackLink = {
  kind: FeedbackKind;
  // The app and Android version and the screen the person came from. Never a name, course or grade.
  includePhoneDetails: boolean;
  screenName?: string;
  text?: string;
};

// The GitHub issue form for a kind, with the fields the app can fill in already filled. Nothing is posted until the person
// presses the button on GitHub (see .github/ISSUE_TEMPLATE for the field ids).
export function feedbackUrl({ kind, includePhoneDetails, screenName, text }: FeedbackLink) {
  const fields: Record<string, string> = { template: feedbackKinds[kind].template };
  if (text) fields[kind === 'bug' ? 'what-happened' : 'idea'] = text.slice(0, longestText);
  if (includePhoneDetails) {
    fields['app-version'] = Application.nativeApplicationVersion ?? '1.0.0';
    fields['android-version'] = `Android ${Platform.Version}`;
    if (screenName) fields.screen = screenName;
  }
  const query = Object.entries(fields)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');
  return `${repositoryUrl}/issues/new?${query}`;
}

export const reportsUrl = `${repositoryUrl}/issues`;

// The plain old way kept for rows that go straight to the form: only the app and Android version are filled in.
export function openFeedbackForm() {
  return Linking.openURL(feedbackUrl({ kind: 'bug', includePhoneDetails: true }));
}
