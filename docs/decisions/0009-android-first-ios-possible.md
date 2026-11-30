# 0009: Android first, keep iOS buildable

Date: 2026-11-30. Status: accepted. Changes part of 0001 ("Android only").

## Decision
Android is the main target and the only one tested. The app is not published to any app store.
Friends (other Dal students) get an APK. iOS stays possible but is not the focus: anyone who wants it
builds it themselves on their own Mac.

- `app.json` has an iOS bundle id (a placeholder, like the Android package id in 0008) and lists `ios`.
- `ios/` is not committed. It is generated with `npx expo prebuild --platform ios` and built in Xcode.
- Shared screens and logic avoid Android-only code. Android-only things (such as phase 4 widgets) stay in
  their own files.

## Reasons
- No store means no review process and no fees. An APK is the simplest way to share with Android friends.
- Some friends use iPhones, so the door is left open without paying the cost of maintaining iOS now.

## Things to know (from general knowledge, not verified for this project)
- Building for an iPhone needs a Mac with Xcode. A free Apple ID produces builds that expire after about 7
  days. A paid developer account or TestFlight lasts longer.
- On iOS the WebView keeps its cookies separately from `fetch`, so session reuse (decision 0003) probably
  needs a cookie-sync step there. Untested.
- The Android release build is still signed with the debug key (see 0008). Fine for sharing an APK with
  friends. Set up a real release key if that ever matters.

## Consequences
- Each person uses their own Dal account on their own phone. Nothing is sent to a server or to anyone else.
  The Brightspace safety rules in `AGENTS.md` are reworded to say this.
- The app is Dal specific (`dal.brightspace.com`). Other schools would need a configurable address. Not planned.
- More users makes it more important to finish reading Dal's acceptable use policy (still open).

## Revisit when
A friend first tries an iOS build, or something Android-only is needed in shared code.
