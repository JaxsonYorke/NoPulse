# Environment setup

Checked on 2026-11-30 on the owner's Mac. Re-check these after big tool updates.

## What is installed
| Tool | Found |
|---|---|
| macOS | 27.2.1, Apple M5 (arm64) |
| Node / npm | 22.22.3 / 10.9.8 |
| Git | 2.54.0 (Apple Git) |
| Java | JDK 21 (Oracle 21.0.11) at `/Library/Java/JavaVirtualMachines/jdk-21.jdk`. `JAVA_HOME` is not set. |
| Android SDK | `ANDROID_HOME` and `ANDROID_SDK_ROOT` both point to `~/Library/Android/sdk` |
| SDK platforms | android-31, 33, 35, 36, 36.1 |
| Build tools | 35.0.0, 36.0.0, 36.1.0, 37.0.0 |
| NDK / CMake | NDK 27.1.12297006, CMake installed |
| Emulator | Installed, with an arm64-v8a system image |
| `adb` | On PATH (`~/Library/Android/sdk/platform-tools/adb`) |
| GitHub CLI | The personal account is the active one (see `git-workflow.md`) |

## Rules for AI tools
- `adb devices` (listing) is fine. Never run `adb shell`, `adb install`, or anything else against a
  connected phone: it is the owner's daily phone.
- Do not install SDKs or system packages without asking.

## How the Android app will be run
Not decided yet. Candidates are the emulator or a real phone with USB debugging. See `plans/roadmap.md`.
