# Releasing a new version

Owner steps. Nothing here is done by the AI; the key and secrets are never shown in chat or committed.

## One time
1. Make the signing key (keep the file and both passwords somewhere safe **offline**; losing it means friends must uninstall to update):
   ```bash
   keytool -genkeypair -v -keystore nopulse-release.keystore -alias nopulse -keyalg RSA -keysize 2048 -validity 10000
   ```
2. GitHub → repo → Settings → Environments → New environment **release**. Add yourself under "Required reviewers". Under "Deployment
   branches and tags" allow only tags matching `v*`.
3. In that environment add secrets:
   - `NOPULSE_KEYSTORE_BASE64`: the keystore file as base64 (`base64 -i nopulse-release.keystore | pbcopy`)
   - `NOPULSE_KEYSTORE_PASSWORD`, `NOPULSE_KEY_ALIAS` (`nopulse`), `NOPULSE_KEY_PASSWORD`
4. Settings → Tags (rulesets): only you may create `v*` tags.
5. Google Cloud console → the Android OAuth client for `com.jaxsonyorke.nopulse`: add the release key's SHA-1
   (`keytool -list -v -keystore nopulse-release.keystore`). Without it, Google sign-in fails in release builds.
6. The first release APK is signed with a different key than a debug install: uninstall the old app once (back up first in
   Your data), then install.

## Each release
1. Write `release-notes/<version>.md` (what changed, for people). Optional but recommended.
2. Merge to `main`, then tag and push: `git tag v1.1.0 && git push origin v1.1.0`.
3. Approve the run on GitHub (environment protection). It builds, signs and publishes the release.
4. Open the app → About → Update on a phone to see it. Use a pre-release tag such as `v1.1.0-beta.1` to try the flow first (turn on
   "Include test versions").
