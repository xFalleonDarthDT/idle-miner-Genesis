import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_REALISTIC_SETTINGS,
  PRESTIGE_RUBY_REWARD,
  QUESTS,
  RUBY_CHEATS,
  STATIONS,
  TAX_FORECLOSURE_SECONDS,
  TAX_PENALTY_SECONDS,
  THEME_BACKGROUNDS,
  UPGRADES,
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
  formatOnlineCountdown,
  formatRubies,
  getFeverDurationSeconds,
  getGlobalCashMultiplier,
  getMilestoneMultiplier,
  getPowerBoostMultiplier,
  getPowerSaveMultiplier,
  getStationEffectiveCycleSeconds,
  getTaxRateMultiplier,
  getTaxStatus,
  getTotalAutoIncomePerSec,
  getTycoonRank,
  hasUpgradeAllUnlocked,
  openLuckyCrate,
  payFactoryTax,
  performPrestigeReset,
  performTaxForeclosureReset,
  rollFactoryLiveEvent,
  stepTycoonSimulation,
  upgradeAllAffordableStations,
} from './economy';

test('Factory has 50 unique workshops and 50 managers across floors 0..49', () => {
  assert.equal(STATIONS.length, 50);
  const ids = new Set(STATIONS.map((s) => s.id));
  assert.equal(ids.size, 50);
  const managers = new Set(STATIONS.map((s) => s.managerName));
  assert.equal(managers.size, 50);
  assert.equal(STATIONS[11].id, 'singularity');
  assert.equal(STATIONS[49].floorIndex, 49);
  assert.ok(UPGRADES.length >= 30);
});

test('Christmas theme is default first theme and realistic toggles default on', () => {
  assert.equal(THEME_BACKGROUNDS[0].id, 'christmas');
  assert.deepEqual(DEFAULT_REALISTIC_SETTINGS, {
    graphics: true,
    particles: true,
    shadows: true,
    effects: true,
    shimmer: true,
  });
});

test('Hardcore V5.0 start yields 0.01 per cycle and formats decimals accurately', () => {
  assert.equal(STATIONS[0].baseOutput, 0.01);
  assert.equal(formatMoney(0), '0 ₽');
  assert.equal(formatMoney(0.01), '0.01 ₽');
  assert.equal(formatMoney(0.25), '0.25 ₽');
  assert.equal(formatMoney(450), '450 ₽');
  assert.equal(formatMoney(1250), '1.25K ₽');
  assert.equal(formatMoney(25_400_000), '25.4M ₽');
  assert.equal(formatCompactNumber(1_540_000), '1.54M');
  assert.equal(formatCompactNumber(1.968e59), '197Ocd');
  assert.equal(formatMoney(5.798e63), '5.80Vg ₽');
  assert.ok(formatCompactNumber(1.23e150).length <= 9);
  assert.equal(formatCompactNumber(1.23e150), '1.23e150');
  assert.ok(formatMultiplier(9.87e140).length <= 9);
  assert.equal(formatMultiplier(1.25), '1.25');
  assert.equal(formatMultiplier(312_500), '313K');
  assert.equal(formatRubies(0), '0');
  assert.equal(formatRubies(0.03), '0.030');
  assert.equal(formatRubies(2), '2');
  assert.equal(formatDuration(45), '45с');
  assert.equal(formatDuration(3665), '1ч 01м');
  assert.equal(formatOnlineCountdown(30 * 86400), '30д 0ч');
});

test('Varied upgrades overhaul includes diverse kinds and 400-gem Upgrade All unlock', () => {
  const kinds = new Set(UPGRADES.map((u) => u.kind));
  assert.ok(kinds.has('profit_mult'));
  assert.ok(kinds.has('speed_mult'));
  assert.ok(kinds.has('discount'));
  assert.ok(kinds.has('power_save'));
  assert.ok(kinds.has('power_boost'));
  assert.ok(kinds.has('tax_cut'));
  assert.ok(kinds.has('fever_charge'));
  assert.ok(kinds.has('upgrade_all'));

  const upgAll = UPGRADES.find((u) => u.id === 'upgrade_all_master');
  assert.ok(upgAll);
  assert.equal(upgAll.currency, 'gems');
  assert.equal(upgAll.cost, 400);

  let s = createInitialSaveState(1000);
  s.cash = 100;
  assert.equal(hasUpgradeAllUnlocked(s), false);
  assert.equal(upgradeAllAffordableStations(s).totalLevelsAdded, 0);

  s.purchasedUpgrades = ['upgrade_all_master', 'led_lighting', 'copper_cables', 'tax_accountant'];
  assert.equal(hasUpgradeAllUnlocked(s), true);
  assert.ok(getPowerSaveMultiplier(s) < 1);
  assert.ok(getPowerBoostMultiplier(s) > 1);
  assert.ok(getTaxRateMultiplier(s) < 1);

  const bulk = upgradeAllAffordableStations(s);
  assert.ok(bulk.totalLevelsAdded > 0);
  assert.ok(bulk.next.stations.quarry.level > 1);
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

test('unlocked workshops auto-produce without manager AND gain speed as level rises', () => {
  const state = createInitialSaveState(1000);
  const autoRateLvl1 = getTotalAutoIncomePerSec(state);
  assert.ok(autoRateLvl1 > 0);

  const cycleLvl1 = getStationEffectiveCycleSeconds(STATIONS[0], state.stations.quarry, state);
  const cycleLvl50 = getStationEffectiveCycleSeconds(
    STATIONS[0],
    { ...state.stations.quarry, level: 50 },
    state,
  );
  assert.ok(cycleLvl50 < cycleLvl1);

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
  assert.ok(stepped.next.taxOwed > 0, 'Production should accrue state factory tax');
  const steppedNoPower = stepTycoonSimulation(
    {
      ...state,
      stations: {
        ...state.stations,
        quarry: { ...state.stations.quarry, cycleProgress: 0.95 },
      },
    },
    0.2,
    0,
    5,
  );
  assert.equal(steppedNoPower.earned, 0, 'Factory must halt with 0 power efficiency');
  assert.ok(steppedNoPower.next.cash >= 0, 'Power upkeep must never drive cash negative');
});

test('State Factory Tax penalizes overdue, wipes after 30 ONLINE days, and grants +10% when paid', () => {
  let state = createInitialSaveState(1000);
  state.cash = 1000;
  state.taxOwed = 200;
  state.taxCycleSeconds = TAX_PENALTY_SECONDS + 5;

  const overdue = getTaxStatus(state);
  assert.equal(overdue.status, 'overdue');
  assert.equal(overdue.multiplier, 0.85);
  assert.equal(overdue.foreclosed, false);
  assert.equal(getGlobalCashMultiplier(state), 0.85);

  const paid = payFactoryTax(state);
  assert.equal(paid.fullyPaid, true);
  assert.equal(paid.paidAmount, 200);
  assert.equal(paid.next.cash, 800);
  assert.equal(paid.next.taxOwed, 0);
  assert.equal(paid.next.taxPaidCount, 1);

  const clean = getTaxStatus(paid.next);
  assert.equal(clean.status, 'clean');
  assert.equal(clean.multiplier, 1.1);

  // 30 days online unpaid triggers foreclosure reset
  state.taxCycleSeconds = TAX_FORECLOSURE_SECONDS + 10;
  state.stations.quarry.level = 55;
  state.rubies = 2;
  const foreclosedStatus = getTaxStatus(state);
  assert.equal(foreclosedStatus.foreclosed, true);
  const wiped = performTaxForeclosureReset(state, 5000);
  assert.equal(wiped.stations.quarry.level, 1);
  assert.equal(wiped.cash, 0);
  assert.equal(wiped.rubies, 2);
});

test('offline earnings require >15s away and scale with unlocked stations', () => {
  const state = createInitialSaveState(10_000);
  state.stations.quarry.level = 10;

  assert.equal(calcOfflineEarnings(state, 15_000).earned, 0);
  const away = calcOfflineEarnings(state, 10_000 + 120_000);
  assert.ok(away.earned > 0);
  assert.equal(away.secondsAway, 120);
});

test('prestige is the ONLY source of rubies (+0.030) while keeping rubyUpgrades across reset', () => {
  const state = createInitialSaveState(1000);
  state.lifetimeCash = 400_000;
  state.rubyUpgrades = ['cheat_x10_profit'];
  assert.equal(calcPendingPrestigeStars(state.lifetimeCash, state.prestigeStars), 2);

  const next = performPrestigeReset(state, 2000);
  assert.equal(next.prestigeStars, 2);
  assert.equal(next.cash, 0);
  assert.equal(next.stations.quarry.level, 1);
  assert.equal(next.gems, 20);
  assert.equal(next.rubies, PRESTIGE_RUBY_REWARD);
  assert.equal(formatRubies(next.rubies), '0.030');
  assert.deepEqual(next.rubyUpgrades, ['cheat_x10_profit']);
  assert.ok(getTycoonRank(next).tier >= 0);

  // Strictly NO free rubies from drones, lucky crates, quests, or events!
  assert.equal(calcDroneReward(state).rubies, 0);
  for (const roll of [0.05, 0.4, 0.65, 0.8, 0.95]) {
    const crate = openLuckyCrate(createInitialSaveState(1000), 1000, roll);
    assert.ok(crate);
    assert.equal(crate.next.rubies, 0);
  }
  for (const q of QUESTS) {
    assert.equal('rewardRubies' in q, false);
  }
  const ev = rollFactoryLiveEvent(1000, 0.1);
  assert.equal(ev.kind, 'xmas_gifts');
});

test('Rebalanced Ruby cheats are pricier and give moderate bonuses', () => {
  let state = createInitialSaveState(1000);
  assert.equal(getGlobalCashMultiplier(state), 1);

  assert.equal(RUBY_CHEATS.length, 6);
  assert.ok(RUBY_CHEATS[0].rubyCost >= 10);
  assert.ok(RUBY_CHEATS[RUBY_CHEATS.length - 1].rubyCost >= 50);

  state = {
    ...state,
    cash: 500,
    rubyUpgrades: ['cheat_x10_profit', 'cheat_turbo_speed', 'cheat_auto_upgrader', 'cheat_perm_fever'],
  };
  assert.equal(getGlobalCashMultiplier(state), 1.5);

  const baseCycle = getStationEffectiveCycleSeconds(STATIONS[0], state.stations.quarry);
  const turboCycle = getStationEffectiveCycleSeconds(STATIONS[0], state.stations.quarry, state);
  assert.ok(Math.abs(turboCycle - baseCycle / 1.25) < 0.02);

  assert.equal(getFeverDurationSeconds(state), 26);

  const autoRes = applyAutoUpgradeTick(state);
  assert.ok(autoRes.upgradedStationId !== null);
  assert.ok(autoRes.next.cash < 500);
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
