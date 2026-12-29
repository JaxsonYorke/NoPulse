import { z } from 'zod';

import { brightspaceGet } from './brightspaceGet';
import { FormatError, HttpError, SignedOutError } from './brightspaceErrors';
import { requestWhoAmI } from './whoAmIRequest';

jest.mock('./analytics', () => ({ reportApiProblem: jest.fn() }));
jest.mock('./apiCallName', () => ({ apiCallNameFor: () => 'test' }));
jest.mock('./requestDebugLogger', () => ({
  fetchWithRequestLogging: (_label: string, _method: string, send: () => Promise<Response>) => send(),
}));
jest.mock('./requestQueue', () => ({
  enqueueRequest: (_path: string, task: () => Promise<unknown>) => task(),
}));
jest.mock('./whoAmIRequest', () => ({ requestWhoAmI: jest.fn() }));

const mockedRequestWhoAmI = jest.mocked(requestWhoAmI);
const responseSchema = z.object({ Identifier: z.string() });

function answerWith(...responses: { status: number; body: string }[]) {
  globalThis.fetch = jest.fn().mockImplementation(async () => {
    const response = responses.shift();
    if (!response) {
      throw new Error('Unexpected fetch call');
    }
    return {
      ok: response.status >= 200 && response.status < 300,
      status: response.status,
      text: async () => response.body,
    };
  }) as unknown as typeof fetch;
}

describe('brightspaceGet authentication handling', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('raises SignedOutError for 401 only when who-am-I remains unauthenticated', async () => {
    answerWith({ status: 401, body: '' });
    mockedRequestWhoAmI.mockResolvedValue(null);

    await expect(brightspaceGet('lp/test/path', responseSchema)).rejects.toBeInstanceOf(SignedOutError);
    expect(mockedRequestWhoAmI).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it('retries a 401 once after who-am-I confirms the session', async () => {
    answerWith(
      { status: 401, body: '' },
      { status: 200, body: '{"Identifier":"1"}' },
    );
    mockedRequestWhoAmI.mockResolvedValue({ Identifier: '1' });

    await expect(brightspaceGet('lp/test/path', responseSchema)).resolves.toEqual({ Identifier: '1' });
    expect(mockedRequestWhoAmI).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });

  it('does not retry a second 401 or call it signed out', async () => {
    answerWith({ status: 401, body: '' }, { status: 401, body: '' });
    mockedRequestWhoAmI.mockResolvedValue({ Identifier: '1' });

    await expect(brightspaceGet('lp/test/path', responseSchema)).rejects.toMatchObject({
      constructor: HttpError,
      status: 401,
    });
    expect(mockedRequestWhoAmI).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });

  it('confirms an HTML login response before treating it as signed out', async () => {
    answerWith({ status: 200, body: '<html>Login</html>' });
    mockedRequestWhoAmI.mockResolvedValue(null);

    await expect(brightspaceGet('lp/test/path', responseSchema)).rejects.toBeInstanceOf(SignedOutError);
    expect(mockedRequestWhoAmI).toHaveBeenCalledTimes(1);
  });

  it('retries HTML once after who-am-I confirms the session', async () => {
    answerWith(
      { status: 200, body: '<html>Login</html>' },
      { status: 200, body: '{"Identifier":"1"}' },
    );
    mockedRequestWhoAmI.mockResolvedValue({ Identifier: '1' });

    await expect(brightspaceGet('lp/test/path', responseSchema)).resolves.toEqual({ Identifier: '1' });
    expect(mockedRequestWhoAmI).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });

  it('does not call a confirmed session signed out if the retry still returns HTML', async () => {
    answerWith(
      { status: 200, body: '<html>Login</html>' },
      { status: 200, body: '<html>Login</html>' },
    );
    mockedRequestWhoAmI.mockResolvedValue({ Identifier: '1' });

    await expect(brightspaceGet('lp/test/path', responseSchema)).rejects.toBeInstanceOf(FormatError);
    expect(mockedRequestWhoAmI).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });
});