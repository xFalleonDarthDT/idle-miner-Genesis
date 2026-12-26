import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STATIONS,
  calcDroneReward,
  calcMaxAffordable,
  calcOfflineEarnings,
  calcPendingPrestigeStars,
  calcUpgradeCost,
  createInitialSaveState,
  formatMoney,
  getComboMultiplier,
  getMilestoneMultiplier,
  getTotalAutoIncomePerSec,
  performPrestigeReset,
  stepTycoonSimulation,
} from './economy';

test('formatMoney formats small and large values cleanly', () => {
  assert.equal(formatMoney(0), '0 ₽');
  assert.equal(formatMoney(450), '450 ₽');
  assert.equal(formatMoney(1250), '1.25K ₽');
  assert.equal(formatMoney(25_400_000), '25.4M ₽');
});

test('bulk upgrade cost matches sum of single upgrades and calcMaxAffordable fits budget', () => {
  const quarry = STATIONS[0];
  const single1 = calcUpgradeCost(quarry, 1, 1);
  const single2 = calcUpgradeCost(quarry, 2, 1);
  const pair = calcUpgradeCost(quarry, 1, 2);
  assert.ok(Math.abs(pair - (single1 + single2)) <= 2);

  const budget = 500;
  const max = calcMaxAffordable(quarry, 1, budget);
  assert.ok(max.count >= 1);
  assert.ok(max.totalCost <= budget);
});

test('milestone multipliers double at 10 and 25', () => {
  assert.equal(getMilestoneMultiplier(9), 1);
  assert.equal(getMilestoneMultiplier(10), 2);
  assert.equal(getMilestoneMultiplier(25), 4);
});

test('simulation generates automatic income only when manager is hired', () => {
  const state = createInitialSaveState(1000);
  assert.equal(getTotalAutoIncomePerSec(state), 0);

  state.stations.quarry.hasManager = true;
  const autoRate = getTotalAutoIncomePerSec(state);
  assert.ok(autoRate > 0);

  const stepped = stepTycoonSimulation({ ...state, stations: { ...state.stations, quarry: { ...state.stations.quarry, cycleProgress: 0.95 } } }, 0.2);
  assert.ok(stepped.earned > 0);
  assert.ok(stepped.completedStationIds.includes('quarry'));
});

test('offline earnings require >15s away and scale with manager income', () => {
  const state = createInitialSaveState(10_000);
  state.stations.quarry.hasManager = true;
  state.stations.quarry.level = 10;

  assert.equal(calcOfflineEarnings(state, 15_000).earned, 0);
  const away = calcOfflineEarnings(state, 10_000 + 120_000);
  assert.ok(away.earned > 0);
  assert.equal(away.secondsAway, 120);
});

test('prestige grants stars from lifetimeCash and preserves stars across reset', () => {
  const state = createInitialSaveState(1000);
  state.lifetimeCash = 400_000; // sqrt(4) = 2 stars
  assert.equal(calcPendingPrestigeStars(state.lifetimeCash, state.prestigeStars), 2);

  const next = performPrestigeReset(state, 2000);
  assert.equal(next.prestigeStars, 2);
  assert.equal(next.cash, 0);
  assert.equal(next.stations.quarry.level, 1);
  assert.equal(next.gems, 20);
});

test('combo multiplier scales cleanly up to x3 and drone reward scales with factory output', () => {
  assert.equal(getComboMultiplier(0), 1);
  assert.equal(getComboMultiplier(4), 1.25);
  assert.equal(getComboMultiplier(16), 2);
  assert.equal(getComboMultiplier(100), 3);

  const base = createInitialSaveState(1000);
  const baseDrone = calcDroneReward(base);
  assert.ok(baseDrone.cash >= 90);
  assert.equal(baseDrone.gems, 2);

  base.stations.quarry.hasManager = true;
  base.stations.quarry.level = 30;
  const richDrone = calcDroneReward(base);
  assert.ok(richDrone.cash > baseDrone.cash);
});

