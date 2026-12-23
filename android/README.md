# Android app

A small app that shows the [MarketAtlas India site](https://yuvi179.github.io/MarketAtlas-India/) full screen. Source links open in the phone's browser. After the first visit, the last edition also opens without a connection.

The content comes from the site, so the daily update reaches the app without a new release. A new release is needed only when something in this folder changes.

## Build it

You need JDK 17 or later and the Android SDK with platform 36. The easiest way is to open this folder in Android Studio.

```bash
./gradlew assembleDebug    # app/build/outputs/apk/debug/app-debug.apk
bash smoke-test.sh         # install and check it on a connected phone or emulator
```

GitHub builds the app and opens it on an emulator after every change in this folder. See the Android app workflow.

## Sign a release

Create `keystore.properties` in this folder. Git ignores it, and it must never be shared.

```properties
storeFile=/full/path/to/marketatlas-upload.jks
storePassword=...
keyAlias=upload
keyPassword=...
```

```bash
./gradlew assembleRelease  # an APK to install directly
./gradlew bundleRelease    # an AAB for Google Play
```

Raise `versionCode` in `app/build.gradle` for every release. Keep a backup of the key, because Android accepts an update only when it is signed with the same key.
