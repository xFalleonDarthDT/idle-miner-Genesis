import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXPEDITIONS,
  MARKET_RESOURCES,
  buyResourceShares,
  claimExpeditionReward,
  createInitialActivitiesState,
  getResourceUnitPrice,
  openShiftVault,
  sellResourceShares,
  startExpedition,
  tickMarketPrices,
} from './activities';

test('Resource market fluctuates, buys and sells accurately', () => {
  let act = createInitialActivitiesState(1000);
  const gold = MARKET_RESOURCES.find((r) => r.id === 'gold')!;
  const startPrice = getResourceUnitPrice(gold, act.market.gold, 10);

  const buyRes = buyResourceShares(act, 'gold', 3, 2000, 10);
  assert.equal(buyRes.bought, 3);
  assert.equal(buyRes.nextCash, 2000 - startPrice * 3);
  assert.equal(buyRes.nextAct.market.gold.owned, 3);

  act = tickMarketPrices(buyRes.nextAct, 15_000, () => 0.95);
  assert.ok(act.market.gold.multiplier > 1);
  const sellRes = sellResourceShares(act, 'gold', 3, buyRes.nextCash, 10);
  assert.equal(sellRes.sold, 3);
  assert.equal(sellRes.nextAct.market.gold.owned, 0);
  assert.ok(sellRes.earned > startPrice * 3);
});

test('Expeditions enforce duration and grant rewards on completion', () => {
  const act = createInitialActivitiesState(1000);
  const def = EXPEDITIONS[0];
  const started = startExpedition(act, def.id, 1000);
  assert.ok(started.activeExpeditions[def.id]);

  // Cannot claim early
  assert.equal(claimExpeditionReward(started, def.id, 50, 2000), null);

  // Claim after duration ends
  const claimed = claimExpeditionReward(started, def.id, 50, 1000 + def.durationSec * 1000 + 1);
  assert.ok(claimed);
  assert.ok(claimed.rewardCash >= def.minCash);
  assert.equal(claimed.rewardGems, def.rewardGems);
  assert.equal(claimed.nextAct.completedExpeditionsCount, 1);
});

test('Shift Vault respects cooldown and never grants free rubies', () => {
  const act = createInitialActivitiesState(1000);
  const out = openShiftVault(act, 20, 1000, 0.5);
  assert.ok(out);
  assert.equal(out.gems, 6);

  // Cannot spam immediately
  assert.equal(openShiftVault(out.nextAct, 20, 2000, 0.5), null);
});
