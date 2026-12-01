// Adds the AdMob app ID and portrait lock to the generated Android project.
// Run automatically by `npm run android:setup`. Safe to run more than once.
const fs = require('fs');
const path = require('path');

// ======== PASTE YOUR ADMOB *APP* ID HERE BEFORE RELEASE (it contains a "~") ========
// This default is Google's official test app ID.
const ADMOB_APP_ID = 'ca-app-pub-3940256099942544~3347511713';
// ====================================================================================

const root = path.join(__dirname, '..', 'android', 'app', 'src', 'main');
const manifestPath = path.join(root, 'AndroidManifest.xml');
const stringsPath = path.join(root, 'res', 'values', 'strings.xml');

let manifest = fs.readFileSync(manifestPath, 'utf8');
if (!manifest.includes('com.google.android.gms.ads.APPLICATION_ID')) {
  manifest = manifest.replace(
    /<application([^>]*)>/,
    `<application$1>\n\n        <meta-data\n            android:name="com.google.android.gms.ads.APPLICATION_ID"\n            android:value="@string/admob_app_id" />\n`
  );
}
// Portrait only: the board is designed for one-handed portrait play.
if (!manifest.includes('android:screenOrientation')) {
  manifest = manifest.replace(/<activity\b/, '<activity\n            android:screenOrientation="portrait"');
}
fs.writeFileSync(manifestPath, manifest);

let strings = fs.readFileSync(stringsPath, 'utf8');
if (strings.includes('name="admob_app_id"')) {
  strings = strings.replace(/<string name="admob_app_id">[^<]*<\/string>/, `<string name="admob_app_id">${ADMOB_APP_ID}</string>`);
} else {
  strings = strings.replace('</resources>', `    <string name="admob_app_id">${ADMOB_APP_ID}</string>\n</resources>`);
}
fs.writeFileSync(stringsPath, strings);

console.log('✔ Android project patched (AdMob app ID + portrait mode).');
