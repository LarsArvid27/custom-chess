/* Only for the automatic test on GitHub (.github/workflows/apps.yml), never in the store apps.
   Runs inside the app on a virtual phone and prints lines that start with KBTEST; the workflow reads them. */
(() => {
  const say = (k, v) => console.log('KBTEST ' + k + ' ' + JSON.stringify(v));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (f, ms) => { for (let t = 0; t < ms; t += 200) { const v = f(); if (v) return v; await wait(200); } return null; };
  const press = (sel) => { const el = document.querySelector(sel); if (el) el.click(); return !!el; };
  addEventListener('error', (e) => say('error', String(e.message)));
  addEventListener('unhandledrejection', (e) => say('error', String((e.reason && e.reason.message) || e.reason)));
  addEventListener('load', async () => {
    try {
      const N = window.KBNative;
      say('platform', N && N.platform);
      /* The buying plugin is really in the app (it stays off without a store key and a signed-in player). */
      say('store', await window.Capacitor.Plugins.Purchases.isConfigured().then((r) => r.isConfigured, (e) => String(e.message)));
      let done = false;
      window.Capacitor.Plugins.App.addListener('appUrlOpen', ({ url }) => say('link', [url, done]));
      const probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)';
      document.body.append(probe);
      await until(() => !document.getElementById('kb-splash'), 20000);
      const cs = getComputedStyle(probe);
      say('safeArea', [cs.paddingTop, cs.paddingBottom, innerWidth, innerHeight, screen.width, screen.height]);
      say('font', document.fonts.check('16px "Lilita One"') && [...document.fonts].some((f) => /Lilita/.test(f.family) && f.status === 'loaded'));
      const t0 = Date.now();
      say('server', await fetch('https://eydseutrzihmlvllopwh.supabase.co/auth/v1/health', { signal: AbortSignal.timeout(20000) }).then((r) => 'answered', (e) => String(e.message)));
      console.log('KBINFO server ms ' + (Date.now() - t0));
      const auth = await until(() => document.querySelector('[data-a=auOAuth],[data-a=netOffline]'), 30000);
      say('signIn', [...document.querySelectorAll('[data-a=auOAuth],[data-a=netOffline]')].map((b) => b.dataset.v || b.dataset.a));
      if (!auth) return say('done', false);
      const eng = await new Promise((ok) => {
        const w = N.fishWorker(), t = setTimeout(() => ok('no answer'), 30000);
        w.onerror = (e) => { e.preventDefault(); clearTimeout(t); ok('error ' + (e.message || '')); };
        w.onmessage = (e) => { if (e.data && e.data.err) { clearTimeout(t); ok('error ' + e.data.err); } if (e.data === 'uciok') { clearTimeout(t); ok('ok'); } };
        w.postMessage('uci');
      });
      say('engine', eng);
      say('screen1', true);
      await wait(9000);
      /* The same screen that a player without internet gets. */
      act('netOffline', {}); render();
      await wait(1500);
      if (document.querySelector('.modal')) window.KBBack();
      say('screen2', S.scr);
      await wait(9000);
      say('back', [window.KBBack(), (act('tab', { v: 'bots' }), render(), S.scr), window.KBBack(), S.scr]);
      act('tab', { v: 'bots' }); render();
      say('screen3', S.scr);
      await wait(9000);
      done = true;
      say('done', true);
    } catch (e) { say('error', String(e && e.message)); say('done', false); }
  });
})();
