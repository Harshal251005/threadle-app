/*
 * Threadle – native bridge.
 * Bundled into www/native.js by `npm run build`.
 * The game (www/index.html) only talks to window.Native, so it also still runs in a normal browser.
 */
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { SplashScreen } from '@capacitor/splash-screen';
import {
  AdMob,
  AdmobConsentStatus,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';

/* ================== AD SETTINGS – EDIT BEFORE RELEASE ==================
 * While USE_TEST_ADS is true, Google's official test ads are shown.
 * NEVER tap your own real ads – AdMob can ban your account for it.
 * Before publishing: set USE_TEST_ADS = false and paste your own ad unit IDs,
 * then run `npm run android:sync`.
 */
const USE_TEST_ADS = true;
const AD_UNITS = USE_TEST_ADS
  ? {
      rewarded: 'ca-app-pub-3940256099942544/5224354917',
      interstitial: 'ca-app-pub-3940256099942544/1033173712',
    }
  : {
      rewarded: 'ca-app-pub-XXXXXXXXXXXXXXXX/RRRRRRRRRR',
      interstitial: 'ca-app-pub-XXXXXXXXXXXXXXXX/IIIIIIIIII',
    };
const INTERSTITIAL_EVERY = 4;           // at most one interstitial every 4 solved levels
const INTERSTITIAL_MIN_GAP_MS = 120000; // and never more often than every 2 minutes
const NO_INTERSTITIAL_BEFORE_LEVEL = 6; // let new players get hooked first
/* ====================================================================== */

const isNative = Capacitor.isNativePlatform();
let adsReady = false;
let rewardedLoaded = false;
let interstitialLoaded = false;
let lastInterstitial = Date.now();
let privacyRequired = false;

async function loadRewarded() {
  if (!adsReady || rewardedLoaded) return;
  try { await AdMob.prepareRewardVideoAd({ adId: AD_UNITS.rewarded }); rewardedLoaded = true; }
  catch (e) { rewardedLoaded = false; setTimeout(loadRewarded, 60000); }
}
async function loadInterstitial() {
  if (!adsReady || interstitialLoaded) return;
  try { await AdMob.prepareInterstitial({ adId: AD_UNITS.interstitial }); interstitialLoaded = true; }
  catch (e) { interstitialLoaded = false; setTimeout(loadInterstitial, 60000); }
}

async function initAds() {
  if (!isNative) return;
  try {
    await AdMob.initialize();
    // Google's consent form (required for players in the EU/UK). Configure the message in AdMob > Privacy & messaging.
    let info = await AdMob.requestConsentInfo();
    if (info.status === AdmobConsentStatus.REQUIRED && info.isConsentFormAvailable) {
      info = await AdMob.showConsentForm();
    }
    privacyRequired = info.privacyOptionsRequirementStatus === 'REQUIRED';
    if (!info.canRequestAds) return;
    adsReady = true;
    // Load ads in the background a few seconds after launch so startup stays fast.
    setTimeout(() => { loadRewarded(); loadInterstitial(); }, 3000);
  } catch (e) {
    console.warn('Ads unavailable', e);
  }
}

const Native = {
  isNative,

  haptic(kind) {
    if (!isNative) {
      if (navigator.vibrate) try { navigator.vibrate(kind === 'success' ? [20, 40, 20] : 10); } catch (_) {}
      return;
    }
    if (kind === 'success') Haptics.notification({ type: NotificationType.Success }).catch(() => {});
    else Haptics.impact({ style: kind === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {});
  },

  async share(text) {
    if (isNative) { try { await Share.share({ text }); return 'shared'; } catch (e) { return 'cancelled'; } }
    if (navigator.share) { try { await navigator.share({ text }); return 'shared'; } catch (e) { return 'cancelled'; } }
    try { await navigator.clipboard.writeText(text); return 'copied'; } catch (e) { return 'failed'; }
  },

  ads: {
    get available() { return adsReady; },
    get privacyRequired() { return privacyRequired; },

    /** Resolves true only if the player watched the ad to the end. */
    showRewarded() {
      return new Promise(async (resolve) => {
        if (!adsReady) return resolve(false);
        if (!rewardedLoaded) {
          await loadRewarded();
          if (!rewardedLoaded) return resolve(false);
        }
        let rewarded = false;
        let finished = false;
        const handles = [];
        const done = () => {
          if (finished) return;
          finished = true;
          handles.forEach((h) => h.remove());
          rewardedLoaded = false;
          loadRewarded();
          resolve(rewarded);
        };
        handles.push(await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => { rewarded = true; }));
        handles.push(await AdMob.addListener(RewardAdPluginEvents.Dismissed, done));
        handles.push(await AdMob.addListener(RewardAdPluginEvents.FailedToShow, done));
        try { await AdMob.showRewardVideoAd(); } catch (e) { done(); }
      });
    },

    /** Called after each solved level. Shows an interstitial only when the rules above allow it. */
    async levelCompleted(level) {
      if (!adsReady || !interstitialLoaded) return;
      if (level < NO_INTERSTITIAL_BEFORE_LEVEL || level % INTERSTITIAL_EVERY !== 0) return;
      if (Date.now() - lastInterstitial < INTERSTITIAL_MIN_GAP_MS) return;
      interstitialLoaded = false;
      lastInterstitial = Date.now();
      try { await AdMob.showInterstitial(); } catch (e) { /* ignore */ }
      loadInterstitial();
    },

    async showPrivacyOptions() {
      try { await AdMob.showPrivacyOptionsForm(); } catch (e) { /* ignore */ }
    },
  },

  onBackButton(handler) { if (isNative) App.addListener('backButton', handler); },
  onPause(handler) { if (isNative) App.addListener('pause', handler); },
  onResume(handler) { if (isNative) App.addListener('resume', handler); },
  exit() { if (isNative) App.exitApp(); },
  hideSplash() { if (isNative) SplashScreen.hide({ fadeOutDuration: 200 }).catch(() => {}); },
};

window.Native = Native;
initAds();
