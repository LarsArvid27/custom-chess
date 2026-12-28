/* What the phone apps can do that a web page can't. This file is only in the apps, never on kingbreak.app.
   It loads before the game and makes window.KBNative; the game (public/index.html) checks for it. */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Share } from '@capacitor/share';
import { SplashScreen } from '@capacitor/splash-screen';
import { Purchases } from '@revenuecat/purchases-capacitor';
import { createClient } from '@supabase/supabase-js';
import { makePay } from './pay.js';
import { STORE_KEYS } from './store-keys.js';

const SITE = 'https://kingbreak.app/';
/* Google sends the player back to this address, which opens the app. It must be in Supabase > Auth > URL Configuration. */
const BACK = 'app.kingbreak.game://auth';
const platform = Capacitor.getPlatform();
const AppleSignIn = registerPlugin('AppleSignIn');

/* ===== Sign in with Google =====
   Google refuses to sign people in inside an app's own web view, so the phone's browser opens on top of the game.
   The browser only gets a one-time code, which is worthless without the secret kept here (PKCE). A small second
   Supabase client does that exchange; the finished sign-in is then handed to the game's own client. */
const OA_KEY = 'kb-oauth';
let waiting = null;
const oaClient = (url, key) => createClient(url, key, { auth: { flowType: 'pkce', storageKey: OA_KEY, persistSession: true, autoRefreshToken: false, detectSessionInUrl: false } });
const oaClean = () => { for (const k of Object.keys(localStorage)) if (k.startsWith(OA_KEY)) localStorage.removeItem(k); };

function waitForReturn() {
  if (waiting) waiting.no(Error('cancelled'));
  return new Promise((ok, no) => { waiting = { ok, no }; });
}
function settle(kind, value) { const w = waiting; waiting = null; if (w) w[kind](value); }
App.addListener('appUrlOpen', ({ url }) => {
  if (!url || !url.startsWith(BACK)) return;
  settle('ok', url);
  if (platform === 'ios') Browser.close().catch(() => {});
});
/* The player closed the browser. The address may still be on its way, so wait a moment before giving up. */
Browser.addListener('browserFinished', () => setTimeout(() => settle('no', Error('cancelled')), 1200));

async function oauth(main, url, key, provider, link) {
  const oa = oaClient(url, key);
  try {
    if (link) {
      const { data } = await main.auth.getSession();
      if (!data.session) throw Error('Please sign in first.');
      const { error } = await oa.auth.setSession(data.session);
      if (error) throw error;
    }
    const options = { redirectTo: BACK, skipBrowserRedirect: true };
    const { data, error } = link ? await oa.auth.linkIdentity({ provider, options }) : await oa.auth.signInWithOAuth({ provider, options });
    if (error) throw error;
    const back = waitForReturn();
    back.catch(() => {});
    await Browser.open({ url: data.url });
    const u = new URL(await back);
    const q = new URLSearchParams(u.search), h = new URLSearchParams(u.hash.slice(1));
    const bad = q.get('error_description') || h.get('error_description') || q.get('error') || h.get('error');
    if (bad) throw Error(bad);
    const code = q.get('code');
    if (!code) throw Error('cancelled');
    const got = await oa.auth.exchangeCodeForSession(code);
    if (got.error) throw got.error;
    const { access_token, refresh_token } = got.data.session;
    const set = await main.auth.setSession({ access_token, refresh_token });
    if (set.error) throw set.error;
    return set.data;
  } finally { oaClean(); }
}

/* ===== Sign in with Apple (iPhone only) =====
   Uses the phone's own Apple window. Apple gets the scrambled nonce, Supabase the plain one, and they must match. */
async function apple(main) {
  const nonce = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce)))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const { token } = await AppleSignIn.signIn({ nonce: hash });
  const { data, error } = await main.auth.signInWithIdToken({ provider: 'apple', token, nonce });
  if (error) throw error;
  return data;
}

/* ===== The Fish (chess engine) =====
   Android: the engine files are inside the app. iPhone: they are not (the engine's GPL license does not fit the
   App Store's terms), so they come from kingbreak.app the first time. A worker must start from the app's own address,
   and iPhones don't let it run scripts from another one, so a small worker downloads each script and runs its own copy. */
function fishWorker() {
  if (platform !== 'ios') return new Worker('fish/fish-worker.js');
  const src = `self.KB_FISH=${JSON.stringify(SITE + 'fish/')};
const run=self.importScripts.bind(self);
self.importScripts=(u)=>{const x=new XMLHttpRequest();x.open('GET',u,false);x.send();if(x.status!==200)throw Error('engine download '+x.status);
const b=URL.createObjectURL(new Blob([x.responseText],{type:'text/javascript'}));run(b);URL.revokeObjectURL(b)};
self.importScripts(self.KB_FISH+'fish-worker.js');`;
  return new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
}

/* Links that open a new tab on the website (privacy, terms, licenses) open in the phone's browser, on kingbreak.app. */
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[target="_blank"]');
  if (!a) return;
  e.preventDefault();
  Browser.open({ url: new URL(a.getAttribute('href'), SITE).href }).catch(() => {});
}, true);

/* Android's back button: the game decides (closes a pop-up, goes back to Play); on the Play screen the app steps aside. */
App.addListener('backButton', () => { if (!(window.KBBack && window.KBBack())) App.minimizeApp(); });

/* Hide the plain purple start screen once the game's own start animation is drawn. */
addEventListener('DOMContentLoaded', () => requestAnimationFrame(() => requestAnimationFrame(() => SplashScreen.hide().catch(() => {}))));

window.KBNative = {
  platform,
  site: SITE,
  logins: platform === 'ios' ? ['google', 'apple'] : ['google'],
  createClient,
  oauth: (main, url, key, provider, link) => (provider === 'apple' ? apple(main) : oauth(main, url, key, provider, link)),
  share: (o) => Share.share(o),
  fishWorker,
  ...(STORE_KEYS[platform] ? { pay: makePay(Purchases, STORE_KEYS[platform]) } : {}),
};
