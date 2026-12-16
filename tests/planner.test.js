'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Data = require('../js/data.js');
const Planner = require('../js/planner.js');

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('data integrity: 12-month Belgian produce calendar is complete and valid', () => {
  assert.equal(Data.MONTHS.length, 12);
  assert.ok(Data.PRODUCE.length >= 30, 'rich produce list');

  const seenKeys = new Set();
  for (const p of Data.PRODUCE) {
    assert.ok(p.key && !seenKeys.has(p.key), `unique key: ${p.key}`);
    seenKeys.add(p.key);
    assert.ok(p.name.length > 2, p.key);
    assert.ok(['veg', 'fruit'].includes(p.category), p.key);
    assert.ok(Array.isArray(p.months) && p.months.length > 0, p.key);
    for (const m of p.months) {
      assert.ok(Number.isInteger(m) && m >= 1 && m <= 12, `${p.key} month ${m}`);
    }
    for (const pm of p.peakMonths) {
      assert.ok(p.months.includes(pm), `${p.key} peak month ${pm} must be in months`);
    }
  }

  for (let m = 1; m <= 12; m++) {
    const seasonal = Planner.getSeasonalProduce(m);
    assert.ok(seasonal.all.length >= 10, `month ${m} has >= 10 seasonal produce items`);
    assert.ok(seasonal.peak.length >= 3, `month ${m} has >= 3 peak/budget produce items`);
  }
});

test('data integrity: all meals have valid structure, aisles, positive quantities, and seasonal keys', () => {
  assert.ok(Data.MEALS.length >= 28 && Data.MEALS.length <= 40, `meal count ${Data.MEALS.length}`);
  const validProteins = new Set(Object.keys(Data.PROTEIN_LABELS));
  const validAisles = new Set(Data.AISLE_IDS);
  const seenIds = new Set();

  for (const meal of Data.MEALS) {
    assert.ok(meal.id && !seenIds.has(meal.id), `unique id ${meal.id}`);
    seenIds.add(meal.id);
    assert.ok(['dinner', 'lunch'].includes(meal.type), meal.id);
    assert.ok(Number.isInteger(meal.prepMin) && meal.prepMin >= 15 && meal.prepMin <= 35, `${meal.id} prepMin=${meal.prepMin}`);
    assert.ok(validProteins.has(meal.proteinTag), `${meal.id} proteinTag=${meal.proteinTag}`);
    assert.ok(Array.isArray(meal.seasons) && meal.seasons.length > 0, meal.id);
    for (const m of meal.seasons) {
      assert.ok(Number.isInteger(m) && m >= 1 && m <= 12, `${meal.id} season ${m}`);
    }
    assert.ok(Array.isArray(meal.steps) && meal.steps.length >= 3 && meal.steps.length <= 5, `${meal.id} steps`);

    // Tag consistency
    if (meal.tags.includes('quick')) {
      assert.ok(meal.prepMin <= 25, `${meal.id} quick tag must have prepMin <= 25`);
    }
    if (meal.tags.includes('vegetarian')) {
      assert.ok(['eggs', 'legumes', 'dairy'].includes(meal.proteinTag), `${meal.id} veg proteinTag`);
    }

    assert.ok(Array.isArray(meal.ingredients) && meal.ingredients.length >= 4, meal.id);
    for (const ing of meal.ingredients) {
      assert.ok(typeof ing.name === 'string' && ing.name.trim().length > 0, meal.id);
      assert.ok(typeof ing.qty === 'number' && Number.isFinite(ing.qty) && ing.qty > 0, `${meal.id}:${ing.name}`);
      assert.ok(typeof ing.unit === 'string' && ing.unit.trim().length > 0, `${meal.id}:${ing.name}`);
      assert.ok(validAisles.has(ing.aisle), `${meal.id}:${ing.name} invalid aisle ${ing.aisle}`);
      if (ing.seasonalKey !== undefined) {
        assert.ok(Boolean(Data.PRODUCE_BY_KEY[ing.seasonalKey]), `${meal.id}:${ing.name} unknown seasonalKey ${ing.seasonalKey}`);
      }
    }
  }
});

test('all 12 months can generate a valid 7-day plan with zero duplicates and high seasonality', () => {
  for (let month = 1; month <= 12; month++) {
    const plan = Planner.generateWeekPlan({
      month,
      days: 7,
      servings: 2,
      filter: 'all',
      rng: mulberry32(100 + month)
    });
    assert.equal(plan.slots.length, 7, `month ${month} produced 7 days`);

    const ids = new Set(plan.slots.map((s) => s.mealId));
    assert.equal(ids.size, 7, `month ${month} has no duplicate meals`);
    assert.equal(plan.stats.inSeasonCount, 7, `month ${month} all 7 meals in season`);

    // Check protein variety: no adjacent identical proteins
    for (let i = 1; i < plan.slots.length; i++) {
      assert.notEqual(
        plan.slots[i].meal.proteinTag,
        plan.slots[i - 1].meal.proteinTag,
        `month ${month} day ${i} repeated protein ${plan.slots[i].meal.proteinTag}`
      );
    }
  }
});

test('smart generator respects locked days and dietary filters', () => {
  const lockedMeal = Data.MEALS_BY_ID['witloof-ham-gratin-light'];
  const plan = Planner.generateWeekPlan({
    month: 1,
    days: 5,
    servings: 2,
    filter: 'all',
    lockedSlots: { 1: lockedMeal.id },
    rng: mulberry32(42)
  });
  assert.equal(plan.slots[1].mealId, lockedMeal.id);
  assert.equal(plan.slots[1].locked, true);
  assert.equal(new Set(plan.slots.map((s) => s.mealId)).size, 5);

  // Vegetarian filter
  const vegPlan = Planner.generateWeekPlan({
    month: 11,
    days: 5,
    servings: 2,
    filter: 'vegetarian',
    rng: mulberry32(77)
  });
  assert.equal(vegPlan.slots.length, 5);
  for (const s of vegPlan.slots) {
    assert.ok(s.meal.tags.includes('vegetarian'), `expected vegetarian: ${s.meal.id}`);
  }

  // Quick filter (<= 25 min)
  const quickPlan = Planner.generateWeekPlan({
    month: 7,
    days: 5,
    servings: 2,
    filter: 'quick',
    rng: mulberry32(88)
  });
  assert.equal(quickPlan.slots.length, 5);
  for (const s of quickPlan.slots) {
    assert.ok(s.meal.prepMin <= 25, `expected <= 25 min: ${s.meal.id} (${s.meal.prepMin})`);
  }

  // High-protein filter
  const hpPlan = Planner.generateWeekPlan({
    month: 5,
    days: 5,
    servings: 2,
    filter: 'high-protein',
    rng: mulberry32(99)
  });
  assert.equal(hpPlan.slots.length, 5);
  for (const s of hpPlan.slots) {
    assert.ok(s.meal.tags.includes('high-protein'), `expected high-protein: ${s.meal.id}`);
  }
});

test('smart generator increases produce reuse compared to random seasonal selection', () => {
  const rngSmart = mulberry32(2026);
  const rngRand = mulberry32(2026);
  let smartReuseSum = 0;
  let randReuseSum = 0;
  let trials = 0;

  for (let month = 1; month <= 12; month++) {
    const seasonalMeals = Data.MEALS.filter((m) => m.seasons.includes(month));
    for (let t = 0; t < 10; t++) {
      trials++;
      const smartPlan = Planner.generateWeekPlan({
        month,
        days: 5,
        servings: 2,
        filter: 'all',
        rng: rngSmart
      });
      smartReuseSum += smartPlan.stats.reuseRatio;

      // Uniform random sample of 5 distinct in-season meals
      const copy = seasonalMeals.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(rngRand() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      const randSlots = copy.slice(0, 5).map((meal, idx) => ({
        dayIndex: idx,
        dayLabel: Data.DAY_LABELS[idx],
        mealId: meal.id,
        meal
      }));
      randReuseSum += Planner.measureReuseStats(randSlots, month).reuseRatio;
    }
  }

  const smartAvg = smartReuseSum / trials;
  const randAvg = randReuseSum / trials;
  assert.ok(
    smartAvg > randAvg + 0.08,
    `expected smart reuse (${smartAvg.toFixed(3)}) to clearly beat random (${randAvg.toFixed(3)})`
  );
});

test('swap suggestions exclude current week meals and prioritize seasonal overlap', () => {
  const plan = Planner.generateWeekPlan({ month: 1, days: 5, servings: 2, rng: mulberry32(12) });
  const weekIds = new Set(plan.slots.map((s) => s.mealId));
  const suggestions = Planner.getSwapSuggestions(plan, 2, { limit: 5 });

  assert.ok(suggestions.length > 0);
  for (const s of suggestions) {
    assert.ok(!weekIds.has(s.meal.id), `suggestion ${s.meal.id} should not already be in the week`);
  }
  assert.equal(suggestions[0].inSeason, true, 'top swap suggestion is in season');
});

test('grocery aggregator scales servings, merges compatible units, separates incompatible units, and sorts by aisle', () => {
  const customMeals = [
    {
      id: 'm1',
      name: 'Meal 1',
      type: 'dinner',
      prepMin: 20,
      proteinTag: 'chicken',
      tags: ['quick'],
      seasons: [1],
      ingredients: [
        { name: 'Carrot (wortel)', qty: 200, unit: 'g', aisle: 'produce', seasonalKey: 'carrot' },
        { name: 'Leek (prei)', qty: 0.5, unit: 'pcs', aisle: 'produce', seasonalKey: 'leek' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' },
        { name: 'Semi-skimmed milk', qty: 250, unit: 'ml', aisle: 'dairy' },
        { name: 'Tomato (tomaat)', qty: 150, unit: 'g', aisle: 'produce', seasonalKey: 'tomato' }
      ],
      steps: ['a', 'b', 'c']
    },
    {
      id: 'm2',
      name: 'Meal 2',
      type: 'dinner',
      prepMin: 20,
      proteinTag: 'fish',
      tags: ['quick'],
      seasons: [1],
      ingredients: [
        { name: 'Carrot (wortel)', qty: 0.3, unit: 'kg', aisle: 'produce', seasonalKey: 'carrot' }, // compatible with g!
        { name: 'Leek (prei)', qty: 1, unit: 'pcs', aisle: 'produce', seasonalKey: 'leek' },
        { name: 'Olive oil', qty: 1.5, unit: 'tbsp', aisle: 'basics' },
        { name: 'Semi-skimmed milk', qty: 0.5, unit: 'l', aisle: 'dairy' }, // compatible with ml!
        { name: 'Tomato (tomaat)', qty: 2, unit: 'pcs', aisle: 'produce', seasonalKey: 'tomato' }, // incompatible with g!
        { name: 'Cod fillet', qty: 150, unit: 'g', aisle: 'protein' },
        { name: 'Brown rice', qty: 75, unit: 'g', aisle: 'grains' }
      ],
      steps: ['a', 'b', 'c']
    }
  ];

  const plan = {
    month: 1,
    days: 2,
    servings: 2,
    filter: 'all',
    slots: [
      { dayIndex: 0, dayLabel: 'Mon', mealId: 'm1', meal: customMeals[0] },
      { dayIndex: 1, dayLabel: 'Thu', mealId: 'm2', meal: customMeals[1] }
    ]
  };

  const grocery = Planner.buildGroceryList(plan, {
    extras: [{ id: 'ex1', name: 'Coffee', checked: false }]
  });

  // Strict aisle ordering
  assert.deepEqual(
    grocery.groups.map((g) => g.id),
    ['produce', 'protein', 'dairy', 'grains', 'basics', 'extras']
  );

  // Carrot: (200g + 300g) * 2 servings = 1000g -> formatted 1 kg
  const carrot = grocery.items.find((i) => i.name === 'Carrot (wortel)');
  assert.equal(carrot.qty, 1000);
  assert.equal(carrot.unit, 'g');
  assert.equal(carrot.displayAmount, '1 kg');
  assert.deepEqual(carrot.days, ['Mon', 'Thu']);

  // Leek: (0.5 + 1) * 2 = 3 pcs, peak in Jan
  const leek = grocery.items.find((i) => i.name === 'Leek (prei)');
  assert.equal(leek.qty, 3);
  assert.equal(leek.unit, 'pcs');
  assert.equal(leek.isPeak, true);
  assert.deepEqual(leek.days, ['Mon', 'Thu']);

  // Milk: (250 ml + 500 ml) * 2 = 1500 ml -> 1.5 L
  const milk = grocery.items.find((i) => i.name === 'Semi-skimmed milk');
  assert.equal(milk.qty, 1500);
  assert.equal(milk.displayAmount, '1.5 L');

  // Tomato: g and pcs kept strictly separate!
  const tomatoes = grocery.items.filter((i) => i.name === 'Tomato (tomaat)');
  assert.equal(tomatoes.length, 2, 'incompatible units must stay separate');
  const tomG = tomatoes.find((i) => i.unit === 'g');
  const tomPcs = tomatoes.find((i) => i.unit === 'pcs');
  assert.equal(tomG.qty, 300);
  assert.equal(tomPcs.qty, 4);

  // Plain-text formatting
  const txt = Planner.formatGroceryListText(grocery, { month: 1, days: 2, servings: 2 });
  assert.match(txt, /Belgian Seasonal Grocery List \(January · 2 days · 2 servings\)/);
  assert.match(txt, /PRODUCE/);
  assert.match(txt, /- \[ \] 1 kg Carrot \(wortel\) \(Mon, Thu\)/);
  assert.match(txt, /EXTRAS/);
  assert.match(txt, /- \[ \] Coffee/);
});
