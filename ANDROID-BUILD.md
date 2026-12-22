# MasrMap — Android Build Guide

## Live web version (try it in any browser, including a phone)

**https://happewton.github.io/MasrMap/** — GitHub Pages, deploys automatically on every push
to `main` that touches `masrmap/` (workflow: **Deploy to GitHub Pages**). The repo is public
so Pages can serve it; the game itself is fully offline-capable once loaded (service worker + PWA
install). No APK build is needed to try changes — edit, commit, push, refresh the page.

## Cloud build (APK)

The game is on GitHub at https://github.com/Happewton/MasrMap (private, account **Happewton**).
Every push to `main` (touching `masrmap/`, `android/` or the workflow) triggers a cloud build;
the finished APK is uploaded as the **MasrMap-debug-apk** artifact.

- View runs: https://github.com/Happewton/MasrMap/actions
- Download from CLI: `gh run download --repo Happewton/MasrMap -n MasrMap-debug-apk`
- Or trigger manually: Actions → Build Android APK → **Run workflow**

A ready APK is also kept locally at `C:\Users\Administrator\Desktop\MasrQuest\MasrMap-debug.apk`.

The project is now Android-ready: a full Capacitor 7 Android project lives in `android/`,
with all web assets, offline fonts, launcher icons and splash screens already generated and synced.

## What's already done (no action needed)

- `capacitor.config.json` — app id `com.masrquest.masrmap`, app name `MasrMap`, webDir `masrmap`
- `android/` — complete Gradle project (Gradle 9.8.2 wrapper included, minSdk 26 / targetSdk 37)
- Launcher icons + adaptive icons + full splash-screen set generated from the game's own Egypt artwork (`npx capacitor-assets generate`, 87 assets)
- Web assets synced into `android/app/src/main/assets/public/` (all JS, CSS, fonts, icons)
- PWA layer (`manifest.json`, `sw.js`) — also makes the game installable from a hosted URL

## Building the APK (one-time setup)

You need Android Studio (it bundles the JDK and Android SDK — nothing else to install):

1. Download Android Studio: https://developer.android.com/studio
2. First launch → follow the setup wizard (accepts SDK licenses, installs platform tools).

### Option A — build inside Android Studio (easiest)

1. Open Android Studio → **Open** → select `C:\Users\Administrator\Desktop\MasrQuest\android`
2. Let Gradle sync finish (first time downloads ~1 GB, be patient)
3. Menu **Build → Build App Bundle(s) / APK(s) → Build APK(s)**
4. APK appears at `android/app/build/outputs/apk/debug/app-debug.apk`
5. Click **locate** in the popup, copy it to your phone, tap to install
   (enable "Install unknown apps" for your file manager when asked)

### Option B — command line

```bat
:: in a terminal, from C:\Users\Administrator\Desktop\MasrQuest\android
set JAVA_HOME=C:\Program Files\Android\Android Studio\jbr
gradlew.bat assembleDebug
```

APK output: `android\app\build\outputs\apk\debug\app-debug.apk`

### Install via USB (optional)

Enable Developer options + USB debugging on the phone, plug in, then in Android Studio press **Run ▶** — or `gradlew.bat installDebug`.

## Everyday workflow after code changes

Edit files in `masrmap/`, then from the project root:

```bat
npx cap sync android
```

That's it — the Android project picks up the changes; rebuild the APK.

## Release build (when ready for distribution)

1. Generate a keystore once:
   `"%JAVA_HOME%\bin\keytool" -genkey -v -keystore masrmap.keystore -alias masrmap -keyalg RSA -keysize 2048 -validity 10000`
2. In `android/app/build.gradle` add a `signingConfigs.release` block pointing at it
3. `gradlew.bat assembleRelease` → signed APK in `app/build/outputs/apk/release/`
4. For Google Play you'll want an AAB instead: `gradlew.bat bundleRelease`

## GitHub Actions release (signed AAB + optional Play submission)

`.github/workflows/build-android-release.yml` is manual-only. It builds signed `app-release.apk` and `app-release.aab` files and uploads them as the `MasrMap-release` artifact.

Add these repository secrets under **Settings → Secrets and variables → Actions**:

- `ANDROID_KEYSTORE_BASE64`: base64-encoded upload keystore (`.jks` or `.keystore`).
- `ANDROID_KEYSTORE_PASSWORD`: keystore password.
- `ANDROID_KEY_ALIAS`: signing key alias.
- `ANDROID_KEY_PASSWORD`: signing key password.
- `PLAY_SERVICE_ACCOUNT_JSON`: service-account JSON with Android Publisher API access and Play Console release permission; required only for automatic Play submission.

For CLI setup, base64-encode the keystore and use `gh secret set ANDROID_KEYSTORE_BASE64 < masrmap-upload.keystore.base64`; use `gh secret set PLAY_SERVICE_ACCOUNT_JSON < play-service-account.json` for the Play credentials. Do not paste secrets into chat or commit them.

The workflow does not create a Play app or store listing. In Play Console, create `com.masrquest.masrmap`, complete the store listing, privacy policy, content rating, data safety, and other required declarations, then run **Build Android release** manually. Leave `submit_to_play` off to build artifacts only; enable it to upload the AAB and submit the Production track. Production may require review before it becomes visible.

For later releases, increment `versionCode` and update `versionName` in `android/app/build.gradle`; Play requires a higher version code than the previous upload.

## Notes

- The game is fully offline (fonts, audio, data all local); the `INTERNET` permission is kept only because Android's speech-synthesis voices may stream updates — the game works fine without any network.
- Version number for releases lives in `android/app/build.gradle` (`versionCode` / `versionName`).
