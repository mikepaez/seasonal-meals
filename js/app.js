/*
 * Belgian Seasonal Meal & Grocery Planner — UI Controller.
 * Classic script (runs directly over file:// and GitHub Pages).
 */
(function (root) {
  'use strict';

  var Data = root.SeasonalData;
  var Planner = root.SeasonalPlanner;
  var STORAGE_PREFIX = 'seasonmeals:';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadStore(key, fallback) {
    try {
      var raw = root.localStorage.getItem(STORAGE_PREFIX + key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveStore(key, value) {
    try {
      root.localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    } catch (_) {
      // Ignore storage quota or private-mode errors
    }
  }

  function currentMonth() {
    return new Date().getMonth() + 1;
  }

  var state = {
    month: currentMonth(),
    days: 5,
    servings: 2,
    filter: 'all',
    activeTab: 'plan',
    theme: 'auto',
    plan: null,
    checkedMap: {},
    extras: [],
    recipeSearch: '',
    recipeSeasonOnly: false,
    recipeProduceKey: null,
    pickDayIndex: null,
    lastCopiedText: ''
  };

  var toastTimer = null;

  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 2400);
  }

  function applyTheme(theme) {
    state.theme = theme;
    var docEl = document.documentElement;
    if (theme === 'light' || theme === 'dark') {
      docEl.setAttribute('data-theme', theme);
    } else {
      docEl.removeAttribute('data-theme');
    }
    var icon = document.getElementById('themeIcon');
    if (icon) {
      icon.textContent = theme === 'dark' ? '☀' : (theme === 'light' ? '☾' : '◐');
    }
    saveStore('theme', theme);
  }

  function persistState() {
    saveStore('prefs', {
      month: state.month,
      days: state.days,
      servings: state.servings,
      filter: state.filter
    });
    if (state.plan) {
      saveStore('plan', {
        month: state.plan.month,
        days: state.plan.days,
        servings: state.plan.servings,
        filter: state.plan.filter,
        slots: state.plan.slots.map(function (s) {
          return { mealId: s.mealId, locked: !!s.locked };
        })
      });
    }
    saveStore('checked', state.checkedMap);
    saveStore('extras', state.extras);
  }

  function getLockedSlotsMap() {
    var locked = {};
    if (!state.plan) return locked;
    for (var i = 0; i < state.plan.slots.length; i++) {
      var s = state.plan.slots[i];
      if (s && s.locked && i < state.days) {
        locked[i] = s.mealId;
      }
    }
    return locked;
  }

  function regeneratePlan(preserveLocks) {
    var lockedSlots = preserveLocks ? getLockedSlotsMap() : {};
    var prevIds = state.plan ? state.plan.slots.map(function (s) { return s.mealId; }) : [];
    state.plan = Planner.generateWeekPlan({
      month: state.month,
      days: state.days,
      servings: state.servings,
      filter: state.filter,
      lockedSlots: lockedSlots,
      previousPlanIds: prevIds
    });
    persistState();
    renderAll();
  }

  function resizeOrUpdatePlan() {
    if (!state.plan) {
      regeneratePlan(false);
      return;
    }
    // Keep existing days up to state.days; fill any added days smartly
    var locked = {};
    for (var i = 0; i < state.plan.slots.length && i < state.days; i++) {
      locked[i] = state.plan.slots[i].mealId;
    }
    var lockFlags = {};
    for (var j = 0; j < state.plan.slots.length && j < state.days; j++) {
      lockFlags[j] = !!state.plan.slots[j].locked;
    }

    var nextPlan = Planner.generateWeekPlan({
      month: state.month,
      days: state.days,
      servings: state.servings,
      filter: state.filter,
      lockedSlots: locked
    });
    // Restore real lock flags (only slots the user actually locked stay locked)
    for (var k = 0; k < nextPlan.slots.length; k++) {
      nextPlan.slots[k].locked = !!lockFlags[k];
    }
    state.plan = nextPlan;
    persistState();
    renderAll();
  }

  function hydrateState() {
    var savedTheme = loadStore('theme', 'auto');
    applyTheme(savedTheme);

    var prefs = loadStore('prefs', null);
    if (prefs) {
      state.month = Planner.clampInt(prefs.month, 1, 12, currentMonth());
      state.days = Planner.clampInt(prefs.days, 3, 7, 5);
      state.servings = Planner.clampInt(prefs.servings, 1, 4, 2);
      state.filter = prefs.filter || 'all';
    }

    state.checkedMap = loadStore('checked', {}) || {};
    state.extras = loadStore('extras', []) || [];

    var savedPlan = loadStore('plan', null);
    if (savedPlan && Array.isArray(savedPlan.slots) && savedPlan.slots.length > 0) {
      var rebuilt = Planner.rebuildPlanFromSlots({
        month: state.month,
        days: state.days,
        servings: state.servings,
        filter: state.filter
      }, savedPlan.slots);
      if (rebuilt.slots.length === state.days) {
        state.plan = rebuilt;
        return;
      }
    }

    state.plan = Planner.generateWeekPlan({
      month: state.month,
      days: state.days,
      servings: state.servings,
      filter: state.filter
    });
    persistState();
  }

  /* ---------- Rendering ---------- */

  function renderHeaderAndControls() {
    var monthSel = document.getElementById('monthSelect');
    if (monthSel && monthSel.options.length === 0) {
      var html = '';
      for (var i = 0; i < Data.MONTHS.length; i++) {
        var m = Data.MONTHS[i];
        html += '<option value="' + m.num + '">' + esc(m.name) + '</option>';
      }
      monthSel.innerHTML = html;
    }
    if (monthSel) monthSel.value = String(state.month);

    var setSeg = function (containerId, attr, activeVal) {
      var btns = document.querySelectorAll('#' + containerId + ' button');
      for (var b = 0; b < btns.length; b++) {
        btns[b].setAttribute('aria-pressed', btns[b].getAttribute(attr) === String(activeVal) ? 'true' : 'false');
      }
    };
    setSeg('daysSeg', 'data-days', state.days);
    setSeg('servingsSeg', 'data-servings', state.servings);
    setSeg('filterSeg', 'data-filter', state.filter);
  }

  function renderPlan() {
    var summaryEl = document.getElementById('planSummary');
    var listEl = document.getElementById('planList');
    if (!state.plan || !summaryEl || !listEl) return;

    var stats = state.plan.stats;
    var monthName = Data.MONTHS[state.month - 1].name;
    var sharedText = stats.sharedProduce.length
      ? 'Shared to cut waste: ' + stats.sharedProduce.slice(0, 5).map(function (p) {
          return p.name + ' (' + p.days.join(', ') + ')';
        }).join(' · ')
      : 'Tip: generate or swap meals to share produce across multiple days.';

    summaryEl.innerHTML =
      '<div class="summary-top">' +
        '<span>' + esc(monthName) + ': ' + stats.inSeasonCount + '/' + state.plan.slots.length + ' in-season meals</span>' +
        '<span>' + stats.reusedProduceCount + ' reused produce items</span>' +
      '</div>' +
      '<div class="summary-shared">' + esc(sharedText) + '</div>';

    var html = '';
    for (var i = 0; i < state.plan.slots.length; i++) {
      var slot = state.plan.slots[i];
      var meal = slot.meal;
      var proteinLabel = Data.PROTEIN_LABELS[meal.proteinTag] || meal.proteinTag;
      var lockLabel = slot.locked ? 'Locked' : 'Lock';

      var pills = '<span class="pill">' + meal.prepMin + ' min</span>' +
        '<span class="pill">' + esc(proteinLabel) + '</span>' +
        '<span class="pill">' + esc(meal.type === 'lunch' ? 'Lunch' : 'Dinner') + '</span>';

      if (slot.peakProduce.length > 0) {
        pills += '<span class="pill pill-peak">Peak season</span>';
      } else if (slot.inSeason) {
        pills += '<span class="pill pill-season">In season</span>';
      }

      if (meal.tags.indexOf('vegetarian') !== -1) {
        pills += '<span class="pill">Veg</span>';
      }

      var sharedLine = slot.sharedProduce.length
        ? '<p class="day-shared-note">Reuses: ' + esc(slot.sharedProduce.join(', ')) + '</p>'
        : '';

      html +=
        '<article class="day-card' + (slot.locked ? ' is-locked' : '') + '" data-day="' + i + '">' +
          '<div class="day-card-top">' +
            '<div>' +
              '<span class="day-badge">' + esc(slot.dayLabel) + '</span>' +
              '<div>' +
                '<button type="button" class="day-meal-btn" data-action="view-recipe" data-meal-id="' + esc(meal.id) + '">' +
                  '<span class="day-meal-title">' + esc(meal.name) + '</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="pill-row">' + pills + '</div>' +
          sharedLine +
          '<div class="day-actions">' +
            '<button type="button" class="btn btn-ghost btn-xs btn-lock" data-action="lock" data-day="' + i + '" aria-pressed="' + (slot.locked ? 'true' : 'false') + '">' +
              (slot.locked ? '★ ' : '☆ ') + lockLabel +
            '</button>' +
            '<button type="button" class="btn btn-ghost btn-xs" data-action="swap" data-day="' + i + '">↻ Swap</button>' +
            '<button type="button" class="btn btn-ghost btn-xs" data-action="pick" data-day="' + i + '">Pick…</button>' +
            '<button type="button" class="btn btn-ghost btn-xs" data-action="view-recipe" data-meal-id="' + esc(meal.id) + '">Recipe</button>' +
          '</div>' +
        '</article>';
    }
    listEl.innerHTML = html;
  }

  function getCurrentGrocery() {
    return Planner.buildGroceryList(state.plan, {
      checkedMap: state.checkedMap,
      extras: state.extras
    });
  }

  function renderGroceries() {
    var grocery = getCurrentGrocery();
    var remaining = grocery.totalCount - grocery.checkedCount;
    var badgeEl = document.getElementById('groceryTabBadge');
    if (badgeEl) badgeEl.textContent = String(remaining);

    var metaEl = document.getElementById('groceryMeta');
    if (metaEl) {
      metaEl.textContent = grocery.checkedCount + ' / ' + grocery.totalCount + ' checked · ' +
        state.servings + (state.servings === 1 ? ' serving' : ' servings') + ' · ' + state.days + ' days';
    }

    var groupsEl = document.getElementById('groceryGroups');
    if (!groupsEl) return;

    if (grocery.groups.length === 0) {
      groupsEl.innerHTML = '<p class="muted">No items yet. Generate a weekly plan or add custom extras above.</p>';
      return;
    }

    var html = '';
    for (var g = 0; g < grocery.groups.length; g++) {
      var grp = grocery.groups[g];
      html += '<section class="aisle-card" data-aisle="' + esc(grp.id) + '">' +
        '<div class="aisle-title">' +
          '<span>' + esc(grp.label) + '</span>' +
          '<span>' + grp.items.length + '</span>' +
        '</div>' +
        '<ul class="grocery-list">';

      for (var i = 0; i < grp.items.length; i++) {
        var it = grp.items[i];
        var dayTags = '';
        if (it.aisle === 'produce' && it.days.length > 0) {
          dayTags += '<span class="day-tags"><span class="day-tag">' + esc(it.days.join(', ')) + '</span></span>';
        }
        var peakTag = it.isPeak ? '<span class="pill pill-peak">Peak</span>' : '';
        var amtHtml = it.displayAmount ? '<span class="grocery-amt">' + esc(it.displayAmount) + '</span>' : '';
        var delBtn = it.isExtra
          ? '<button type="button" class="extra-del-btn" data-action="remove-extra" data-extra-id="' + esc(it.extraId) + '" aria-label="Remove ' + esc(it.name) + '">✕</button>'
          : '';

        html +=
          '<li class="grocery-item' + (it.checked ? ' is-checked' : '') + '">' +
            '<label class="grocery-check-label">' +
              '<input type="checkbox" data-action="toggle-item" data-item-key="' + esc(it.key) + '"' +
                (it.isExtra ? ' data-extra-id="' + esc(it.extraId) + '"' : '') +
                (it.checked ? ' checked' : '') + '>' +
              '<span class="grocery-text">' +
                amtHtml +
                '<span class="grocery-name">' + esc(it.name) + '</span>' +
                peakTag +
                dayTags +
              '</span>' +
            '</label>' +
            delBtn +
          '</li>';
      }
      html += '</ul></section>';
    }
    groupsEl.innerHTML = html;
  }

  function renderSeason() {
    var seasonal = Planner.getSeasonalProduce(state.month);
    var titleEl = document.getElementById('seasonTitle');
    var subEl = document.getElementById('seasonSub');
    var contentEl = document.getElementById('seasonContent');
    if (!contentEl) return;

    if (titleEl) {
      titleEl.textContent = seasonal.monthInfo.name + ' in Belgium (' + seasonal.monthInfo.season + ')';
    }
    if (subEl) {
      subEl.textContent = seasonal.peak.length + ' peak/budget-friendly picks · ' +
        seasonal.all.length + ' local fruits & veg in season.';
    }

    var countMealsForProduce = function (key) {
      var n = 0;
      for (var i = 0; i < Data.MEALS.length; i++) {
        var ings = Data.MEALS[i].ingredients;
        for (var j = 0; j < ings.length; j++) {
          if (ings[j].seasonalKey === key) { n++; break; }
        }
      }
      return n;
    };

    var renderCards = function (items, isPeakSection) {
      var out = '<div class="produce-grid">';
      for (var i = 0; i < items.length; i++) {
        var p = items[i];
        var mealCount = countMealsForProduce(p.key);
        out +=
          '<article class="produce-card' + (isPeakSection ? ' is-peak' : '') + '">' +
            '<div class="produce-top">' +
              '<span class="produce-name">' + esc(p.name) + '</span>' +
              '<span class="pill' + (isPeakSection ? ' pill-peak' : '') + '">' +
                (isPeakSection ? 'Peak · Budget' : (p.category === 'fruit' ? 'Fruit' : 'Veg')) +
              '</span>' +
            '</div>' +
            '<p class="produce-tip">' + esc(p.tip) + '</p>' +
            '<div class="produce-foot">' +
              '<span class="small muted">' + (p.category === 'fruit' ? 'Fruit' : 'Vegetable') + '</span>' +
              (mealCount > 0
                ? '<button type="button" class="link-btn" data-action="filter-by-produce" data-produce-key="' + esc(p.key) + '">' +
                    mealCount + (mealCount === 1 ? ' meal' : ' meals') + ' →' +
                  '</button>'
                : '<span class="small muted">Great snack / side</span>') +
            '</div>' +
          '</article>';
      }
      out += '</div>';
      return out;
    };

    var html = '';
    if (seasonal.peak.length > 0) {
      html += '<section class="season-group">' +
        '<h3 class="season-group-title"><span class="pill pill-peak">Best Value</span> Peak &amp; Budget-Friendly Right Now</h3>' +
        renderCards(seasonal.peak, true) +
      '</section>';
    }
    if (seasonal.other.length > 0) {
      html += '<section class="season-group">' +
        '<h3 class="season-group-title">Also In Season</h3>' +
        renderCards(seasonal.other, false) +
      '</section>';
    }
    contentEl.innerHTML = html;
  }

  function renderRecipes() {
    var listEl = document.getElementById('recipeList');
    var countEl = document.getElementById('recipeCount');
    var chipRow = document.getElementById('recipeProduceChip');
    if (!listEl) return;

    var q = Planner.normText(state.recipeSearch);
    var produceKey = state.recipeProduceKey;

    if (chipRow) {
      if (produceKey && Data.PRODUCE_BY_KEY[produceKey]) {
        chipRow.hidden = false;
        chipRow.innerHTML =
          '<span class="pill pill-season">Produce: ' + esc(Data.PRODUCE_BY_KEY[produceKey].name) + '</span>' +
          '<button type="button" class="btn btn-ghost btn-xs" id="clearProduceFilterBtn">Clear</button>';
      } else {
        chipRow.hidden = true;
        chipRow.innerHTML = '';
      }
    }

    var matches = Data.MEALS.filter(function (meal) {
      if (state.recipeSeasonOnly && meal.seasons.indexOf(state.month) === -1) return false;
      if (produceKey) {
        var hasKey = meal.ingredients.some(function (ing) { return ing.seasonalKey === produceKey; });
        if (!hasKey) return false;
      }
      if (q) {
        var hay = meal.name + ' ' + meal.proteinTag + ' ' + meal.tags.join(' ') + ' ' +
          meal.ingredients.map(function (i) { return i.name; }).join(' ');
        if (Planner.normText(hay).indexOf(q) === -1) return false;
      }
      return true;
    });

    // Sort in-season meals first
    matches.sort(function (a, b) {
      var aIn = a.seasons.indexOf(state.month) !== -1 ? 1 : 0;
      var bIn = b.seasons.indexOf(state.month) !== -1 ? 1 : 0;
      if (bIn !== aIn) return bIn - aIn;
      return a.name.localeCompare(b.name);
    });

    if (countEl) {
      countEl.textContent = matches.length + ' of ' + Data.MEALS.length + ' meals';
    }

    var dayOpts = '';
    for (var d = 0; d < state.days; d++) {
      dayOpts += '<option value="' + d + '">Put on ' + Data.DAY_LABELS[d] + '</option>';
    }

    var html = '';
    for (var i = 0; i < matches.length; i++) {
      var meal = matches[i];
      var inSeason = meal.seasons.indexOf(state.month) !== -1;
      var proteinLabel = Data.PROTEIN_LABELS[meal.proteinTag] || meal.proteinTag;
      html +=
        '<article class="recipe-card">' +
          '<button type="button" class="day-meal-btn" data-action="view-recipe" data-meal-id="' + esc(meal.id) + '">' +
            '<span class="day-meal-title">' + esc(meal.name) + '</span>' +
          '</button>' +
          '<div class="pill-row">' +
            '<span class="pill">' + meal.prepMin + ' min</span>' +
            '<span class="pill">' + esc(proteinLabel) + '</span>' +
            (inSeason ? '<span class="pill pill-season">In season</span>' : '<span class="pill">Off-season</span>') +
            (meal.tags.indexOf('vegetarian') !== -1 ? '<span class="pill">Veg</span>' : '') +
            (meal.tags.indexOf('high-protein') !== -1 ? '<span class="pill">High-P</span>' : '') +
          '</div>' +
          '<div class="recipe-card-actions">' +
            '<button type="button" class="btn btn-ghost btn-xs" data-action="view-recipe" data-meal-id="' + esc(meal.id) + '">View recipe</button>' +
            '<select class="recipe-day-select" data-assign-day-for="' + esc(meal.id) + '" aria-label="Choose day for ' + esc(meal.name) + '">' +
              dayOpts +
            '</select>' +
            '<button type="button" class="btn btn-xs" data-action="assign-recipe" data-meal-id="' + esc(meal.id) + '">Add</button>' +
          '</div>' +
        '</article>';
    }
    listEl.innerHTML = html || '<p class="muted">No meals match that filter.</p>';
  }

  function renderTabs() {
    var tabs = document.querySelectorAll('.tab-btn');
    for (var i = 0; i < tabs.length; i++) {
      var tabName = tabs[i].getAttribute('data-tab');
      var active = tabName === state.activeTab;
      tabs[i].setAttribute('aria-selected', active ? 'true' : 'false');
    }
    var map = {
      plan: 'panelPlan',
      groceries: 'panelGroceries',
      season: 'panelSeason',
      recipes: 'panelRecipes'
    };
    var keys = Object.keys(map);
    for (var k = 0; k < keys.length; k++) {
      var panel = document.getElementById(map[keys[k]]);
      if (panel) panel.hidden = keys[k] !== state.activeTab;
    }
  }

  function renderAll() {
    renderHeaderAndControls();
    renderTabs();
    renderPlan();
    renderGroceries();
    renderSeason();
    renderRecipes();
  }

  /* ---------- Sheets ---------- */

  function openRecipeSheet(mealId) {
    var meal = Data.MEALS_BY_ID[mealId];
    if (!meal) return;
    var sheet = document.getElementById('recipeSheet');
    var titleEl = document.getElementById('sheetTitle');
    var metaEl = document.getElementById('sheetMeta');
    var bodyEl = document.getElementById('sheetBody');
    if (!sheet || !bodyEl) return;

    titleEl.textContent = meal.name;
    var proteinLabel = Data.PROTEIN_LABELS[meal.proteinTag] || meal.proteinTag;
    metaEl.textContent = meal.prepMin + ' min · ' + proteinLabel + ' · Scaled for ' +
      state.servings + (state.servings === 1 ? ' serving' : ' servings');

    var ingHtml = '<ul class="ing-list">';
    for (var i = 0; i < meal.ingredients.length; i++) {
      var ing = meal.ingredients[i];
      var amt = Planner.formatAmount(ing.qty * state.servings, ing.unit);
      var pDef = ing.seasonalKey ? Data.PRODUCE_BY_KEY[ing.seasonalKey] : null;
      var peakBadge = (pDef && pDef.peakMonths.indexOf(state.month) !== -1)
        ? ' <span class="pill pill-peak">Peak</span>'
        : '';
      ingHtml += '<li><span>' + esc(ing.name) + peakBadge + '</span><strong>' + esc(amt) + '</strong></li>';
    }
    ingHtml += '</ul>';

    var stepsHtml = '<ol class="steps-list">';
    for (var s = 0; s < meal.steps.length; s++) {
      stepsHtml += '<li>' + esc(meal.steps[s]) + '</li>';
    }
    stepsHtml += '</ol>';

    bodyEl.innerHTML =
      '<div><h4 class="sheet-section-title">Ingredients</h4>' + ingHtml + '</div>' +
      '<div><h4 class="sheet-section-title">Method</h4>' + stepsHtml + '</div>';

    sheet.hidden = false;
  }

  function closeRecipeSheet() {
    var sheet = document.getElementById('recipeSheet');
    if (sheet) sheet.hidden = true;
  }

  function renderPickList() {
    var bodyEl = document.getElementById('pickBody');
    var searchEl = document.getElementById('pickSearch');
    if (!bodyEl || state.pickDayIndex == null) return;

    var q = Planner.normText(searchEl ? searchEl.value : '');
    var suggestions = Planner.getSwapSuggestions(state.plan, state.pickDayIndex, {
      limit: Data.MEALS.length,
      ignoreFilter: true
    });

    if (q) {
      suggestions = suggestions.filter(function (s) {
        var hay = s.meal.name + ' ' + s.meal.proteinTag + ' ' +
          s.meal.ingredients.map(function (i) { return i.name; }).join(' ');
        return Planner.normText(hay).indexOf(q) !== -1;
      });
    }

    var html = '';
    for (var i = 0; i < suggestions.length; i++) {
      var item = suggestions[i];
      var m = item.meal;
      var notes = [];
      if (item.inSeason) notes.push('In season');
      if (item.sharedProduce.length) notes.push('Shares: ' + item.sharedProduce.join(', '));
      if (item.proteinClash) notes.push('Repeats adjacent protein');

      html +=
        '<button type="button" class="pick-item" data-action="choose-pick" data-meal-id="' + esc(m.id) + '">' +
          '<div class="pick-item-head">' +
            '<span>' + esc(m.name) + '</span>' +
            '<span class="small muted">' + m.prepMin + ' min</span>' +
          '</div>' +
          '<div class="small muted">' + esc(notes.join(' · ') || 'Off-season option') + '</div>' +
        '</button>';
    }
    bodyEl.innerHTML = html || '<p class="muted">No other meals match.</p>';
  }

  function openPickSheet(dayIndex) {
    state.pickDayIndex = dayIndex;
    var sheet = document.getElementById('pickSheet');
    var titleEl = document.getElementById('pickTitle');
    var subEl = document.getElementById('pickSub');
    var searchEl = document.getElementById('pickSearch');
    if (!sheet) return;

    titleEl.textContent = 'Pick meal for ' + Data.DAY_LABELS[dayIndex];
    subEl.textContent = 'Ranked by ' + Data.MONTHS[state.month - 1].name + ' seasonality & shared produce';
    if (searchEl) searchEl.value = '';
    renderPickList();
    sheet.hidden = false;
  }

  function closePickSheet() {
    var sheet = document.getElementById('pickSheet');
    if (sheet) sheet.hidden = true;
    state.pickDayIndex = null;
  }

  function setSlotMeal(dayIndex, mealId, keepLock) {
    var meal = Data.MEALS_BY_ID[mealId];
    if (!meal || !state.plan || dayIndex < 0 || dayIndex >= state.plan.slots.length) return;
    var rawSlots = state.plan.slots.map(function (s, idx) {
      if (idx === dayIndex) {
        return { mealId: meal.id, locked: keepLock ? !!s.locked : false };
      }
      return { mealId: s.mealId, locked: !!s.locked };
    });
    state.plan = Planner.rebuildPlanFromSlots({
      month: state.month,
      days: state.days,
      servings: state.servings,
      filter: state.filter
    }, rawSlots);
    persistState();
    renderAll();
  }

  function quickSwapDay(dayIndex) {
    var suggestions = Planner.getSwapSuggestions(state.plan, dayIndex, { limit: 3 });
    if (!suggestions.length) {
      showToast('No alternate meals available to swap.');
      return;
    }
    var pick = suggestions[0].meal;
    setSlotMeal(dayIndex, pick.id, false);
    showToast(Data.DAY_LABELS[dayIndex] + ' swapped to ' + pick.name);
  }

  function copyGroceryList() {
    var grocery = getCurrentGrocery();
    var text = Planner.formatGroceryListText(grocery, {
      month: state.month,
      days: state.days,
      servings: state.servings
    });
    state.lastCopiedText = text;

    var fallbackCopy = function () {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast('Grocery list copied to clipboard');
      } catch (_) {
        showToast('Ready to copy (clipboard unavailable)');
      }
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(function () {
        showToast('Grocery list copied to clipboard');
      }, fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  /* ---------- Event Wiring ---------- */

  function bindEvents() {
    var monthSel = document.getElementById('monthSelect');
    if (monthSel) {
      monthSel.addEventListener('change', function () {
        state.month = Planner.clampInt(monthSel.value, 1, 12, state.month);
        regeneratePlan(true);
        showToast('Updated for ' + Data.MONTHS[state.month - 1].name);
      });
    }

    var themeBtn = document.getElementById('themeBtn');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        var order = ['auto', 'light', 'dark'];
        var next = order[(order.indexOf(state.theme) + 1) % order.length];
        applyTheme(next);
        showToast('Theme: ' + next);
      });
    }

    // Tabs
    var tabBtns = document.querySelectorAll('.tab-btn');
    for (var t = 0; t < tabBtns.length; t++) {
      tabBtns[t].addEventListener('click', function (ev) {
        state.activeTab = ev.currentTarget.getAttribute('data-tab');
        renderTabs();
      });
    }

    // Days segmented control
    document.getElementById('daysSeg').addEventListener('click', function (ev) {
      var btn = ev.target.closest('button[data-days]');
      if (!btn) return;
      state.days = Planner.clampInt(btn.getAttribute('data-days'), 3, 7, 5);
      resizeOrUpdatePlan();
    });

    // Servings segmented control
    document.getElementById('servingsSeg').addEventListener('click', function (ev) {
      var btn = ev.target.closest('button[data-servings]');
      if (!btn) return;
      state.servings = Planner.clampInt(btn.getAttribute('data-servings'), 1, 4, 2);
      if (state.plan) state.plan.servings = state.servings;
      persistState();
      renderAll();
    });

    // Filter segmented control
    document.getElementById('filterSeg').addEventListener('click', function (ev) {
      var btn = ev.target.closest('button[data-filter]');
      if (!btn) return;
      state.filter = btn.getAttribute('data-filter');
      regeneratePlan(true);
    });

    // Generate Week button
    document.getElementById('generateBtn').addEventListener('click', function () {
      regeneratePlan(true);
      showToast('Generated low-waste ' + Data.MONTHS[state.month - 1].name + ' plan');
    });

    // Plan card actions (delegated)
    document.getElementById('planList').addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-action]');
      if (!btn) return;
      var action = btn.getAttribute('data-action');
      var dayIdx = parseInt(btn.getAttribute('data-day'), 10);

      if (action === 'lock' && !isNaN(dayIdx)) {
        state.plan.slots[dayIdx].locked = !state.plan.slots[dayIdx].locked;
        persistState();
        renderPlan();
      } else if (action === 'swap' && !isNaN(dayIdx)) {
        quickSwapDay(dayIdx);
      } else if (action === 'pick' && !isNaN(dayIdx)) {
        openPickSheet(dayIdx);
      } else if (action === 'view-recipe') {
        openRecipeSheet(btn.getAttribute('data-meal-id'));
      }
    });

    // Groceries interactions
    document.getElementById('copyListBtn').addEventListener('click', copyGroceryList);

    document.getElementById('clearCheckedBtn').addEventListener('click', function () {
      state.checkedMap = {};
      state.extras = state.extras.filter(function (ex) { return !ex.checked; });
      persistState();
      renderGroceries();
      showToast('Cleared checked items');
    });

    document.getElementById('extraForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var input = document.getElementById('extraInput');
      var val = (input.value || '').trim();
      if (!val) return;
      state.extras.push({
        id: String(Date.now()) + '-' + Math.floor(Math.random() * 10000),
        name: val,
        checked: false
      });
      input.value = '';
      persistState();
      renderGroceries();
      showToast('Added "' + val + '"');
    });

    document.getElementById('groceryGroups').addEventListener('change', function (ev) {
      var cb = ev.target;
      if (!cb || cb.getAttribute('data-action') !== 'toggle-item') return;
      var extraId = cb.getAttribute('data-extra-id');
      if (extraId) {
        for (var i = 0; i < state.extras.length; i++) {
          if (state.extras[i].id === extraId) state.extras[i].checked = cb.checked;
        }
      } else {
        var key = cb.getAttribute('data-item-key');
        if (cb.checked) state.checkedMap[key] = true;
        else delete state.checkedMap[key];
      }
      persistState();
      renderGroceries();
    });

    document.getElementById('groceryGroups').addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-action="remove-extra"]');
      if (!btn) return;
      var id = btn.getAttribute('data-extra-id');
      state.extras = state.extras.filter(function (ex) { return ex.id !== id; });
      persistState();
      renderGroceries();
    });

    // Season tab -> jump to Recipes filtered by produce
    document.getElementById('seasonContent').addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-action="filter-by-produce"]');
      if (!btn) return;
      state.recipeProduceKey = btn.getAttribute('data-produce-key');
      state.recipeSearch = '';
      var searchInput = document.getElementById('recipeSearch');
      if (searchInput) searchInput.value = '';
      state.activeTab = 'recipes';
      renderTabs();
      renderRecipes();
    });

    // Recipes tab
    document.getElementById('recipeSearch').addEventListener('input', function (ev) {
      state.recipeSearch = ev.target.value;
      renderRecipes();
    });

    document.getElementById('recipeSeasonOnly').addEventListener('change', function (ev) {
      state.recipeSeasonOnly = ev.target.checked;
      renderRecipes();
    });

    document.getElementById('recipeProduceChip').addEventListener('click', function (ev) {
      if (ev.target && ev.target.id === 'clearProduceFilterBtn') {
        state.recipeProduceKey = null;
        renderRecipes();
      }
    });

    document.getElementById('recipeList').addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-action]');
      if (!btn) return;
      var action = btn.getAttribute('data-action');
      var mealId = btn.getAttribute('data-meal-id');
      if (action === 'view-recipe') {
        openRecipeSheet(mealId);
      } else if (action === 'assign-recipe') {
        var sel = document.querySelector('select[data-assign-day-for="' + mealId + '"]');
        var dayIdx = sel ? parseInt(sel.value, 10) : 0;
        setSlotMeal(dayIdx, mealId, false);
        showToast('Added to ' + Data.DAY_LABELS[dayIdx]);
      }
    });

    // Recipe sheet close
    document.getElementById('sheetClose').addEventListener('click', closeRecipeSheet);
    document.querySelector('#recipeSheet [data-close-sheet]').addEventListener('click', closeRecipeSheet);

    // Pick sheet
    document.getElementById('pickClose').addEventListener('click', closePickSheet);
    document.querySelector('#pickSheet [data-close-pick]').addEventListener('click', closePickSheet);
    document.getElementById('pickSearch').addEventListener('input', renderPickList);
    document.getElementById('pickBody').addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-action="choose-pick"]');
      if (!btn || state.pickDayIndex == null) return;
      var mealId = btn.getAttribute('data-meal-id');
      var dayIdx = state.pickDayIndex;
      setSlotMeal(dayIdx, mealId, false);
      closePickSheet();
      showToast(Data.DAY_LABELS[dayIdx] + ' updated');
    });

    // Escape key closes open sheets
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        closeRecipeSheet();
        closePickSheet();
      }
    });
  }

  function init() {
    hydrateState();
    bindEvents();
    renderAll();
  }

  root.SeasonalMealsApp = {
    state: state,
    regeneratePlan: regeneratePlan,
    getCurrentGrocery: getCurrentGrocery,
    copyGroceryList: copyGroceryList
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}(typeof self !== 'undefined' ? self : this));
