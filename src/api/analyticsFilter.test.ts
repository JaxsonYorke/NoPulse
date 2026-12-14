import { filterAnalyticsEvent } from './analyticsFilter';

describe('filterAnalyticsEvent', () => {
  const errorEvent = {
    event: '$exception',
    properties: {
      $exception_values: ['Expected number, received "Alice Smith"'],
      $exception_steps: [{ message: 'opened SMPL 3101' }],
      $exception_component_stack: 'in GradesScreen',
      $exception_list: [
        {
          type: 'ZodError',
          value: 'Expected number, received "Alice Smith"',
          stacktrace: { frames: [{ function: 'parse' }] },
        },
      ],
      $app_version: '1.0.0',
    },
  };

  it('sends error reports even without consent, with the text removed', () => {
    const result = filterAnalyticsEvent(errorEvent, false);
    expect(result?.properties).toEqual({
      $exception_list: [{ type: 'ZodError', value: '', stacktrace: { frames: [{ function: 'parse' }] } }],
      $app_version: '1.0.0',
    });
    expect(JSON.stringify(result)).not.toContain('Alice');
  });

  it('does not change the event it was given', () => {
    filterAnalyticsEvent(errorEvent, true);
    expect(JSON.stringify(errorEvent)).toContain('Alice Smith');
  });

  it('drops usage events until the person says yes', () => {
    const screen = { event: 'screen opened', properties: { screen: 'Courses' } };
    expect(filterAnalyticsEvent(screen, false)).toBeNull();
    expect(filterAnalyticsEvent(screen, true)).toBe(screen);
  });

  it('drops every event that is not listed, even with consent', () => {
    expect(filterAnalyticsEvent({ event: '$autocapture' }, true)).toBeNull();
    expect(filterAnalyticsEvent({ event: '$identify' }, true)).toBeNull();
    expect(filterAnalyticsEvent({ event: 'Application Opened' }, true)).toBeNull();
  });
});
