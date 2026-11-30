# Testing the login on a real phone

The login is built but has never run against Dal's real sign-in. This guide is for the owner's Samsung
phone. Do the steps yourself: AI tools must not install anything on the phone (see `AGENTS.md`).

## Build and install a debug APK
1. Connect the phone with USB debugging on. `adb devices` should list it.
2. `npm install`
3. `cd android && ./gradlew assembleDebug`
4. The APK is at `android/app/build/outputs/apk/debug/app-debug.apk`. To build and install on the
   connected phone in one step, run `npm run android` instead of steps 3 and 4.

A debug build loads its JavaScript from the dev server, so run `npm start` on the Mac and keep the
phone and Mac on the same network (or use `adb reverse tcp:8081 tcp:8081`).

## What to check, and what to write down
Write the results in `plans/open-questions.md` or the findings guide.

| # | Check | Write down |
|---|---|---|
| a | Open the app. You should see Dal's sign-in page. Sign in with Dal's Microsoft page, including MFA. | Did it work in the WebView? Any step that failed or looked wrong (blank page, loop, MFA prompt that could not complete)? |
| b | After sign-in, the app should switch to the four tabs by itself. | How long after the last page did it switch? Did it ever stay on a Brightspace page instead? |
| c | Fully close the app (swipe it away) and open it again. | Does it go straight to the tabs (session kept) or to the sign-in page? |
| d | Reopen the app after several hours, then the next day. | The date and time you signed in, and the date and time it first asked you to sign in again. This is the session lifetime. Also whether MFA was asked again. |
| e | Turn on airplane mode, fully close the app, open it. | You should see "Could not reach Brightspace" and a Try again button, not the sign-in page. Turn airplane mode off and press Try again: you should get back in without signing in. |
| f | Does `fetch` share the WebView's cookies on Android? | If (b) works, it does: the who-am-I request is made with `fetch`, not in the WebView. If you reach the sign-in page again right after signing in, it does not, and a cookie library is needed (decision 0003). |

## Known gaps
- There is no sign-out button. To test signing in again, clear the app's data in Android settings
  (Apps, NoPulse, Storage, Clear data).
- The session is checked when the app opens and when the sign-in page moves to another Brightspace page.
  An expired session is not noticed while the app is already open.
