import {
  apiProblemEvent,
  featureUsedEvent,
  isApiCallName,
  isFeatureName,
  isScreenName,
  screenOpenedEvent,
} from './analyticsEvents';

// The last check before anything leaves the phone (decision 0033). It is a plain function with no PostHog import, so it
// can be tested. Error reports always go, but only their kind and where they happened. So do reports of a refused
// Brightspace request (the kind of request and a status number only). Usage events go only after the
// person has said yes, only when their name is on the lists in analyticsEvents.ts, and with only that one value besides
// PostHog's own `$` properties (app version, phone model). Anything else is dropped, so a new PostHog automatic event
// can never leak by default.
export const exceptionEventName = '$exception';

type FilterableEvent = { event: string; properties?: Record<string, unknown> };

// The error's own text can quote something from Brightspace (a failed validation can name the value it got), so the
// text, the steps before the error and the component stack are removed. The kind and the stack frames stay.
// `$exception_list` entries are replaced, not edited, so nothing is left behind by accident.
function scrubExceptionProperties(properties: Record<string, unknown>): Record<string, unknown> {
  const scrubbed = { ...properties };
  delete scrubbed.$exception_values;
  delete scrubbed.$exception_steps;
  delete scrubbed.$exception_component_stack;
  if (Array.isArray(scrubbed.$exception_list)) {
    scrubbed.$exception_list = scrubbed.$exception_list.map((entry: unknown) =>
      typeof entry === 'object' && entry !== null ? { ...entry, value: '' } : entry,
    );
  }
  return scrubbed;
}

// Keeps PostHog's own `$` properties and the single named value, and nothing else.
function onlyKnownProperties(properties: Record<string, unknown>, key: string, value: string): Record<string, unknown> {
  const kept: Record<string, unknown> = { [key]: value };
  for (const name of Object.keys(properties)) {
    if (name.startsWith('$')) {
      kept[name] = properties[name];
    }
  }
  return kept;
}

export function filterAnalyticsEvent<T extends FilterableEvent>(event: T, hasUsageConsent: boolean): T | null {
  if (event.event === exceptionEventName) {
    return { ...event, properties: scrubExceptionProperties(event.properties ?? {}) };
  }
  const properties = event.properties ?? {};
  // A refused Brightspace request is reported like an error, always: only the fixed kind of request and a status number.
  if (event.event === apiProblemEvent && isApiCallName(properties.call) && typeof properties.status === 'number') {
    const kept: Record<string, unknown> = { call: properties.call, status: properties.status };
    for (const name of Object.keys(properties)) {
      if (name.startsWith('$')) kept[name] = properties[name];
    }
    return { ...event, properties: kept };
  }
  if (!hasUsageConsent) {
    return null;
  }
  if (event.event === screenOpenedEvent && isScreenName(properties.screen)) {
    return { ...event, properties: onlyKnownProperties(properties, 'screen', properties.screen) };
  }
  if (event.event === featureUsedEvent && isFeatureName(properties.feature)) {
    return { ...event, properties: onlyKnownProperties(properties, 'feature', properties.feature) };
  }
  return null;
}
