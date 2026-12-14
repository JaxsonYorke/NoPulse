// The last check before anything leaves the phone (decision 0033). It is a plain function with no PostHog import, so it
// can be tested. Error reports always go, but only their kind and where they happened. Usage events go only after the
// person has said yes. Anything not listed here is dropped, so a new PostHog automatic event can never leak by default.
export const exceptionEventName = '$exception';
export const usageEventNames = ['screen opened', 'feature used'];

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

export function filterAnalyticsEvent<T extends FilterableEvent>(event: T, hasUsageConsent: boolean): T | null {
  if (event.event === exceptionEventName) {
    return { ...event, properties: scrubExceptionProperties(event.properties ?? {}) };
  }
  if (hasUsageConsent && usageEventNames.includes(event.event)) {
    return event;
  }
  return null;
}
