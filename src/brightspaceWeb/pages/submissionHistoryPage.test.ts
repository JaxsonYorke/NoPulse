import { FormatError } from '../../api/brightspaceErrors';
import { halifaxTimestamp } from '../../utils/halifaxTime';
import {
  submissionHistoryEmptySample,
  submissionHistoryManyFilesSample,
  submissionHistorySample,
} from '../samples/submissionHistorySamples';
import { parseSubmissionHistory } from './submissionHistoryPage';

jest.mock('../../api/analytics', () => ({ reportApiProblem: jest.fn() }));
jest.mock('../brightspaceWebGet', () => ({ brightspaceWebGet: jest.fn() }));

describe('parseSubmissionHistory', () => {
  it('reads every submission time in the Dal time zone', () => {
    expect(parseSubmissionHistory(submissionHistorySample, 'p')).toEqual([
      halifaxTimestamp(2026, 12, 4, 21, 58),
      halifaxTimestamp(2026, 12, 5, 0, 5),
    ]);
  });

  it('counts a submission with several files once, skipping the blank continuation rows', () => {
    expect(parseSubmissionHistory(submissionHistoryManyFilesSample, 'p')).toEqual([
      halifaxTimestamp(2026, 11, 13, 21, 0),
    ]);
  });

  it('answers an empty list when the table has no submissions', () => {
    expect(parseSubmissionHistory(submissionHistoryEmptySample, 'p')).toEqual([]);
  });

  it('throws a FormatError when the table is gone, so a changed page is not read as "not submitted"', () => {
    expect(() => parseSubmissionHistory('<html><body>Sign in</body></html>', 'p')).toThrow(FormatError);
  });

  it('throws a FormatError when the date column is gone or a date is not in the expected form', () => {
    const noColumn = '<table summary="file submissions"><tr><th>Submission ID</th></tr></table>';
    const badDate =
      '<table summary="file submissions"><tr><th>Date Submitted</th></tr><tr><td>yesterday</td></tr></table>';
    expect(() => parseSubmissionHistory(noColumn, 'p')).toThrow(FormatError);
    expect(() => parseSubmissionHistory(badDate, 'p')).toThrow(FormatError);
  });
});
