# 0010: How the app decides whether you are signed in

Date: 2026-11-30. Status: accepted, needs device testing. Builds on 0003.

## Decision
- **Signed in means** `GET /d2l/api/lp/1.64/users/whoami` returns valid JSON with the user's fields.
  A non-OK status, a body that is not JSON (Brightspace can answer 200 with the login page), or JSON
  that fails the Zod check all count as signed out.
- **Offline is not signed out.** A network failure makes the check fail with an error instead of
  returning "signed out". The app then shows "Could not reach Brightspace" with a Try again button,
  not the sign-in page.
- **Screens are gated with the static API `if`.** `Login` exists only when signed out. `Main` and
  `Course` exist only when signed in. When the check result changes, the navigator switches by itself,
  so no screen navigates manually. The `if` hooks are `useIsSignedIn` and `useIsSignedOut`, both
  built on `useSession` (a TanStack Query check with the key `['session']`).
- **No sign-out yet.** Clearing the WebView's cookies needs a cookie library, which is not approved.
  Until that is decided, the only way to sign out is to clear the app's data in Android settings.
- **The WebView is not limited to certain hosts.** Dal sign-in goes through Microsoft's sign-in pages
  and MFA, so an allow-list would break it. The check runs only when a page on `dal.brightspace.com`
  (not under `/d2l/login`) finishes loading.

## Reasons
- Asking Brightspace directly is the only reliable way to know if the session still works. Cookies
  cannot be inspected from JavaScript and may be expired anyway.
- Treating a network error as "signed out" would send the owner to the sign-in page every time the
  phone is offline.
- The static `if` keeps the rule in one place (`navigation/RootStack.tsx`) and avoids manual
  `navigate` calls that can go wrong.

## Not verified
Nothing here has run against the real Dal sign-in. See `guides/login-device-test.md`.

## Revisit when
The device test shows `fetch` does not share the WebView's cookies (then a cookie library is needed,
see 0003), or sign-out is built.
