import test from 'node:test';
import assert from 'node:assert/strict';
import {
  POWER_PLANTS,
  buyPowerPlant,
  calcPowerPlantCost,
  createInitialPowerState,
  formatPowerKw,
  getFactoryPowerDemandKw,
  getPowerEfficiency,
  getTotalPowerCapacityKw,
  getTotalPowerUpkeepPerSec,
} from './power';

test('Energy Shop has 30 unique electricity generators with escalating wattage and cost', () => {
  assert.equal(POWER_PLANTS.length, 30);
  const ids = new Set(POWER_PLANTS.map((p) => p.id));
  assert.equal(ids.size, 30);
  assert.ok(POWER_PLANTS[29].powerKw > POWER_PLANTS[0].powerKw * 1_000_000);
  assert.ok(POWER_PLANTS[29].baseCost > POWER_PLANTS[0].baseCost * 1_000_000);
  assert.equal(formatPowerKw(1.5), '1.5 кВт');
  assert.equal(formatPowerKw(2500), '2.50 МВт');
  assert.equal(formatPowerKw(3_200_000), '3.20 ГВт');
  assert.equal(formatPowerKw(28_000_000_000), '28.00 ТВт');
});

test('Starter dynamo covers floor 0 demand and buying generators raises capacity & upkeep', () => {
  const power = createInitialPowerState(1000);
  const cap0 = getTotalPowerCapacityKw(power);
  assert.equal(cap0, 1.5);
  const demand0 = getFactoryPowerDemandKw({ quarry: { unlocked: true, level: 1 } });
  assert.ok(cap0 >= demand0);
  assert.equal(getPowerEfficiency(cap0, demand0).hasPower, true);

  const cost = calcPowerPlantCost(POWER_PLANTS[0], 1);
  const bought = buyPowerPlant(power, 'pwr_01', cost + 1);
  assert.equal(bought.bought, true);
  assert.equal(getTotalPowerCapacityKw(bought.nextPower), 3.0);
  assert.ok(getTotalPowerUpkeepPerSec(bought.nextPower) > getTotalPowerUpkeepPerSec(power));

  // Factory halts when capacity drops below 25% of demand
  assert.equal(getPowerEfficiency(1, 10).hasPower, false);
  assert.equal(getPowerEfficiency(1, 10).ratio, 0);
});
