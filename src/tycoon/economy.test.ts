import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RUBY_CHEATS,
  STATIONS,
  activateMegaFever,
  addFeverEnergy,
  applyAutoUpgradeTick,
  applyFactorySnapshotToState,
  buildFactorySnapshot,
  calcDroneReward,
  calcMaxAffordable,
  calcOfflineEarnings,
  calcPendingPrestigeStars,
  calcUpgradeCost,
  createInitialSaveState,
  formatCompactNumber,
  formatDuration,
  formatMoney,
  formatMultiplier,
  formatRubies,
  getGlobalCashMultiplier,
  getMilestoneMultiplier,
  getStationEffectiveCycleSeconds,
  getTotalAutoIncomePerSec,
  getTycoonRank,
  openLuckyCrate,
  performPrestigeReset,
  stepTycoonSimulation,
} from './economy';

test('V3.0 has 12 unique workshops across floors 0..11', () => {
  assert.equal(STATIONS.length, 12);
  const ids = new Set(STATIONS.map((s) => s.id));
  assert.equal(ids.size, 12);
  assert.equal(STATIONS[11].id, 'singularity');
});

test('formatMoney, compact numbers, multipliers, rubies and duration format cleanly', () => {
  assert.equal(formatMoney(0), '0 ₽');
  assert.equal(formatMoney(450), '450 ₽');
  assert.equal(formatMoney(1250), '1.25K ₽');
  assert.equal(formatMoney(25_400_000), '25.4M ₽');
  assert.equal(formatCompactNumber(1_540_000), '1.54M');
  assert.equal(formatMultiplier(1.25), '1.25');
  assert.equal(formatMultiplier(312_500), '313K');
  assert.equal(formatRubies(0), '0');
  assert.equal(formatRubies(0.03), '0.030');
  assert.equal(formatRubies(2), '2');
  assert.equal(formatDuration(45), '45с');
  assert.equal(formatDuration(3665), '1ч 01м');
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

test('V3.0 unlocked workshops auto-produce without manager AND gain speed as level rises', () => {
  const state = createInitialSaveState(1000);
  // Even without hiring a manager, floor 1 (quarry) runs automatically
  const autoRateLvl1 = getTotalAutoIncomePerSec(state);
  assert.ok(autoRateLvl1 > 0);

  const cycleLvl1 = getStationEffectiveCycleSeconds(STATIONS[0], state.stations.quarry, state);
  const cycleLvl50 = getStationEffectiveCycleSeconds(
    STATIONS[0],
    { ...state.stations.quarry, level: 50 },
    state,
  );
  assert.ok(cycleLvl50 < cycleLvl1, 'Upgrading workshop level should shorten cycle time');

  const stepped = stepTycoonSimulation(
    {
      ...state,
      stations: {
        ...state.stations,
        quarry: { ...state.stations.quarry, cycleProgress: 0.95 },
      },
    },
    0.2,
  );
  assert.ok(stepped.earned > 0);
  assert.ok(stepped.completedStationIds.includes('quarry'));
  assert.ok(stepped.next.playTimeSeconds > 0);
});

test('offline earnings require >15s away and scale with unlocked stations', () => {
  const state = createInitialSaveState(10_000);
  state.stations.quarry.level = 10;

  assert.equal(calcOfflineEarnings(state, 15_000).earned, 0);
  const away = calcOfflineEarnings(state, 10_000 + 120_000);
  assert.ok(away.earned > 0);
  assert.equal(away.secondsAway, 120);
});

test('prestige grants stars and 0.030 Ruby while keeping rubyUpgrades across reset', () => {
  const state = createInitialSaveState(1000);
  state.lifetimeCash = 400_000;
  state.rubyUpgrades = ['cheat_x10_profit'];
  assert.equal(calcPendingPrestigeStars(state.lifetimeCash, state.prestigeStars), 2);

  const next = performPrestigeReset(state, 2000);
  assert.equal(next.prestigeStars, 2);
  assert.equal(next.cash, 0);
  assert.equal(next.stations.quarry.level, 1);
  assert.equal(next.gems, 20);
  assert.equal(next.rubies, 0.03);
  assert.equal(formatRubies(next.rubies), '0.030');
  assert.deepEqual(next.rubyUpgrades, ['cheat_x10_profit']);
  assert.ok(getTycoonRank(next).tier >= 0);
});

test('Ruby cheat upgrades multiply global profit, speed, and auto-upgrade', () => {
  let state = createInitialSaveState(1000);
  assert.equal(getGlobalCashMultiplier(state), 1);

  state = {
    ...state,
    cash: 500,
    rubyUpgrades: ['cheat_x10_profit', 'cheat_turbo_speed', 'cheat_auto_upgrader'],
  };
  assert.equal(getGlobalCashMultiplier(state), 10);

  const baseCycle = getStationEffectiveCycleSeconds(STATIONS[0], state.stations.quarry);
  const turboCycle = getStationEffectiveCycleSeconds(STATIONS[0], state.stations.quarry, state);
  assert.ok(turboCycle < baseCycle * 0.4);

  const autoRes = applyAutoUpgradeTick(state);
  assert.ok(autoRes.upgradedStationId !== null);
  assert.ok(autoRes.next.cash < 500);
  assert.equal(RUBY_CHEATS.length, 6);
});

test('drone and lucky crate can award rare Rubies', () => {
  const base = createInitialSaveState(1000);
  const luckyDrone = calcDroneReward(base, 0.05);
  assert.equal(luckyDrone.rubies, 1);
  const normalDrone = calcDroneReward(base, 0.9);
  assert.equal(normalDrone.rubies, 0);

  const rubyCrate = openLuckyCrate(base, 1000, 0.65);
  assert.ok(rubyCrate);
  assert.equal(rubyCrate.kind, 'ruby');
  assert.equal(rubyCrate.next.rubies, 1);
});

test('Mega Fever charges to 100 and multiplies global cash by 5x', () => {
  let state = createInitialSaveState(1000);
  assert.equal(getGlobalCashMultiplier(state), 1);
  state = addFeverEnergy(state, 60);
  assert.equal(state.feverEnergy, 60);
  assert.equal(activateMegaFever(state).feverRemaining, 0);

  state = addFeverEnergy(state, 60);
  assert.equal(state.feverEnergy, 100);
  state = activateMegaFever(state);
  assert.equal(state.feverRemaining, 20);
  assert.equal(state.feverEnergy, 0);
  assert.equal(getGlobalCashMultiplier(state), 5);
});

test('FactorySnapshot transfers unlocked stations, levels, upgrades and deducts/credits Rubies', () => {
  const seller = createInitialSaveState(1000);
  seller.prestigeStars = 4;
  seller.purchasedUpgrades = ['auto_rotors', 'smart_grid'];
  seller.stations.crusher = { ...seller.stations.crusher, unlocked: true, level: 25, hasManager: true };

  const snapshot = buildFactorySnapshot(seller);
  assert.equal(snapshot.unlockedCount, 2);
  assert.equal(snapshot.totalLevels, 26);

  const buyer = createInitialSaveState(2000);
  buyer.rubies = 15;
  const bought = applyFactorySnapshotToState(buyer, snapshot, -8);
  assert.equal(bought.rubies, 7);
  assert.equal(bought.stations.crusher.unlocked, true);
  assert.equal(bought.stations.crusher.level, 25);
  assert.equal(bought.stations.crusher.hasManager, true);
  assert.equal(bought.prestigeStars, 4);
  assert.ok(bought.purchasedUpgrades.includes('smart_grid'));
});
