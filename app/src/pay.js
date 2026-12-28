/* Buying coins and Pro inside the apps, with Apple's or Google's own payment window.
   RevenueCat (the Purchases plugin) talks to the store and tells our server about every payment (the pay function in
   Supabase). The server gives the coins or Pro; nothing here does. The game uses this as window.KBNative.pay. */

const CANCELLED = '1', PENDING = '20';
const WHY = {
  3: 'Purchases are switched off on this phone.',
  6: 'You already have this. Tap Restore purchases.',
  7: 'This purchase belongs to another Kingbreak account.',
  10: "The store didn't answer. Check your connection and try again.",
  13: 'This purchase belongs to another Kingbreak account.',
  15: 'A purchase is already running. Wait a moment.',
  35: "The store didn't answer. Check your connection and try again.",
};
const say = (e) => { console.warn('Store:', e && e.code, e && e.message); return Error(WHY[e && e.code] || 'The store could not finish this. If you did pay, it will be added by itself. Otherwise, try again later.'); };
/* Google adds the plan to a subscription's id: "pro_month:monthly". */
const base = (p) => p.identifier.split(':')[0];
const isPro = (id) => id.startsWith('pro_');

export function makePay(Purchases, apiKey) {
  let player = null, found = {}, line = Promise.resolve();

  /* The store must always know which Kingbreak player is here, so it is never used before sign-in. One call at a time. */
  const as = (user) => {
    const next = line.then(async () => {
      if (!user) throw Error('No player');
      if (player === user) return;
      if ((await Purchases.isConfigured()).isConfigured) await Purchases.logIn({ appUserID: user });
      else await Purchases.configure({ apiKey, appUserID: user, deviceIdentifierCollectionMode: 'FUNCTIONAL' });
      player = user;
    });
    line = next.catch(() => {});
    return next;
  };

  async function products(ids, user) {
    await as(user);
    const get = (type, list) => (list.length ? Purchases.getProducts({ productIdentifiers: list, type }).then((r) => r.products) : []);
    const all = (await Promise.all([get('NON_SUBSCRIPTION', ids.filter((x) => !isPro(x))), get('SUBSCRIPTION', ids.filter(isPro))])).flat();
    found = {};
    for (const p of all) found[base(p)] ??= p;
    return ids.filter((id) => found[id]).map((id) => ({ id, price: found[id].priceString }));
  }

  /* Is there a Pro from this phone's store, and is it cancelled? null = no Pro here. */
  const proOf = (info) => {
    const subs = Object.entries(info.subscriptionsByProductIdentifier || {}).filter(([id, s]) => isPro(id) && s.isActive).map((x) => x[1]);
    return subs.length ? { ends: !subs.some((s) => s.willRenew) } : null;
  };

  return {
    products,
    /* true = paid, false = the player changed their mind, 'pending' = a parent or the bank must still say yes */
    async buy(id, user) {
      try {
        await as(user);
        if (!found[id]) await products([id], user);
        if (!found[id]) throw Error('not in the store: ' + id);
        await Purchases.purchaseStoreProduct({ product: found[id] });
        return true;
      } catch (e) {
        if (e && e.code === CANCELLED) return false;
        if (e && e.code === PENDING) return 'pending';
        throw say(e);
      }
    },
    /* true = this phone's store account has Pro, so the server will hear about it in a moment */
    async restore(user) {
      try { await as(user); return !!proOf((await Purchases.restorePurchases()).customerInfo); } catch (e) { throw say(e); }
    },
    async pro(user) { await as(user); return proOf((await Purchases.getCustomerInfo()).customerInfo); },
  };
}
