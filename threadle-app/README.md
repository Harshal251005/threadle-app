# Threadle – Android app

This folder is the complete Android project for Threadle. The game lives in `www/index.html`, and `src/native.js` connects it to Android features: vibration, the share sheet, the back button, and AdMob ads.

Everything runs on the phone. There is no server, no login, and nothing to pay for monthly.

---

## 1. Install the tools (one time)

1. **Node.js** (the LTS version) from nodejs.org.
2. **Android Studio** (latest) from developer.android.com/studio. Open it once and let it finish downloading the Android SDK.

## 2. Choose your package name (do this first, it is permanent)

Your package name is your app's permanent ID on Google Play. It can never be changed after you upload, so pick it now, for example `com.yourname.threadle`.

Change it in these **two** places so they match:

- `capacitor.config.json` → `"appId"`
- `www/index.html` → `const APP_ID=...` (used for the link in shared results)

## 3. Create the Android project

Open a terminal in this folder and run:

```
npm install
npm run android:setup
npm run android:open
```

`android:setup` creates the `android/` folder, adds the AdMob settings, generates all icon and splash sizes from `resources/`, and copies the game in. Run it only once. Android Studio then opens the project. The first Gradle sync takes a few minutes.

## 4. Run it on your phone

1. On your phone: Settings > About phone > tap **Build number** 7 times, then turn on **USB debugging** in Developer options.
2. Connect the phone by USB, choose it in Android Studio's device menu, and press the green **Run** button.

Ads are in **test mode**. You'll see ads labelled "Test Ad". That's correct.

**Test on the cheapest Android phone you can borrow.** If it's smooth there, it's smooth everywhere.

## 5. Every time you change the game

Edit `www/index.html` (or `src/native.js`), then run:

```
npm run android:sync
```

and press **Run** again in Android Studio.

## 6. Switch to real ads (before release)

1. Create an account at admob.google.com and add an Android app.
2. Create two ad units: **Rewarded** (for hints) and **Interstitial** (between levels).
3. Paste your **app ID** (contains `~`) into `scripts/patch-android.js`, then run `node scripts/patch-android.js`.
4. Paste your two **ad unit IDs** (contain `/`) into `src/native.js` and set `USE_TEST_ADS = false`.
5. In AdMob > **Privacy & messaging**, create a **GDPR** message. The app already shows it to players who need it.
6. Run `npm run android:sync`.

⚠️ Never tap your own real ads. In AdMob > Settings > Test devices, add your phone so you always see test ads on it. Clicking your own ads can get your AdMob account banned.

Ad rules (in `src/native.js`): no interstitials before level 6, at most one every 4 levels, and never more often than every 2 minutes. Rewarded ads only play when the player taps for a hint.

## 7. Build the file you upload to Google Play

In Android Studio: **Build > Generate Signed App Bundle or APK > Android App Bundle**.

- Create a new key store when asked. **Back up the .jks file and its passwords** somewhere safe (cloud drive + USB). You need them for every future update.
- Choose **release**. The result is an `.aab` file, which is what you upload.

For each update, raise `versionCode` (1 → 2 → 3…) in `android/app/build.gradle`.

## 8. Publish on Google Play

1. Create a developer account at play.google.com/console ($25 one-time).
2. Create the app, then fill in:
   - **Privacy policy**: edit `PRIVACY_POLICY.md` with your name, email, and date, and put it on a free public page (Google Sites or GitHub Pages). Paste that URL in Play Console.
   - **Ads**: answer "Yes, my app contains ads".
   - **Data safety**: follow Google's guide "Data disclosure for AdMob" (search that phrase). The game itself collects nothing; AdMob collects device identifiers for advertising.
   - **Target audience**: choose 13 and older. (Targeting kids brings much stricter ad rules.)
   - **Content rating**: fill in the questionnaire (a puzzle game with no violence).
3. **Closed testing**: new personal accounts must have at least 12 testers opted in for 14 days in a row before production release. Invite friends and followers.
4. **Store listing**: icon (512×512, from `resources/icon-only.png`), feature graphic (1024×500), and at least 2 phone screenshots. Use keywords people search for in your description: *connect the dots, link colors, line puzzle, brain game, daily puzzle*.

## 9. Once a year

Google requires apps to target a recent Android version. Once a year, update the Capacitor packages (`npm install @capacitor/core@latest @capacitor/cli@latest @capacitor/android@latest`, plus plugins), run `npx cap sync android`, build, and upload. That's the only maintenance this app needs.

---

## What's where

| File | What it is |
|---|---|
| `www/index.html` | The whole game |
| `www/native.js` | Built from `src/native.js` – don't edit directly |
| `src/native.js` | Ads, vibration, share, back button |
| `scripts/patch-android.js` | AdMob app ID + portrait lock |
| `resources/` | Icon and splash artwork |
| `capacitor.config.json` | App name, package name, splash and status bar settings |
