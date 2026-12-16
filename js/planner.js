/*
 * Belgian Seasonal Meal & Grocery Planner — Pure Planning & Aggregation Engine.
 * No DOM, no localStorage, no clock reads. UMD module for classic <script src> and Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./data.js'));
  } else {
    root.SeasonalPlanner = factory(root.SeasonalData);
  }
}(typeof self !== 'undefined' ? self : this, function (Data) {
  'use strict';

  function clampInt(val, min, max, fallback) {
    var n = parseInt(val, 10);
    if (isNaN(n)) return fallback;
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  function normText(str) {
    return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function roundQty(n) {
    return Math.round(n * 100) / 100;
  }

  function formatNumber(n) {
    var r = roundQty(n);
    if (Math.abs(r - Math.round(r)) < 0.001) return String(Math.round(r));
    if (Math.abs(r * 4 - Math.round(r * 4)) < 0.01) {
      return String(r);
    }
    return String(Math.round(r * 10) / 10);
  }

  function formatAmount(qty, unit) {
    var u = normText(unit);
    var q = roundQty(qty);
    if (u === 'g' && q >= 1000) {
      return formatNumber(q / 1000) + ' kg';
    }
    if (u === 'ml' && q >= 1000) {
      return formatNumber(q / 1000) + ' L';
    }
    if (u === 'pcs' && Math.abs(q - 1) < 0.001) {
      return '1 pc';
    }
    if (u === 'slices' && Math.abs(q - 1) < 0.001) {
      return '1 slice';
    }
    if (!u) return formatNumber(q);
    return formatNumber(q) + ' ' + u;
  }

  /*
   * Normalize unit into a compatible merge family so g+kg and ml+l merge safely,
   * while incompatible units (e.g. g vs pcs, tbsp vs g) stay strictly separate.
   */
  function normalizeUnit(qty, unit) {
    var u = normText(unit);
    if (u === 'kg') return { qty: qty * 1000, unit: 'g', family: 'g' };
    if (u === 'g' || u === 'gr' || u === 'grams') return { qty: qty, unit: 'g', family: 'g' };
    if (u === 'l' || u === 'lt' || u === 'liter' || u === 'litre') return { qty: qty * 1000, unit: 'ml', family: 'ml' };
    if (u === 'ml') return { qty: qty, unit: 'ml', family: 'ml' };
    if (u === 'pc' || u === 'pcs' || u === 'piece' || u === 'pieces') return { qty: qty, unit: 'pcs', family: 'pcs' };
    if (u === 'slice' || u === 'slices') return { qty: qty, unit: 'slices', family: 'slices' };
    return { qty: qty, unit: u, family: u };
  }

  function buildProduceMap(produceList) {
    var list = produceList || Data.PRODUCE;
    var map = {};
    for (var i = 0; i < list.length; i++) {
      map[list[i].key] = list[i];
    }
    return map;
  }

  function getSeasonalProduce(month, produceList) {
    var m = clampInt(month, 1, 12, 1);
    var list = produceList || Data.PRODUCE;
    var peak = [];
    var other = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (item.months.indexOf(m) === -1) continue;
      var isPeak = item.peakMonths.indexOf(m) !== -1;
      var entry = {
        key: item.key,
        name: item.name,
        category: item.category,
        months: item.months.slice(),
        peakMonths: item.peakMonths.slice(),
        tip: item.tip,
        isPeak: isPeak
      };
      if (isPeak) peak.push(entry);
      else other.push(entry);
    }
    var sortProduce = function (a, b) {
      if (a.category !== b.category) return a.category === 'veg' ? -1 : 1;
      return a.name.localeCompare(b.name);
    };
    peak.sort(sortProduce);
    other.sort(sortProduce);
    return {
      month: m,
      monthInfo: Data.MONTHS[m - 1],
      peak: peak,
      other: other,
      all: peak.concat(other)
    };
  }

  function filterMeals(meals, filter) {
    var list = meals || Data.MEALS;
    if (!filter || filter === 'all') return list.slice();
    return list.filter(function (meal) {
      if (filter === 'vegetarian') return meal.tags.indexOf('vegetarian') !== -1;
      if (filter === 'quick') return meal.prepMin <= 25;
      if (filter === 'high-protein') return meal.tags.indexOf('high-protein') !== -1;
      return true;
    });
  }

  function getMealProduceKeys(meal) {
    var keys = [];
    var seen = {};
    for (var i = 0; i < meal.ingredients.length; i++) {
      var ing = meal.ingredients[i];
      if (ing.aisle !== 'produce' && !ing.seasonalKey) continue;
      var k = ing.seasonalKey || ('produce:' + normText(ing.name));
      if (!seen[k]) {
        seen[k] = true;
        keys.push({ key: k, name: ing.name, seasonalKey: ing.seasonalKey || null });
      }
    }
    return keys;
  }

  function getMealSecondaryKeys(meal) {
    var keys = [];
    var seen = {};
    for (var i = 0; i < meal.ingredients.length; i++) {
      var ing = meal.ingredients[i];
      if (ing.aisle === 'protein' || ing.aisle === 'dairy') {
        var k = ing.aisle + ':' + normText(ing.name);
        if (!seen[k]) {
          seen[k] = true;
          keys.push(k);
        }
      }
    }
    return keys;
  }

  /*
   * Precompute how many in-season candidates share each produce key in a given month.
   * Helps the first slot pick an "anchor" seasonal veg (like leek, chicory, courgette, broccoli)
   * that unlocks low-waste reuse across the rest of the week.
   */
  function buildProduceAffinity(candidates, month) {
    var counts = {};
    for (var i = 0; i < candidates.length; i++) {
      var m = candidates[i];
      if (m.seasons.indexOf(month) === -1) continue;
      var keys = getMealProduceKeys(m);
      for (var j = 0; j < keys.length; j++) {
        var k = keys[j].key;
        counts[k] = (counts[k] || 0) + 1;
      }
    }
    return counts;
  }

  function scoreMealForSlot(meal, ctx) {
    var month = ctx.month;
    var produceMap = ctx.produceMap || Data.PRODUCE_BY_KEY;
    var usedProduceCounts = ctx.usedProduceCounts || {};
    var usedSecondaryCounts = ctx.usedSecondaryCounts || {};
    var adjacentProteins = ctx.adjacentProteins || [];
    var proteinCounts = ctx.proteinCounts || {};
    var lunchCount = ctx.lunchCount || 0;
    var previousIds = ctx.previousIds || {};
    var affinity = ctx.produceAffinity || {};
    var hasAnyChosen = !!ctx.hasAnyChosen;
    var rng = ctx.rng || null;

    var inSeason = meal.seasons.indexOf(month) !== -1;
    var score = inSeason ? 42 : -25;

    var peakProduce = [];
    var sharedProduce = [];
    var prodItems = getMealProduceKeys(meal);
    var overlapBonus = 0;

    for (var i = 0; i < prodItems.length; i++) {
      var p = prodItems[i];
      if (p.seasonalKey && produceMap[p.seasonalKey]) {
        var def = produceMap[p.seasonalKey];
        if (def.peakMonths.indexOf(month) !== -1) {
          score += 8;
          peakProduce.push(def.name);
        } else if (def.months.indexOf(month) !== -1) {
          score += 4;
        } else {
          score -= 6;
        }
      }

      if (usedProduceCounts[p.key]) {
        // Strong reward for reusing produce already bought for another day this week
        var add = p.key === 'potato' || p.key === 'onion' || p.key === 'carrot' ? 10 : 17;
        overlapBonus += add;
        sharedProduce.push(p.name);
      } else if (!hasAnyChosen && affinity[p.key] && affinity[p.key] >= 2) {
        // Good anchor veg for day 1 so later days can share it
        score += Math.min(affinity[p.key] * 2.5, 8);
      }
    }
    score += Math.min(overlapBonus, 44);

    // Secondary perishable reuse (e.g. half a pot of skyr, feta, cottage cheese, tofu, chicken)
    var secKeys = getMealSecondaryKeys(meal);
    var secBonus = 0;
    for (var s = 0; s < secKeys.length; s++) {
      if (usedSecondaryCounts[secKeys[s]]) secBonus += 4;
    }
    score += Math.min(secBonus, 8);

    // Avoid repeating the exact same protein on adjacent days
    var proteinClash = adjacentProteins.indexOf(meal.proteinTag) !== -1;
    if (proteinClash) {
      score -= 32;
    }
    var pCount = proteinCounts[meal.proteinTag] || 0;
    if (pCount >= 2) {
      score -= (pCount - 1) * 10;
    }

    // Keep weekly plan balanced rather than all lunches
    if (meal.type === 'lunch' && lunchCount >= 2) {
      score -= 8;
    }

    // Encourage fresh variety when user clicks Generate Week again
    if (previousIds[meal.id]) {
      score -= 7;
    }

    if (rng) {
      score += rng() * 5;
    }

    return {
      score: Math.round(score * 100) / 100,
      inSeason: inSeason,
      peakProduce: peakProduce,
      sharedProduce: sharedProduce,
      proteinClash: proteinClash
    };
  }

  function measureReuseStats(slots, month) {
    var produceUsage = {};
    var totalProduceUses = 0;
    var inSeasonCount = 0;

    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      if (!slot || !slot.meal) continue;
      if (typeof month === 'number' && slot.meal.seasons.indexOf(month) !== -1) {
        inSeasonCount++;
      }
      var prodItems = getMealProduceKeys(slot.meal);
      for (var j = 0; j < prodItems.length; j++) {
        var p = prodItems[j];
        totalProduceUses++;
        if (!produceUsage[p.key]) {
          produceUsage[p.key] = { key: p.key, name: p.name, days: [], count: 0 };
        }
        produceUsage[p.key].count++;
        produceUsage[p.key].days.push(slot.dayLabel || Data.DAY_LABELS[slot.dayIndex] || ('Day ' + (i + 1)));
      }
    }

    var uniqueProduceCount = 0;
    var sharedProduce = [];
    var keys = Object.keys(produceUsage);
    for (var k = 0; k < keys.length; k++) {
      uniqueProduceCount++;
      var entry = produceUsage[keys[k]];
      if (entry.count >= 2) {
        sharedProduce.push(entry);
      }
    }
    sharedProduce.sort(function (a, b) {
      if (b.count !== a.count) return b.count - a.count;
      return a.name.localeCompare(b.name);
    });

    var reuseRatio = totalProduceUses > 0
      ? Math.round(((totalProduceUses - uniqueProduceCount) / totalProduceUses) * 1000) / 1000
      : 0;

    return {
      inSeasonCount: inSeasonCount,
      totalProduceUses: totalProduceUses,
      uniqueProduceCount: uniqueProduceCount,
      reusedProduceCount: sharedProduce.length,
      reuseRatio: reuseRatio,
      sharedProduce: sharedProduce
    };
  }

  function annotateSlots(slots, month, produceMap) {
    var prodCounts = {};
    var i, j, p;
    for (i = 0; i < slots.length; i++) {
      if (!slots[i] || !slots[i].meal) continue;
      var pKeys = getMealProduceKeys(slots[i].meal);
      for (j = 0; j < pKeys.length; j++) {
        prodCounts[pKeys[j].key] = (prodCounts[pKeys[j].key] || 0) + 1;
      }
    }

    for (i = 0; i < slots.length; i++) {
      var s = slots[i];
      if (!s || !s.meal) continue;
      var meal = s.meal;
      var items = getMealProduceKeys(meal);
      var shared = [];
      var peak = [];
      for (j = 0; j < items.length; j++) {
        p = items[j];
        if (prodCounts[p.key] >= 2) shared.push(p.name);
        if (p.seasonalKey && produceMap[p.seasonalKey] && produceMap[p.seasonalKey].peakMonths.indexOf(month) !== -1) {
          peak.push(produceMap[p.seasonalKey].name);
        }
      }
      s.inSeason = meal.seasons.indexOf(month) !== -1;
      s.sharedProduce = shared;
      s.peakProduce = peak;
    }
  }

  function generateWeekPlan(options) {
    var opts = options || {};
    var month = clampInt(opts.month, 1, 12, 1);
    var days = clampInt(opts.days, 3, 7, 5);
    var servings = clampInt(opts.servings, 1, 4, 2);
    var filter = opts.filter || 'all';
    var allMeals = opts.meals || Data.MEALS;
    var produceMap = buildProduceMap(opts.produce || Data.PRODUCE);
    var rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    var lockedSlots = opts.lockedSlots || {};
    var previousIds = {};
    if (Array.isArray(opts.previousPlanIds)) {
      for (var p = 0; p < opts.previousPlanIds.length; p++) {
        previousIds[opts.previousPlanIds[p]] = true;
      }
    }

    var mealsById = {};
    for (var i = 0; i < allMeals.length; i++) {
      mealsById[allMeals[i].id] = allMeals[i];
    }

    var filteredPool = filterMeals(allMeals, filter);
    var slots = new Array(days);
    var usedMealIds = {};
    var usedProduceCounts = {};
    var usedSecondaryCounts = {};
    var proteinCounts = {};
    var lunchCount = 0;
    var chosenCount = 0;

    function recordMeal(meal) {
      usedMealIds[meal.id] = true;
      chosenCount++;
      proteinCounts[meal.proteinTag] = (proteinCounts[meal.proteinTag] || 0) + 1;
      if (meal.type === 'lunch') lunchCount++;
      var pKeys = getMealProduceKeys(meal);
      for (var a = 0; a < pKeys.length; a++) {
        usedProduceCounts[pKeys[a].key] = (usedProduceCounts[pKeys[a].key] || 0) + 1;
      }
      var sKeys = getMealSecondaryKeys(meal);
      for (var b = 0; b < sKeys.length; b++) {
        usedSecondaryCounts[sKeys[b]] = (usedSecondaryCounts[sKeys[b]] || 0) + 1;
      }
    }

    // 1. Place locked slots first
    for (var d = 0; d < days; d++) {
      var lockedId = lockedSlots[d];
      if (lockedId && mealsById[lockedId] && !usedMealIds[lockedId]) {
        var lockedMeal = mealsById[lockedId];
        slots[d] = {
          dayIndex: d,
          dayLabel: Data.DAY_LABELS[d],
          mealId: lockedMeal.id,
          meal: lockedMeal,
          locked: true,
          inSeason: false,
          sharedProduce: [],
          peakProduce: []
        };
        recordMeal(lockedMeal);
      }
    }

    var affinity = buildProduceAffinity(filteredPool, month);

    // 2. Fill remaining unlocked slots sequentially
    for (var day = 0; day < days; day++) {
      if (slots[day]) continue;

      var pool = filteredPool.filter(function (m) { return !usedMealIds[m.id]; });
      if (pool.length === 0) {
        pool = allMeals.filter(function (m) { return !usedMealIds[m.id]; });
      }
      if (pool.length === 0) break;

      var adjacentProteins = [];
      if (day > 0 && slots[day - 1] && slots[day - 1].meal) {
        adjacentProteins.push(slots[day - 1].meal.proteinTag);
      }
      if (day + 1 < days && slots[day + 1] && slots[day + 1].meal) {
        adjacentProteins.push(slots[day + 1].meal.proteinTag);
      }

      var bestMeal = null;
      var bestScore = -Infinity;
      for (var c = 0; c < pool.length; c++) {
        var candidate = pool[c];
        var res = scoreMealForSlot(candidate, {
          month: month,
          produceMap: produceMap,
          usedProduceCounts: usedProduceCounts,
          usedSecondaryCounts: usedSecondaryCounts,
          adjacentProteins: adjacentProteins,
          proteinCounts: proteinCounts,
          lunchCount: lunchCount,
          previousIds: previousIds,
          produceAffinity: affinity,
          hasAnyChosen: chosenCount > 0,
          rng: rng
        });
        if (res.score > bestScore) {
          bestScore = res.score;
          bestMeal = candidate;
        }
      }

      slots[day] = {
        dayIndex: day,
        dayLabel: Data.DAY_LABELS[day],
        mealId: bestMeal.id,
        meal: bestMeal,
        locked: false,
        inSeason: false,
        sharedProduce: [],
        peakProduce: []
      };
      recordMeal(bestMeal);
    }

    // Compact in case of tiny custom meal arrays
    var finalSlots = slots.filter(Boolean);
    annotateSlots(finalSlots, month, produceMap);

    return {
      month: month,
      days: days,
      servings: servings,
      filter: filter,
      slots: finalSlots,
      stats: measureReuseStats(finalSlots, month)
    };
  }

  function rebuildPlanFromSlots(meta, rawSlots, options) {
    var opts = options || {};
    var month = clampInt(meta.month, 1, 12, 1);
    var days = clampInt(meta.days, 3, 7, 5);
    var servings = clampInt(meta.servings, 1, 4, 2);
    var filter = meta.filter || 'all';
    var allMeals = opts.meals || Data.MEALS;
    var produceMap = buildProduceMap(opts.produce || Data.PRODUCE);
    var mealsById = {};
    for (var i = 0; i < allMeals.length; i++) mealsById[allMeals[i].id] = allMeals[i];

    var slots = [];
    for (var d = 0; d < rawSlots.length && d < days; d++) {
      var entry = rawSlots[d];
      var meal = entry && (entry.meal || mealsById[entry.mealId]);
      if (!meal) continue;
      slots.push({
        dayIndex: d,
        dayLabel: Data.DAY_LABELS[d],
        mealId: meal.id,
        meal: meal,
        locked: !!entry.locked,
        inSeason: false,
        sharedProduce: [],
        peakProduce: []
      });
    }
    annotateSlots(slots, month, produceMap);
    return {
      month: month,
      days: days,
      servings: servings,
      filter: filter,
      slots: slots,
      stats: measureReuseStats(slots, month)
    };
  }

  function getSwapSuggestions(plan, dayIndex, options) {
    var opts = options || {};
    var allMeals = opts.meals || Data.MEALS;
    var produceMap = buildProduceMap(opts.produce || Data.PRODUCE);
    var limit = opts.limit || 6;
    var excludeIds = {};
    var usedProduceCounts = {};
    var usedSecondaryCounts = {};
    var proteinCounts = {};
    var lunchCount = 0;
    var adjacentProteins = [];

    for (var i = 0; i < plan.slots.length; i++) {
      var s = plan.slots[i];
      if (!s || !s.meal) continue;
      excludeIds[s.meal.id] = true;
      if (i === dayIndex) continue;

      if (i === dayIndex - 1 || i === dayIndex + 1) {
        adjacentProteins.push(s.meal.proteinTag);
      }
      proteinCounts[s.meal.proteinTag] = (proteinCounts[s.meal.proteinTag] || 0) + 1;
      if (s.meal.type === 'lunch') lunchCount++;
      var pKeys = getMealProduceKeys(s.meal);
      for (var a = 0; a < pKeys.length; a++) {
        usedProduceCounts[pKeys[a].key] = (usedProduceCounts[pKeys[a].key] || 0) + 1;
      }
      var sKeys = getMealSecondaryKeys(s.meal);
      for (var b = 0; b < sKeys.length; b++) {
        usedSecondaryCounts[sKeys[b]] = (usedSecondaryCounts[sKeys[b]] || 0) + 1;
      }
    }

    var pool = filterMeals(allMeals, opts.ignoreFilter ? 'all' : plan.filter)
      .filter(function (m) { return !excludeIds[m.id]; });

    if (pool.length === 0) {
      pool = allMeals.filter(function (m) { return !excludeIds[m.id]; });
    }

    var scored = pool.map(function (meal) {
      var res = scoreMealForSlot(meal, {
        month: plan.month,
        produceMap: produceMap,
        usedProduceCounts: usedProduceCounts,
        usedSecondaryCounts: usedSecondaryCounts,
        adjacentProteins: adjacentProteins,
        proteinCounts: proteinCounts,
        lunchCount: lunchCount,
        hasAnyChosen: true,
        rng: null
      });
      return {
        meal: meal,
        score: res.score,
        inSeason: res.inSeason,
        peakProduce: res.peakProduce,
        sharedProduce: res.sharedProduce,
        proteinClash: res.proteinClash
      };
    });

    scored.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.meal.name.localeCompare(b.meal.name);
    });

    return scored.slice(0, limit);
  }

  function buildGroceryList(plan, options) {
    var opts = options || {};
    var servings = clampInt(plan && plan.servings, 1, 4, 2);
    var month = clampInt(plan && plan.month, 1, 12, 1);
    var slots = (plan && plan.slots) || [];
    var produceMap = buildProduceMap(opts.produce || Data.PRODUCE);
    var checkedMap = opts.checkedMap || {};
    var extras = Array.isArray(opts.extras) ? opts.extras : [];

    var bucket = {};
    var itemKeys = [];

    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      if (!slot || !slot.meal) continue;
      var dayLabel = slot.dayLabel || Data.DAY_LABELS[slot.dayIndex] || ('Day ' + (i + 1));
      var ings = slot.meal.ingredients || [];

      for (var j = 0; j < ings.length; j++) {
        var ing = ings[j];
        var scaledQty = ing.qty * servings;
        var norm = normalizeUnit(scaledQty, ing.unit);
        var key = normText(ing.name) + '::' + norm.family;

        if (!bucket[key]) {
          var pDef = ing.seasonalKey ? produceMap[ing.seasonalKey] : null;
          bucket[key] = {
            key: key,
            name: ing.name,
            qty: 0,
            unit: norm.unit,
            displayAmount: '',
            aisle: ing.aisle || 'basics',
            seasonalKey: ing.seasonalKey || null,
            isSeasonal: pDef ? pDef.months.indexOf(month) !== -1 : false,
            isPeak: pDef ? pDef.peakMonths.indexOf(month) !== -1 : false,
            days: [],
            _daySeen: {},
            checked: !!checkedMap[key],
            isExtra: false
          };
          itemKeys.push(key);
        }

        var entry = bucket[key];
        entry.qty = roundQty(entry.qty + norm.qty);
        if (!entry._daySeen[dayLabel]) {
          entry._daySeen[dayLabel] = true;
          entry.days.push(dayLabel);
        }
      }
    }

    var aisleMap = {};
    var groups = [];
    for (var a = 0; a < Data.AISLES.length; a++) {
      var aisleDef = Data.AISLES[a];
      var grp = { id: aisleDef.id, label: aisleDef.label, items: [] };
      aisleMap[aisleDef.id] = grp;
      groups.push(grp);
    }

    var allItems = [];
    for (var k = 0; k < itemKeys.length; k++) {
      var item = bucket[itemKeys[k]];
      delete item._daySeen;
      item.displayAmount = formatAmount(item.qty, item.unit);
      allItems.push(item);
      var targetGrp = aisleMap[item.aisle] || aisleMap.basics;
      targetGrp.items.push(item);
    }

    // Sort items within each aisle alphabetically (and by unit if same name has incompatible units)
    for (var g = 0; g < groups.length; g++) {
      groups[g].items.sort(function (x, y) {
        var cmp = x.name.localeCompare(y.name);
        if (cmp !== 0) return cmp;
        return x.unit.localeCompare(y.unit);
      });
    }

    // Remove empty aisles from groups
    var nonEmptyGroups = groups.filter(function (grp) { return grp.items.length > 0; });

    // Append custom extras
    if (extras.length > 0) {
      var extraItems = [];
      for (var e = 0; e < extras.length; e++) {
        var ex = extras[e];
        if (!ex || !String(ex.name || '').trim()) continue;
        var exItem = {
          key: 'extra::' + (ex.id || e),
          extraId: ex.id || String(e),
          name: String(ex.name).trim(),
          qty: null,
          unit: '',
          displayAmount: '',
          aisle: 'extras',
          seasonalKey: null,
          isSeasonal: false,
          isPeak: false,
          days: [],
          checked: !!ex.checked,
          isExtra: true
        };
        extraItems.push(exItem);
        allItems.push(exItem);
      }
      if (extraItems.length > 0) {
        nonEmptyGroups.push({ id: 'extras', label: 'Extras', items: extraItems });
      }
    }

    var checkedCount = 0;
    for (var t = 0; t < allItems.length; t++) {
      if (allItems[t].checked) checkedCount++;
    }

    return {
      groups: nonEmptyGroups,
      items: allItems,
      totalCount: allItems.length,
      checkedCount: checkedCount
    };
  }

  function formatGroceryListText(grocery, meta) {
    var m = meta || {};
    var monthObj = m.month ? Data.MONTHS[clampInt(m.month, 1, 12, 1) - 1] : null;
    var header = 'Belgian Seasonal Grocery List';
    var parts = [];
    if (monthObj) parts.push(monthObj.name);
    if (m.days) parts.push(m.days + ' days');
    if (m.servings) parts.push(m.servings + (m.servings === 1 ? ' serving' : ' servings'));
    if (parts.length) header += ' (' + parts.join(' · ') + ')';

    var lines = [header, ''];
    for (var g = 0; g < grocery.groups.length; g++) {
      var grp = grocery.groups[g];
      lines.push(grp.label.toUpperCase());
      for (var i = 0; i < grp.items.length; i++) {
        var it = grp.items[i];
        var box = it.checked ? '[x]' : '[ ]';
        var amt = it.displayAmount ? it.displayAmount + ' ' : '';
        var dayNote = it.aisle === 'produce' && it.days.length ? ' (' + it.days.join(', ') + ')' : '';
        lines.push('- ' + box + ' ' + amt + it.name + dayNote);
      }
      lines.push('');
    }
    return lines.join('\n').trim() + '\n';
  }

  return {
    clampInt: clampInt,
    normText: normText,
    formatNumber: formatNumber,
    formatAmount: formatAmount,
    normalizeUnit: normalizeUnit,
    getSeasonalProduce: getSeasonalProduce,
    filterMeals: filterMeals,
    getMealProduceKeys: getMealProduceKeys,
    scoreMealForSlot: scoreMealForSlot,
    measureReuseStats: measureReuseStats,
    generateWeekPlan: generateWeekPlan,
    rebuildPlanFromSlots: rebuildPlanFromSlots,
    getSwapSuggestions: getSwapSuggestions,
    buildGroceryList: buildGroceryList,
    formatGroceryListText: formatGroceryListText
  };
}));
