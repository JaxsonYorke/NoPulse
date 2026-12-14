import { requestWhoAmI } from './whoAmIRequest';

function answerWith(status: number, body: string) {
  globalThis.fetch = jest.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    text: async () => body,
  }) as unknown as typeof fetch;
}

describe('requestWhoAmI', () => {
  it('returns the JSON when signed in', async () => {
    answerWith(200, '{"Identifier":"1"}');
    expect(await requestWhoAmI()).toEqual({ Identifier: '1' });
  });

  it('returns null for 401, 403 and the HTML login page', async () => {
    answerWith(401, '');
    expect(await requestWhoAmI()).toBeNull();
    answerWith(403, '');
    expect(await requestWhoAmI()).toBeNull();
    answerWith(200, '<html>Login</html>');
    expect(await requestWhoAmI()).toBeNull();
  });

  it('throws, instead of saying signed out, for a busy or broken server', async () => {
    answerWith(429, '');
    await expect(requestWhoAmI()).rejects.toThrow();
    answerWith(503, '');
    await expect(requestWhoAmI()).rejects.toThrow();
  });
});
