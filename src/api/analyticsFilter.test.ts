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
    expect(filterAnalyticsEvent(screen, true)).toEqual(screen);
  });

  it("keeps only the named value and PostHog's own $ properties on a usage event", () => {
    const feature = {
      event: 'feature used',
      properties: { feature: 'course pinned', courseName: 'SMPL 3101', $app_version: '1.0.0' },
    };
    expect(filterAnalyticsEvent(feature, true)?.properties).toEqual({
      feature: 'course pinned',
      $app_version: '1.0.0',
    });
  });

  it('drops a usage event whose name is not on the list', () => {
    expect(
      filterAnalyticsEvent({ event: 'feature used', properties: { feature: 'opened SMPL 3101' } }, true),
    ).toBeNull();
    expect(filterAnalyticsEvent({ event: 'screen opened', properties: { screen: 'Course' } }, true)).toBeNull();
    expect(filterAnalyticsEvent({ event: 'feature used' }, true)).toBeNull();
  });

  it('drops every event that is not listed, even with consent', () => {
    expect(filterAnalyticsEvent({ event: '$autocapture' }, true)).toBeNull();
    expect(filterAnalyticsEvent({ event: '$identify' }, true)).toBeNull();
    expect(filterAnalyticsEvent({ event: 'Application Opened' }, true)).toBeNull();
  });

  it('always sends a refused-request report, with only the kind and the status number', () => {
    const event = {
      event: 'api problem',
      properties: { call: 'assignment submissions', status: 403, path: 'le/1.100/442821/x', $app_version: '1.0' },
    };
    expect(filterAnalyticsEvent(event, false)?.properties).toEqual({
      call: 'assignment submissions',
      status: 403,
      $app_version: '1.0',
    });
  });

  it('drops a refused-request report whose kind is not on the list', () => {
    expect(
      filterAnalyticsEvent({ event: 'api problem', properties: { call: 'le/1.100/442821/x', status: 403 } }, true),
    ).toBeNull();
  });
});
