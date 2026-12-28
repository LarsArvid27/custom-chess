/* The buying code with a pretend store: npm test */
import test from 'node:test';
import assert from 'node:assert/strict';
import { makePay } from '../src/pay.js';

function store(o = {}) {
  const log = [];
  const all = [['coins_500', '0,99 €'], ['coins_1200', '1,99 €'], ['pro_month:monthly', '1,99 €'], ['pro_year:yearly', '12,99 €']].map(([identifier, priceString]) => ({ identifier, priceString }));
  let on = !!o.configured;
  return { log,
    isConfigured: async () => ({ isConfigured: on }),
    configure: async (c) => { if (o.offline) throw { code: '10', message: 'x' }; on = true; log.push(['configure', c.apiKey, c.appUserID]); },
    logIn: async (c) => { log.push(['logIn', c.appUserID]); },
    getProducts: async ({ productIdentifiers: ids, type }) => ({ products: all.filter((p) => ids.includes(p.identifier.split(':')[0]) && p.identifier.startsWith('pro') === (type === 'SUBSCRIPTION')) }),
    purchaseStoreProduct: async ({ product }) => { if (o.fail) throw { code: o.fail, message: 'store words' }; log.push(['buy', product.identifier]); return {}; },
    restorePurchases: async () => ({ customerInfo: { subscriptionsByProductIdentifier: o.subs || {} } }),
    getCustomerInfo: async () => ({ customerInfo: { subscriptionsByProductIdentifier: o.subs || {} } }),
  };
}
const IDS = ['coins_500', 'coins_1200', 'coins_3000', 'pro_month', 'pro_year'];

test('prices come from the store, and items the store does not have stay out', async () => {
  const s = store(), p = makePay(s, 'key');
  assert.deepEqual(await p.products(IDS, 'A'), [{ id: 'coins_500', price: '0,99 €' }, { id: 'coins_1200', price: '1,99 €' }, { id: 'pro_month', price: '1,99 €' }, { id: 'pro_year', price: '12,99 €' }]);
  assert.deepEqual(s.log, [['configure', 'key', 'A']]);
});
test('buys for the player who is signed in now', async () => {
  const s = store(), p = makePay(s, 'key');
  await Promise.all([p.products(IDS, 'A'), p.pro('A')]);
  assert.equal(await p.buy('pro_month', 'A'), true);
  assert.equal(await p.buy('coins_500', 'B'), true);
  assert.deepEqual(s.log, [['configure', 'key', 'A'], ['buy', 'pro_month:monthly'], ['logIn', 'B'], ['buy', 'coins_500']]);
});
test('works again after the page is reloaded', async () => {
  const s = store({ configured: true });
  assert.equal(await makePay(s, 'key').buy('coins_500', 'A'), true);
  assert.deepEqual(s.log, [['logIn', 'A'], ['buy', 'coins_500']]);
});
test('never without a player', async () => {
  const s = store();
  await assert.rejects(makePay(s, 'key').products(IDS, null));
  assert.deepEqual(s.log, []);
});
test('cancelled, waiting and failed', async () => {
  assert.equal(await makePay(store({ fail: '1' }), 'k').buy('coins_500', 'A'), false);
  assert.equal(await makePay(store({ fail: '20' }), 'k').buy('coins_500', 'A'), 'pending');
  await assert.rejects(makePay(store({ fail: '7' }), 'k').buy('coins_500', 'A'), /another Kingbreak account/);
  await assert.rejects(makePay(store({ fail: '2' }), 'k').buy('coins_500', 'A'), /could not finish/);
  await assert.rejects(makePay(store(), 'k').buy('coins_3000', 'A'), /could not finish/);
  await assert.rejects(makePay(store({ offline: true }), 'k').buy('coins_500', 'A'), /connection/);
});
test('knows if Pro is on and if it is cancelled', async () => {
  const pro = (subs) => makePay(store({ subs }), 'k').pro('A');
  assert.equal(await pro({}), null);
  assert.equal(await pro({ 'pro_month:monthly': { isActive: false, willRenew: false } }), null);
  assert.deepEqual(await pro({ 'pro_month:monthly': { isActive: true, willRenew: true } }), { ends: false });
  assert.deepEqual(await pro({ pro_year: { isActive: true, willRenew: false } }), { ends: true });
  assert.equal(await makePay(store({ subs: { pro_year: { isActive: true } } }), 'k').restore('A'), true);
  assert.equal(await makePay(store(), 'k').restore('A'), false);
});
