/*
 * Belgian Seasonal Produce Calendar & Healthy Athlete Meal Library.
 * Pure data module (UMD): works via <script src> under file:// and require() in Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SeasonalData = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MONTHS = [
    { num: 1, short: 'Jan', name: 'January', season: 'Winter' },
    { num: 2, short: 'Feb', name: 'February', season: 'Winter' },
    { num: 3, short: 'Mar', name: 'March', season: 'Early Spring' },
    { num: 4, short: 'Apr', name: 'April', season: 'Spring' },
    { num: 5, short: 'May', name: 'May', season: 'Late Spring' },
    { num: 6, short: 'Jun', name: 'June', season: 'Early Summer' },
    { num: 7, short: 'Jul', name: 'July', season: 'Summer' },
    { num: 8, short: 'Aug', name: 'August', season: 'High Summer' },
    { num: 9, short: 'Sep', name: 'September', season: 'Early Autumn' },
    { num: 10, short: 'Oct', name: 'October', season: 'Autumn' },
    { num: 11, short: 'Nov', name: 'November', season: 'Late Autumn' },
    { num: 12, short: 'Dec', name: 'December', season: 'Winter' }
  ];

  var DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  var AISLES = [
    { id: 'produce', label: 'Produce' },
    { id: 'protein', label: 'Protein (Meat / Fish / Plant)' },
    { id: 'dairy', label: 'Dairy & Eggs' },
    { id: 'grains', label: 'Grains & Pantry' },
    { id: 'basics', label: 'Herbs & Basics' }
  ];

  var AISLE_IDS = AISLES.map(function (a) { return a.id; });

  var PROTEIN_LABELS = {
    chicken: 'Poultry',
    fish: 'Fish',
    eggs: 'Eggs',
    legumes: 'Plant / Legumes',
    dairy: 'Dairy',
    'lean-meat': 'Lean Meat'
  };

  /*
   * Authentic Belgian seasonal produce (Flanders / Wallonia open-field & local storage).
   * peakMonths = abundant local supply -> typically best flavour & budget price in Colruyt/Delhaize/Aldi/Lidl.
   */
  var PRODUCE = [
    // Vegetables
    {
      key: 'chicory',
      name: 'Chicory (witloof)',
      category: 'veg',
      months: [1, 2, 3, 4, 10, 11, 12],
      peakMonths: [1, 2, 3, 11, 12],
      tip: 'Keep away from light so the tips stay pale and mild.'
    },
    {
      key: 'leek',
      name: 'Leek (prei)',
      category: 'veg',
      months: [1, 2, 3, 4, 9, 10, 11, 12],
      peakMonths: [1, 2, 3, 10, 11, 12],
      tip: 'Slice lengthwise and rinse well; use the tender green tops in stews and omelettes.'
    },
    {
      key: 'brussels-sprouts',
      name: 'Brussels sprouts (spruitjes)',
      category: 'veg',
      months: [1, 2, 10, 11, 12],
      peakMonths: [1, 11, 12],
      tip: 'Halve and roast hot at 210 °C for sweet, nutty edges.'
    },
    {
      key: 'celeriac',
      name: 'Celeriac (knolselder)',
      category: 'veg',
      months: [1, 2, 3, 10, 11, 12],
      peakMonths: [1, 2, 10, 11, 12],
      tip: 'Keeps 2–3 weeks in the fridge; great cubed in stews or mashed with potato.'
    },
    {
      key: 'kale',
      name: 'Kale (boerenkool)',
      category: 'veg',
      months: [1, 2, 11, 12],
      peakMonths: [1, 11, 12],
      tip: 'Strip tough stems and sauté with garlic for 4 minutes.'
    },
    {
      key: 'white-cabbage',
      name: 'White cabbage (witte kool)',
      category: 'veg',
      months: [1, 2, 3, 10, 11, 12],
      peakMonths: [1, 2, 10, 11, 12],
      tip: 'One head lasts 2 weeks wrapped in the crisper — budget winter workhorse.'
    },
    {
      key: 'red-cabbage',
      name: 'Red cabbage (rode kool)',
      category: 'veg',
      months: [1, 2, 10, 11, 12],
      peakMonths: [1, 10, 11, 12],
      tip: 'A splash of apple cider vinegar keeps the bright purple colour.'
    },
    {
      key: 'savoy-cabbage',
      name: 'Savoy cabbage (savooikool)',
      category: 'veg',
      months: [1, 2, 10, 11, 12],
      peakMonths: [10, 11, 12],
      tip: 'Softer leaves cook faster than white cabbage; great in stir-fries.'
    },
    {
      key: 'parsnip',
      name: 'Parsnip (pastinaak)',
      category: 'veg',
      months: [1, 2, 3, 10, 11, 12],
      peakMonths: [1, 2, 11, 12],
      tip: 'Sweeter after frost; roast alongside carrots or beetroot.'
    },
    {
      key: 'carrot',
      name: 'Carrot (wortel)',
      category: 'veg',
      months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      peakMonths: [7, 8, 9, 10],
      tip: 'Buy loose or 1 kg bags — cheap year-round in Belgium.'
    },
    {
      key: 'beetroot',
      name: 'Beetroot (rode biet)',
      category: 'veg',
      months: [1, 2, 3, 8, 9, 10, 11, 12],
      peakMonths: [9, 10, 11],
      tip: 'Vacuum-packed cooked Belgian beets save 40 minutes on weeknights and boost nitrates.'
    },
    {
      key: 'pumpkin',
      name: 'Pumpkin (pompoen)',
      category: 'veg',
      months: [9, 10, 11, 12],
      peakMonths: [9, 10, 11],
      tip: 'Hokkaido/butternut skin softens when cooked — no need to peel.'
    },
    {
      key: 'lambs-lettuce',
      name: "Lamb's lettuce (veldsla)",
      category: 'veg',
      months: [1, 2, 3, 4, 11, 12],
      peakMonths: [2, 3],
      tip: 'Hardy winter salad green; rinse gently and spin dry.'
    },
    {
      key: 'spinach',
      name: 'Spinach (spinazie)',
      category: 'veg',
      months: [3, 4, 5, 6, 9, 10],
      peakMonths: [4, 5, 10],
      tip: 'Wilts fast — stir into hot pasta, wraps or curries right at the end.'
    },
    {
      key: 'asparagus',
      name: 'Asparagus (asperges)',
      category: 'veg',
      months: [4, 5, 6],
      peakMonths: [5, 6],
      tip: 'Belgian white gold season runs mid-April to 24 June; peel white spears thoroughly.'
    },
    {
      key: 'rhubarb',
      name: 'Rhubarb (rabarber)',
      category: 'veg',
      months: [4, 5, 6],
      peakMonths: [4, 5],
      tip: 'Simmer chopped stalks 8 min with a touch of honey for athlete recovery oats.'
    },
    {
      key: 'radish',
      name: 'Radish (radijs)',
      category: 'veg',
      months: [3, 4, 5, 6],
      peakMonths: [4, 5],
      tip: 'Remove leafy tops before storing so roots stay crunchy for a week.'
    },
    {
      key: 'cauliflower',
      name: 'Cauliflower (bloemkool)',
      category: 'veg',
      months: [4, 5, 6, 7, 8, 9, 10],
      peakMonths: [5, 6, 9],
      tip: 'Slice the tender core too — zero waste and great in curries.'
    },
    {
      key: 'broccoli',
      name: 'Broccoli (broccoli)',
      category: 'veg',
      months: [5, 6, 7, 8, 9, 10],
      peakMonths: [6, 7, 9],
      tip: 'Peel and dice the stalk; it tastes sweeter than the florets.'
    },
    {
      key: 'peas',
      name: 'Peas (erwten)',
      category: 'veg',
      months: [6, 7],
      peakMonths: [6, 7],
      tip: 'Fresh pods in June–July; Belgian frozen peas are a great budget backup.'
    },
    {
      key: 'green-beans',
      name: 'Green beans (prinsessenbonen)',
      category: 'veg',
      months: [7, 8, 9],
      peakMonths: [7, 8, 9],
      tip: 'Blanch 5 min or stir-fry hot so they keep their snap.'
    },
    {
      key: 'courgette',
      name: 'Courgette (courgette)',
      category: 'veg',
      months: [6, 7, 8, 9],
      peakMonths: [7, 8],
      tip: 'Firm medium courgettes sear best without turning watery.'
    },
    {
      key: 'tomato',
      name: 'Tomato (tomaat)',
      category: 'veg',
      months: [5, 6, 7, 8, 9],
      peakMonths: [7, 8, 9],
      tip: 'Store on the counter, never in the fridge, to keep flavour.'
    },
    {
      key: 'bell-pepper',
      name: 'Bell pepper (paprika)',
      category: 'veg',
      months: [6, 7, 8, 9],
      peakMonths: [7, 8],
      tip: 'High in vitamin C; tri-colour packs are cheapest in July–August.'
    },
    {
      key: 'cucumber',
      name: 'Cucumber (komkommer)',
      category: 'veg',
      months: [5, 6, 7, 8],
      peakMonths: [6, 7, 8],
      tip: 'Great post-ride hydration in quick cold grain or tuna salads.'
    },
    {
      key: 'eggplant',
      name: 'Eggplant (aubergine)',
      category: 'veg',
      months: [7, 8, 9],
      peakMonths: [8],
      tip: 'Cube and roast with a light brush of olive oil instead of deep-frying.'
    },
    {
      key: 'sweet-corn',
      name: 'Sweet corn (maïs)',
      category: 'veg',
      months: [8, 9],
      peakMonths: [8, 9],
      tip: 'Slice kernels off fresh cobs in late summer or keep a tin in the pantry.'
    },
    {
      key: 'fennel',
      name: 'Fennel (venkel)',
      category: 'veg',
      months: [7, 8, 9, 10],
      peakMonths: [8, 9],
      tip: 'Roasting turns aniseed sharpness mild and sweet; keep the feathery fronds as garnish.'
    },
    {
      key: 'mushrooms',
      name: 'Mushrooms (champignons)',
      category: 'veg',
      months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      peakMonths: [10, 11],
      tip: 'Grown locally in Belgium all year; brush clean and brown in a hot pan.'
    },
    {
      key: 'potato',
      name: 'Potato (aardappel)',
      category: 'veg',
      months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      peakMonths: [7, 8, 9, 10],
      tip: 'Scrub and cook with the skin on for extra fibre and potassium.'
    },
    {
      key: 'onion',
      name: 'Onion (ui)',
      category: 'veg',
      months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      peakMonths: [8, 9, 10],
      tip: 'Belgian yellow onions keep for weeks in a cool dark cupboard.'
    },

    // Fruits
    {
      key: 'apple',
      name: 'Apple (appel)',
      category: 'fruit',
      months: [1, 2, 3, 4, 8, 9, 10, 11, 12],
      peakMonths: [1, 2, 9, 10, 11, 12],
      tip: 'Belgian Jonagold & Elstar are crisp, cheap and great both raw and cooked.'
    },
    {
      key: 'pear',
      name: 'Pear (peer)',
      category: 'fruit',
      months: [1, 2, 3, 4, 8, 9, 10, 11, 12],
      peakMonths: [1, 2, 9, 10, 11, 12],
      tip: 'Belgian Conference pears are sweet, affordable and ideal for post-training bowls.'
    },
    {
      key: 'strawberries',
      name: 'Strawberries (aardbeien)',
      category: 'fruit',
      months: [5, 6, 7],
      peakMonths: [5, 6, 7],
      tip: 'Hoogstraten strawberries peak in May–July; wash just before eating.'
    },
    {
      key: 'cherries',
      name: 'Cherries (kersen)',
      category: 'fruit',
      months: [6, 7],
      peakMonths: [7],
      tip: 'Short Haspengouw season — grab a punnet for snacking or post-ride recovery.'
    },
    {
      key: 'raspberries',
      name: 'Raspberries (frambozen)',
      category: 'fruit',
      months: [6, 7, 8],
      peakMonths: [7],
      tip: 'High fibre; top skyr or porridge right before serving.'
    },
    {
      key: 'blueberries',
      name: 'Blueberries (blauwe bessen)',
      category: 'fruit',
      months: [7, 8],
      peakMonths: [7],
      tip: 'Belgian Kempen harvest peaks in July.'
    },
    {
      key: 'plums',
      name: 'Plums (pruimen)',
      category: 'fruit',
      months: [8, 9],
      peakMonths: [8, 9],
      tip: 'Great fresh snack or sliced over warm oats.'
    },
    {
      key: 'blackberries',
      name: 'Blackberries (bramen)',
      category: 'fruit',
      months: [8, 9],
      peakMonths: [8],
      tip: 'Rich in antioxidants; pair with skyr and walnuts.'
    }
  ];

  var PRODUCE_BY_KEY = {};
  for (var i = 0; i < PRODUCE.length; i++) {
    PRODUCE_BY_KEY[PRODUCE[i].key] = PRODUCE[i];
  }

  /*
   * 32 Healthy Athlete-Friendly Belgian Supermarket Meals.
   * All ingredient quantities are for 1 serving so scaling 1..4 works accurately.
   */
  var MEALS = [
    // --- WINTER / AUTUMN-WINTER ---
    {
      id: 'witloof-ham-gratin-light',
      name: 'Light Chicory & Lean Ham Gratin',
      type: 'dinner',
      prepMin: 30,
      proteinTag: 'lean-meat',
      tags: ['high-protein', 'budget'],
      seasons: [1, 2, 3, 4, 10, 11, 12],
      ingredients: [
        { name: 'Chicory (witloof)', qty: 2, unit: 'pcs', aisle: 'produce', seasonalKey: 'chicory' },
        { name: 'Potato (aardappel)', qty: 200, unit: 'g', aisle: 'produce', seasonalKey: 'potato' },
        { name: 'Lean cooked ham', qty: 100, unit: 'g', aisle: 'protein' },
        { name: 'Semi-skimmed milk', qty: 120, unit: 'ml', aisle: 'dairy' },
        { name: 'Grated Gouda cheese', qty: 25, unit: 'g', aisle: 'dairy' },
        { name: 'Wholewheat flour', qty: 1, unit: 'tbsp', aisle: 'grains' },
        { name: 'Mustard', qty: 0.5, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Braise halved chicory in a splash of water for 10 min until tender, then drain well.',
        'Boil diced potatoes in salted water for 12 min.',
        'Whisk milk, flour and mustard in a small pan until thick; stir in half the cheese.',
        'Wrap chicory in ham, place in an oven dish, spoon over sauce and remaining cheese, and grill 8 min until golden.'
      ]
    },
    {
      id: 'leek-potato-cod',
      name: 'Pan-Seared Cod with Creamy Leek & Potatoes',
      type: 'dinner',
      prepMin: 25,
      proteinTag: 'fish',
      tags: ['quick', 'high-protein'],
      seasons: [1, 2, 3, 4, 9, 10, 11, 12],
      ingredients: [
        { name: 'Leek (prei)', qty: 1, unit: 'pcs', aisle: 'produce', seasonalKey: 'leek' },
        { name: 'Potato (aardappel)', qty: 220, unit: 'g', aisle: 'produce', seasonalKey: 'potato' },
        { name: 'Cod fillet', qty: 150, unit: 'g', aisle: 'protein' },
        { name: 'Skyr / Greek yoghurt', qty: 50, unit: 'g', aisle: 'dairy' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' },
        { name: 'Mustard', qty: 0.5, unit: 'tbsp', aisle: 'basics' },
        { name: 'Lemon', qty: 0.25, unit: 'pcs', aisle: 'produce' }
      ],
      steps: [
        'Boil scrubbed potato chunks for 15 min until fork-tender.',
        'Sauté sliced leek in half the olive oil with a splash of water for 8 min until soft, then stir in skyr and mustard off the heat.',
        'Pan-sear seasoned cod in remaining oil for 3–4 min per side until flaky.',
        'Serve cod over creamy leeks and potatoes with a squeeze of lemon.'
      ]
    },
    {
      id: 'leek-mushroom-omelette-toast',
      name: 'Leek, Mushroom & Cheese Skillet Omelette',
      type: 'lunch',
      prepMin: 15,
      proteinTag: 'eggs',
      tags: ['quick', 'budget', 'vegetarian', 'high-protein'],
      seasons: [1, 2, 3, 4, 9, 10, 11, 12],
      ingredients: [
        { name: 'Leek (prei)', qty: 0.5, unit: 'pcs', aisle: 'produce', seasonalKey: 'leek' },
        { name: 'Mushrooms (champignons)', qty: 100, unit: 'g', aisle: 'produce', seasonalKey: 'mushrooms' },
        { name: 'Eggs', qty: 3, unit: 'pcs', aisle: 'dairy' },
        { name: 'Grated Gouda cheese', qty: 20, unit: 'g', aisle: 'dairy' },
        { name: 'Wholegrain bread', qty: 2, unit: 'slices', aisle: 'grains' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Sauté finely sliced leek and mushrooms in olive oil for 6 min until browned.',
        'Beat eggs with salt and black pepper, then pour over the veg.',
        'Sprinkle cheese on top, cover and cook 3–4 min until just set.',
        'Serve folded alongside toasted wholegrain bread.'
      ]
    },
    {
      id: 'spruitjes-chicken-traybake',
      name: 'Roasted Brussels Sprouts, Carrot & Chicken Traybake',
      type: 'dinner',
      prepMin: 35,
      proteinTag: 'chicken',
      tags: ['batch-friendly', 'high-protein', 'budget'],
      seasons: [1, 2, 10, 11, 12],
      ingredients: [
        { name: 'Brussels sprouts (spruitjes)', qty: 180, unit: 'g', aisle: 'produce', seasonalKey: 'brussels-sprouts' },
        { name: 'Carrot (wortel)', qty: 100, unit: 'g', aisle: 'produce', seasonalKey: 'carrot' },
        { name: 'Potato (aardappel)', qty: 200, unit: 'g', aisle: 'produce', seasonalKey: 'potato' },
        { name: 'Chicken breast', qty: 150, unit: 'g', aisle: 'protein' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' },
        { name: 'Dried thyme', qty: 0.5, unit: 'tsp', aisle: 'basics' },
        { name: 'Garlic cloves', qty: 1, unit: 'pcs', aisle: 'produce' }
      ],
      steps: [
        'Heat oven to 210 °C. Toss halved sprouts, sliced carrot and diced potato with oil, garlic and thyme.',
        'Roast veg for 15 min so they start caramelising.',
        'Add seasoned chicken breast chunks to the tray and roast another 15 min until cooked through.',
        'Finish with cracked pepper and serve straight from the tray.'
      ]
    },
    {
      id: 'celeriac-leek-lentil-stew',
      name: 'Celeriac, Leek & Brown Lentil Power Stew',
      type: 'dinner',
      prepMin: 30,
      proteinTag: 'legumes',
      tags: ['batch-friendly', 'budget', 'vegetarian'],
      seasons: [1, 2, 3, 10, 11, 12],
      ingredients: [
        { name: 'Celeriac (knolselder)', qty: 180, unit: 'g', aisle: 'produce', seasonalKey: 'celeriac' },
        { name: 'Leek (prei)', qty: 0.5, unit: 'pcs', aisle: 'produce', seasonalKey: 'leek' },
        { name: 'Carrot (wortel)', qty: 100, unit: 'g', aisle: 'produce', seasonalKey: 'carrot' },
        { name: 'Canned lentils', qty: 180, unit: 'g', aisle: 'protein' },
        { name: 'Wholegrain bread', qty: 2, unit: 'slices', aisle: 'grains' },
        { name: 'Vegetable stock cube', qty: 0.5, unit: 'pcs', aisle: 'basics' },
        { name: 'Dried thyme', qty: 0.5, unit: 'tsp', aisle: 'basics' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Sauté sliced leek, diced celeriac and carrot in olive oil for 5 min.',
        'Add thyme, stock cube and 250 ml water per serving; simmer 15 min until celeriac is tender.',
        'Stir in drained lentils and warm through for 5 min, lightly mashing a few cubes to thicken.',
        'Serve steaming hot with wholegrain bread.'
      ]
    },
    {
      id: 'witloof-apple-mackerel-bowl',
      name: 'Crisp Chicory, Apple & Smoked Mackerel Grain Bowl',
      type: 'lunch',
      prepMin: 15,
      proteinTag: 'fish',
      tags: ['quick', 'high-protein', 'budget'],
      seasons: [1, 2, 3, 4, 10, 11, 12],
      ingredients: [
        { name: 'Chicory (witloof)', qty: 1.5, unit: 'pcs', aisle: 'produce', seasonalKey: 'chicory' },
        { name: 'Apple (appel)', qty: 0.5, unit: 'pcs', aisle: 'produce', seasonalKey: 'apple' },
        { name: 'Smoked mackerel fillet', qty: 120, unit: 'g', aisle: 'protein' },
        { name: 'Brown rice', qty: 75, unit: 'g', aisle: 'grains' },
        { name: 'Skyr / Greek yoghurt', qty: 40, unit: 'g', aisle: 'dairy' },
        { name: 'Mustard', qty: 0.5, unit: 'tbsp', aisle: 'basics' },
        { name: 'Lemon', qty: 0.25, unit: 'pcs', aisle: 'produce' }
      ],
      steps: [
        'Cook brown rice (or use pre-cooked batch rice) and let cool slightly.',
        'Slice chicory thinly and dice apple into bite-sized pieces.',
        'Whisk skyr, mustard and lemon juice into a quick dressing.',
        'Toss rice, chicory and apple with dressing and top with flaked smoked mackerel.'
      ]
    },
    {
      id: 'cabbage-pork-noodles',
      name: 'White Cabbage, Carrot & Lean Pork Noodle Stir-Fry',
      type: 'dinner',
      prepMin: 20,
      proteinTag: 'lean-meat',
      tags: ['quick', 'high-protein', 'budget'],
      seasons: [1, 2, 3, 10, 11, 12],
      ingredients: [
        { name: 'White cabbage (witte kool)', qty: 160, unit: 'g', aisle: 'produce', seasonalKey: 'white-cabbage' },
        { name: 'Carrot (wortel)', qty: 100, unit: 'g', aisle: 'produce', seasonalKey: 'carrot' },
        { name: 'Onion (ui)', qty: 0.5, unit: 'pcs', aisle: 'produce', seasonalKey: 'onion' },
        { name: 'Lean pork strips', qty: 140, unit: 'g', aisle: 'protein' },
        { name: 'Wholewheat noodles', qty: 80, unit: 'g', aisle: 'grains' },
        { name: 'Soy sauce', qty: 1.5, unit: 'tbsp', aisle: 'basics' },
        { name: 'Garlic cloves', qty: 1, unit: 'pcs', aisle: 'produce' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Cook wholewheat noodles according to pack instructions and drain.',
        'Stir-fry lean pork strips in hot oil for 3 min until browned, then set aside.',
        'Fry shredded white cabbage, carrot strips, onion and garlic for 5 min until crisp-tender.',
        'Return pork with noodles and soy sauce, tossing 2 min over high heat.'
      ]
    },
    {
      id: 'kale-cabbage-chickpea-eggs',
      name: 'Garlic Kale, Cabbage & Chickpea Skillet with Eggs',
      type: 'dinner',
      prepMin: 20,
      proteinTag: 'eggs',
      tags: ['quick', 'budget', 'vegetarian', 'high-protein'],
      seasons: [1, 2, 11, 12],
      ingredients: [
        { name: 'Kale (boerenkool)', qty: 120, unit: 'g', aisle: 'produce', seasonalKey: 'kale' },
        { name: 'White cabbage (witte kool)', qty: 100, unit: 'g', aisle: 'produce', seasonalKey: 'white-cabbage' },
        { name: 'Canned chickpeas', qty: 120, unit: 'g', aisle: 'protein' },
        { name: 'Eggs', qty: 2, unit: 'pcs', aisle: 'dairy' },
        { name: 'Wholegrain bread', qty: 2, unit: 'slices', aisle: 'grains' },
        { name: 'Garlic cloves', qty: 1, unit: 'pcs', aisle: 'produce' },
        { name: 'Smoked paprika', qty: 0.5, unit: 'tsp', aisle: 'basics' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Sauté shredded cabbage, kale and garlic in olive oil with 2 tbsp water for 6 min.',
        'Stir in drained chickpeas and smoked paprika; cook 3 min.',
        'Make wells in the pan, crack in the eggs, cover and cook 4–5 min until whites set.',
        'Serve straight from the skillet with toasted wholegrain bread.'
      ]
    },
    {
      id: 'pumpkin-red-lentil-curry',
      name: 'Pumpkin & Red Lentil Coconut Curry',
      type: 'dinner',
      prepMin: 30,
      proteinTag: 'legumes',
      tags: ['batch-friendly', 'budget', 'vegetarian'],
      seasons: [9, 10, 11, 12],
      ingredients: [
        { name: 'Pumpkin (pompoen)', qty: 220, unit: 'g', aisle: 'produce', seasonalKey: 'pumpkin' },
        { name: 'Carrot (wortel)', qty: 80, unit: 'g', aisle: 'produce', seasonalKey: 'carrot' },
        { name: 'Onion (ui)', qty: 0.5, unit: 'pcs', aisle: 'produce', seasonalKey: 'onion' },
        { name: 'Red lentils', qty: 75, unit: 'g', aisle: 'protein' },
        { name: 'Brown rice', qty: 75, unit: 'g', aisle: 'grains' },
        { name: 'Light coconut milk', qty: 100, unit: 'ml', aisle: 'grains' },
        { name: 'Curry powder', qty: 1, unit: 'tsp', aisle: 'basics' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Start boiling brown rice. Sauté diced onion, pumpkin and carrot in oil with curry powder for 4 min.',
        'Add rinsed red lentils, coconut milk and 200 ml water per serving.',
        'Simmer uncovered 18 min, stirring occasionally, until pumpkin and lentils are creamy.',
        'Season with salt and serve over hot brown rice.'
      ]
    },
    {
      id: 'beetroot-parsnip-feta-bowl',
      name: 'Warm Beetroot, Parsnip & Feta Lentil Bowl',
      type: 'lunch',
      prepMin: 30,
      proteinTag: 'dairy',
      tags: ['batch-friendly', 'vegetarian', 'high-protein'],
      seasons: [1, 2, 3, 10, 11, 12],
      ingredients: [
        { name: 'Beetroot (rode biet)', qty: 120, unit: 'g', aisle: 'produce', seasonalKey: 'beetroot' },
        { name: 'Parsnip (pastinaak)', qty: 140, unit: 'g', aisle: 'produce', seasonalKey: 'parsnip' },
        { name: "Lamb's lettuce (veldsla)", qty: 40, unit: 'g', aisle: 'produce', seasonalKey: 'lambs-lettuce' },
        { name: 'Feta cheese', qty: 60, unit: 'g', aisle: 'dairy' },
        { name: 'Canned lentils', qty: 120, unit: 'g', aisle: 'protein' },
        { name: 'Wholegrain bread', qty: 1, unit: 'slices', aisle: 'grains' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' },
        { name: 'Apple cider vinegar', qty: 0.5, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Roast diced parsnip with half the olive oil at 200 °C for 20 min.',
        'Warm cubed cooked beetroot and drained lentils in the tray for the last 5 min.',
        'Toss lamb’s lettuce with remaining oil and apple cider vinegar.',
        'Pile roasted veg and lentils over the greens and crumble feta on top.'
      ]
    },
    {
      id: 'red-cabbage-apple-chicken',
      name: 'Spiced Red Cabbage, Apple & Chicken with Mash',
      type: 'dinner',
      prepMin: 30,
      proteinTag: 'chicken',
      tags: ['batch-friendly', 'high-protein', 'budget'],
      seasons: [1, 2, 10, 11, 12],
      ingredients: [
        { name: 'Red cabbage (rode kool)', qty: 180, unit: 'g', aisle: 'produce', seasonalKey: 'red-cabbage' },
        { name: 'Apple (appel)', qty: 0.5, unit: 'pcs', aisle: 'produce', seasonalKey: 'apple' },
        { name: 'Potato (aardappel)', qty: 220, unit: 'g', aisle: 'produce', seasonalKey: 'potato' },
        { name: 'Chicken breast', qty: 150, unit: 'g', aisle: 'protein' },
        { name: 'Semi-skimmed milk', qty: 40, unit: 'ml', aisle: 'dairy' },
        { name: 'Apple cider vinegar', qty: 0.5, unit: 'tbsp', aisle: 'basics' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Boil diced potatoes 15 min, then mash with warm milk, salt and pepper.',
        'Braise finely shredded red cabbage, diced apple, vinegar and a splash of water for 18 min.',
        'Pan-fry seasoned chicken breast in olive oil 5–6 min per side until golden and juicy.',
        'Slice chicken and serve with sweet-tangy red cabbage and mash.'
      ]
    },

    // --- SPRING ---
    {
      id: 'asparagus-flamande-light',
      name: 'Belgian Asparagus à la Flamande with Potatoes',
      type: 'dinner',
      prepMin: 25,
      proteinTag: 'eggs',
      tags: ['quick', 'vegetarian', 'high-protein'],
      seasons: [4, 5, 6],
      ingredients: [
        { name: 'Asparagus (asperges)', qty: 250, unit: 'g', aisle: 'produce', seasonalKey: 'asparagus' },
        { name: 'Potato (aardappel)', qty: 220, unit: 'g', aisle: 'produce', seasonalKey: 'potato' },
        { name: 'Eggs', qty: 3, unit: 'pcs', aisle: 'dairy' },
        { name: 'Skyr / Greek yoghurt', qty: 30, unit: 'g', aisle: 'dairy' },
        { name: 'Fresh parsley', qty: 10, unit: 'g', aisle: 'basics' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Peel white asparagus (or trim green spears) and simmer gently 10–12 min until tender.',
        'Boil baby potatoes for 15 min and hard-boil eggs for 8 min.',
        'Mash chopped eggs with olive oil, skyr, chopped parsley, salt and nutmeg.',
        'Spoon the light egg-parsley topping over hot asparagus and potatoes.'
      ]
    },
    {
      id: 'asparagus-spinach-salmon-pasta',
      name: 'Lemon Asparagus, Spinach & Salmon Pasta',
      type: 'dinner',
      prepMin: 20,
      proteinTag: 'fish',
      tags: ['quick', 'high-protein'],
      seasons: [4, 5, 6],
      ingredients: [
        { name: 'Asparagus (asperges)', qty: 150, unit: 'g', aisle: 'produce', seasonalKey: 'asparagus' },
        { name: 'Spinach (spinazie)', qty: 80, unit: 'g', aisle: 'produce', seasonalKey: 'spinach' },
        { name: 'Salmon fillet', qty: 140, unit: 'g', aisle: 'protein' },
        { name: 'Wholewheat pasta', qty: 85, unit: 'g', aisle: 'grains' },
        { name: 'Lemon', qty: 0.25, unit: 'pcs', aisle: 'produce' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Cook wholewheat pasta in salted water, adding chopped asparagus for the last 4 min.',
        'Pan-sear salmon fillet in olive oil 3 min per side, then flake into large chunks.',
        'Drain pasta and asparagus (reserving a splash of cooking water) and fold in spinach until wilted.',
        'Toss gently with salmon, lemon juice and cracked black pepper.'
      ]
    },
    {
      id: 'spinach-mushroom-cottage-wraps',
      name: 'Spinach, Mushroom & Cottage Cheese Protein Wraps',
      type: 'lunch',
      prepMin: 15,
      proteinTag: 'dairy',
      tags: ['quick', 'vegetarian', 'high-protein', 'budget'],
      seasons: [3, 4, 5, 6, 9, 10],
      ingredients: [
        { name: 'Spinach (spinazie)', qty: 80, unit: 'g', aisle: 'produce', seasonalKey: 'spinach' },
        { name: 'Mushrooms (champignons)', qty: 120, unit: 'g', aisle: 'produce', seasonalKey: 'mushrooms' },
        { name: 'Cottage cheese', qty: 150, unit: 'g', aisle: 'dairy' },
        { name: 'Wholewheat wraps', qty: 2, unit: 'pcs', aisle: 'grains' },
        { name: 'Garlic cloves', qty: 1, unit: 'pcs', aisle: 'produce' },
        { name: 'Olive oil', qty: 0.5, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Sauté sliced mushrooms and garlic in olive oil for 5 min until golden.',
        'Stir in spinach for 1 min until just wilted, then season well.',
        'Spread cottage cheese over warmed wholewheat wraps, pile in the veg and roll tightly.',
        'Optional: toast the rolled wrap 1 min per side in the dry pan.'
      ]
    },
    {
      id: 'cauliflower-spinach-chicken-curry',
      name: 'Quick Cauliflower, Spinach & Chicken Rice Bowl',
      type: 'dinner',
      prepMin: 25,
      proteinTag: 'chicken',
      tags: ['quick', 'batch-friendly', 'high-protein', 'budget'],
      seasons: [4, 5, 6, 7, 8, 9, 10],
      ingredients: [
        { name: 'Cauliflower (bloemkool)', qty: 180, unit: 'g', aisle: 'produce', seasonalKey: 'cauliflower' },
        { name: 'Spinach (spinazie)', qty: 75, unit: 'g', aisle: 'produce', seasonalKey: 'spinach' },
        { name: 'Onion (ui)', qty: 0.5, unit: 'pcs', aisle: 'produce', seasonalKey: 'onion' },
        { name: 'Chicken breast', qty: 150, unit: 'g', aisle: 'protein' },
        { name: 'Brown rice', qty: 75, unit: 'g', aisle: 'grains' },
        { name: 'Light coconut milk', qty: 100, unit: 'ml', aisle: 'grains' },
        { name: 'Curry powder', qty: 1, unit: 'tsp', aisle: 'basics' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Boil brown rice. Sauté diced onion and chicken chunks in olive oil with curry powder for 5 min.',
        'Add small cauliflower florets, coconut milk and 80 ml water; simmer covered 10 min.',
        'Fold in spinach until wilted and adjust salt.',
        'Spoon over hot brown rice.'
      ]
    },
    {
      id: 'broccoli-tofu-peanut-noodles',
      name: 'Crispy Tofu, Broccoli & Carrot Peanut Noodles',
      type: 'dinner',
      prepMin: 25,
      proteinTag: 'legumes',
      tags: ['quick', 'vegetarian', 'high-protein', 'budget'],
      seasons: [5, 6, 7, 8, 9, 10],
      ingredients: [
        { name: 'Broccoli (broccoli)', qty: 160, unit: 'g', aisle: 'produce', seasonalKey: 'broccoli' },
        { name: 'Carrot (wortel)', qty: 80, unit: 'g', aisle: 'produce', seasonalKey: 'carrot' },
        { name: 'Firm tofu', qty: 150, unit: 'g', aisle: 'protein' },
        { name: 'Wholewheat noodles', qty: 80, unit: 'g', aisle: 'grains' },
        { name: 'Peanut butter', qty: 1.5, unit: 'tbsp', aisle: 'grains' },
        { name: 'Soy sauce', qty: 1.5, unit: 'tbsp', aisle: 'basics' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Pan-fry cubed tofu in olive oil 6–7 min until crisp on the edges.',
        'Cook noodles, adding broccoli florets and carrot ribbons for the final 3 min.',
        'Whisk peanut butter, soy sauce and 2 tbsp hot noodle water into a smooth sauce.',
        'Toss noodles, veg, crispy tofu and peanut sauce together.'
      ]
    },
    {
      id: 'pea-spinach-feta-frittata',
      name: 'Green Pea, Spinach & Feta Skillet Frittata',
      type: 'lunch',
      prepMin: 20,
      proteinTag: 'eggs',
      tags: ['quick', 'vegetarian', 'high-protein', 'budget'],
      seasons: [4, 5, 6, 7],
      ingredients: [
        { name: 'Peas (erwten)', qty: 100, unit: 'g', aisle: 'produce', seasonalKey: 'peas' },
        { name: 'Spinach (spinazie)', qty: 75, unit: 'g', aisle: 'produce', seasonalKey: 'spinach' },
        { name: 'Eggs', qty: 3, unit: 'pcs', aisle: 'dairy' },
        { name: 'Feta cheese', qty: 40, unit: 'g', aisle: 'dairy' },
        { name: 'Wholegrain bread', qty: 2, unit: 'slices', aisle: 'grains' },
        { name: 'Olive oil', qty: 0.5, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Sauté peas and spinach in olive oil for 3 min until bright green.',
        'Pour in beaten eggs, scatter crumbled feta over the top and lower the heat.',
        'Cover and cook 6–7 min until set all the way through.',
        'Slice into wedges and serve with wholegrain bread.'
      ]
    },
    {
      id: 'radish-cucumber-tuna-salad',
      name: 'Crunchy Radish, Cucumber & Tuna Potato Salad',
      type: 'lunch',
      prepMin: 15,
      proteinTag: 'fish',
      tags: ['quick', 'high-protein', 'budget'],
      seasons: [4, 5, 6, 7],
      ingredients: [
        { name: 'Radish (radijs)', qty: 80, unit: 'g', aisle: 'produce', seasonalKey: 'radish' },
        { name: 'Cucumber (komkommer)', qty: 120, unit: 'g', aisle: 'produce', seasonalKey: 'cucumber' },
        { name: 'Potato (aardappel)', qty: 200, unit: 'g', aisle: 'produce', seasonalKey: 'potato' },
        { name: 'Canned tuna in water', qty: 130, unit: 'g', aisle: 'protein' },
        { name: 'Skyr / Greek yoghurt', qty: 50, unit: 'g', aisle: 'dairy' },
        { name: 'Mustard', qty: 0.5, unit: 'tbsp', aisle: 'basics' },
        { name: 'Fresh parsley', qty: 10, unit: 'g', aisle: 'basics' }
      ],
      steps: [
        'Boil diced potatoes 12 min, drain and rinse cool under cold water.',
        'Slice radishes thinly and dice cucumber.',
        'Mix skyr, mustard, parsley, salt and pepper into a light creamy dressing.',
        'Fold in drained tuna, potatoes, cucumber and radish.'
      ]
    },
    {
      id: 'strawberry-rhubarb-skyr-bowl',
      name: 'Belgian Strawberry, Rhubarb & Skyr Recovery Bowl',
      type: 'lunch',
      prepMin: 15,
      proteinTag: 'dairy',
      tags: ['quick', 'vegetarian', 'high-protein', 'budget'],
      seasons: [5, 6, 7],
      ingredients: [
        { name: 'Strawberries (aardbeien)', qty: 150, unit: 'g', aisle: 'produce', seasonalKey: 'strawberries' },
        { name: 'Rhubarb (rabarber)', qty: 100, unit: 'g', aisle: 'produce', seasonalKey: 'rhubarb' },
        { name: 'Skyr / Greek yoghurt', qty: 250, unit: 'g', aisle: 'dairy' },
        { name: 'Rolled oats', qty: 65, unit: 'g', aisle: 'grains' },
        { name: 'Peanut butter', qty: 1, unit: 'tbsp', aisle: 'grains' },
        { name: 'Honey', qty: 1, unit: 'tsp', aisle: 'basics' }
      ],
      steps: [
        'Simmer chopped rhubarb with honey and 2 tbsp water for 8 min until soft compote.',
        'Spoon skyr into a deep bowl and top with rolled oats.',
        'Add warm or cooled rhubarb compote, halved strawberries and a drizzle of peanut butter.',
        'Ideal high-protein, high-carb lunch after morning training.'
      ]
    },
    {
      id: 'cauliflower-chickpea-skyr-bowl',
      name: 'Spiced Cauliflower, Carrot & Chickpea Skyr Bowl',
      type: 'dinner',
      prepMin: 30,
      proteinTag: 'legumes',
      tags: ['batch-friendly', 'vegetarian', 'budget', 'high-protein'],
      seasons: [4, 5, 6, 7, 8, 9, 10],
      ingredients: [
        { name: 'Cauliflower (bloemkool)', qty: 180, unit: 'g', aisle: 'produce', seasonalKey: 'cauliflower' },
        { name: 'Carrot (wortel)', qty: 100, unit: 'g', aisle: 'produce', seasonalKey: 'carrot' },
        { name: 'Canned chickpeas', qty: 160, unit: 'g', aisle: 'protein' },
        { name: 'Wholewheat couscous', qty: 75, unit: 'g', aisle: 'grains' },
        { name: 'Skyr / Greek yoghurt', qty: 60, unit: 'g', aisle: 'dairy' },
        { name: 'Smoked paprika', qty: 0.5, unit: 'tsp', aisle: 'basics' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' },
        { name: 'Lemon', qty: 0.25, unit: 'pcs', aisle: 'produce' }
      ],
      steps: [
        'Toss cauliflower florets, sliced carrot and drained chickpeas with oil and smoked paprika; roast 22 min at 210 °C.',
        'Soak wholewheat couscous in boiling water for 5 min and fluff with a fork.',
        'Stir lemon juice and a pinch of salt into skyr.',
        'Pile roasted veg and chickpeas over couscous and finish with cool lemon skyr.'
      ]
    },
    {
      id: 'pork-broccoli-spinach-rice',
      name: 'Garlic Lean Pork, Broccoli & Spinach Rice Bowl',
      type: 'dinner',
      prepMin: 20,
      proteinTag: 'lean-meat',
      tags: ['quick', 'high-protein', 'budget'],
      seasons: [4, 5, 6, 7, 8, 9, 10],
      ingredients: [
        { name: 'Broccoli (broccoli)', qty: 160, unit: 'g', aisle: 'produce', seasonalKey: 'broccoli' },
        { name: 'Spinach (spinazie)', qty: 60, unit: 'g', aisle: 'produce', seasonalKey: 'spinach' },
        { name: 'Lean pork strips', qty: 140, unit: 'g', aisle: 'protein' },
        { name: 'Brown rice', qty: 75, unit: 'g', aisle: 'grains' },
        { name: 'Soy sauce', qty: 1.5, unit: 'tbsp', aisle: 'basics' },
        { name: 'Garlic cloves', qty: 1, unit: 'pcs', aisle: 'produce' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Cook brown rice (or reheat batch-cooked rice).',
        'Sear lean pork strips in hot olive oil with garlic for 4 min.',
        'Add small broccoli florets and 3 tbsp water; steam-fry 4 min until crisp-tender.',
        'Stir in soy sauce and spinach for 1 min, then serve over rice.'
      ]
    },

    // --- SUMMER ---
    {
      id: 'courgette-tomato-chicken-pasta',
      name: 'Courgette, Tomato & Chicken Pesto Pasta',
      type: 'dinner',
      prepMin: 20,
      proteinTag: 'chicken',
      tags: ['quick', 'high-protein'],
      seasons: [6, 7, 8, 9],
      ingredients: [
        { name: 'Courgette (courgette)', qty: 150, unit: 'g', aisle: 'produce', seasonalKey: 'courgette' },
        { name: 'Tomato (tomaat)', qty: 150, unit: 'g', aisle: 'produce', seasonalKey: 'tomato' },
        { name: 'Chicken breast', qty: 150, unit: 'g', aisle: 'protein' },
        { name: 'Wholewheat pasta', qty: 85, unit: 'g', aisle: 'grains' },
        { name: 'Green pesto', qty: 1.5, unit: 'tbsp', aisle: 'grains' },
        { name: 'Olive oil', qty: 0.5, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Boil wholewheat pasta in salted water.',
        'Pan-fry diced chicken breast in olive oil for 5 min until browned.',
        'Add sliced courgette for 4 min, then halved tomatoes for 2 min.',
        'Toss drained pasta with the pan mixture, pesto and a splash of pasta water.'
      ]
    },
    {
      id: 'pepper-corn-beef-bowl',
      name: 'Bell Pepper, Sweet Corn & Lean Beef Rice Bowl',
      type: 'dinner',
      prepMin: 25,
      proteinTag: 'lean-meat',
      tags: ['quick', 'high-protein'],
      seasons: [6, 7, 8, 9],
      ingredients: [
        { name: 'Bell pepper (paprika)', qty: 1, unit: 'pcs', aisle: 'produce', seasonalKey: 'bell-pepper' },
        { name: 'Sweet corn (maïs)', qty: 80, unit: 'g', aisle: 'produce', seasonalKey: 'sweet-corn' },
        { name: 'Tomato (tomaat)', qty: 120, unit: 'g', aisle: 'produce', seasonalKey: 'tomato' },
        { name: 'Lean beef mince', qty: 140, unit: 'g', aisle: 'protein' },
        { name: 'Brown rice', qty: 75, unit: 'g', aisle: 'grains' },
        { name: 'Skyr / Greek yoghurt', qty: 40, unit: 'g', aisle: 'dairy' },
        { name: 'Smoked paprika', qty: 1, unit: 'tsp', aisle: 'basics' },
        { name: 'Olive oil', qty: 0.5, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Cook brown rice. Brown lean beef mince in a skillet with smoked paprika and salt for 5 min.',
        'Add diced bell pepper and corn; cook 5 min until tender-crisp.',
        'Pile over brown rice with fresh diced tomato and a cool spoon of skyr.'
      ]
    },
    {
      id: 'green-beans-salmon-pan',
      name: 'Belgian Green Beans, Tomato & Salmon Pan',
      type: 'dinner',
      prepMin: 25,
      proteinTag: 'fish',
      tags: ['quick', 'high-protein'],
      seasons: [7, 8, 9],
      ingredients: [
        { name: 'Green beans (prinsessenbonen)', qty: 180, unit: 'g', aisle: 'produce', seasonalKey: 'green-beans' },
        { name: 'Tomato (tomaat)', qty: 140, unit: 'g', aisle: 'produce', seasonalKey: 'tomato' },
        { name: 'Potato (aardappel)', qty: 200, unit: 'g', aisle: 'produce', seasonalKey: 'potato' },
        { name: 'Salmon fillet', qty: 150, unit: 'g', aisle: 'protein' },
        { name: 'Lemon', qty: 0.25, unit: 'pcs', aisle: 'produce' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Boil diced potatoes 10 min, then add trimmed green beans to the same pot for 5 min.',
        'Pan-sear salmon fillet in olive oil 3–4 min per side.',
        'Warm quartered tomatoes briefly in the salmon pan with lemon juice.',
        'Plate potatoes, green beans and salmon with the pan juices.'
      ]
    },
    {
      id: 'courgette-pepper-shakshuka',
      name: 'Summer Courgette, Pepper & Chickpea Shakshuka',
      type: 'dinner',
      prepMin: 25,
      proteinTag: 'eggs',
      tags: ['quick', 'vegetarian', 'budget', 'high-protein'],
      seasons: [6, 7, 8, 9],
      ingredients: [
        { name: 'Courgette (courgette)', qty: 120, unit: 'g', aisle: 'produce', seasonalKey: 'courgette' },
        { name: 'Bell pepper (paprika)', qty: 1, unit: 'pcs', aisle: 'produce', seasonalKey: 'bell-pepper' },
        { name: 'Tomato (tomaat)', qty: 220, unit: 'g', aisle: 'produce', seasonalKey: 'tomato' },
        { name: 'Canned chickpeas', qty: 100, unit: 'g', aisle: 'protein' },
        { name: 'Eggs', qty: 2, unit: 'pcs', aisle: 'dairy' },
        { name: 'Wholegrain bread', qty: 2, unit: 'slices', aisle: 'grains' },
        { name: 'Smoked paprika', qty: 0.5, unit: 'tsp', aisle: 'basics' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Sauté diced bell pepper and courgette in olive oil with smoked paprika for 6 min.',
        'Add chopped ripe tomatoes and chickpeas; simmer 8 min into a chunky sauce.',
        'Make wells, crack in eggs, cover and poach 5 min until whites are set.',
        'Scoop up with toasted wholegrain bread.'
      ]
    },
    {
      id: 'cucumber-tomato-feta-lentils',
      name: 'Cucumber, Tomato & Feta Lentil Power Salad',
      type: 'lunch',
      prepMin: 15,
      proteinTag: 'legumes',
      tags: ['quick', 'vegetarian', 'budget', 'high-protein'],
      seasons: [6, 7, 8, 9],
      ingredients: [
        { name: 'Cucumber (komkommer)', qty: 140, unit: 'g', aisle: 'produce', seasonalKey: 'cucumber' },
        { name: 'Tomato (tomaat)', qty: 150, unit: 'g', aisle: 'produce', seasonalKey: 'tomato' },
        { name: 'Bell pepper (paprika)', qty: 0.5, unit: 'pcs', aisle: 'produce', seasonalKey: 'bell-pepper' },
        { name: 'Canned lentils', qty: 160, unit: 'g', aisle: 'protein' },
        { name: 'Feta cheese', qty: 50, unit: 'g', aisle: 'dairy' },
        { name: 'Wholewheat couscous', qty: 60, unit: 'g', aisle: 'grains' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' },
        { name: 'Lemon', qty: 0.25, unit: 'pcs', aisle: 'produce' }
      ],
      steps: [
        'Soak couscous in boiling water for 5 min, then cool and fluff.',
        'Dice cucumber, tomato and bell pepper into a large bowl.',
        'Add rinsed lentils, couscous, olive oil and lemon juice; toss well.',
        'Top with crumbled feta and black pepper.'
      ]
    },
    {
      id: 'eggplant-courgette-pork-couscous',
      name: 'Roasted Eggplant, Courgette & Pork Couscous',
      type: 'dinner',
      prepMin: 30,
      proteinTag: 'lean-meat',
      tags: ['batch-friendly', 'high-protein'],
      seasons: [7, 8, 9],
      ingredients: [
        { name: 'Eggplant (aubergine)', qty: 150, unit: 'g', aisle: 'produce', seasonalKey: 'eggplant' },
        { name: 'Courgette (courgette)', qty: 120, unit: 'g', aisle: 'produce', seasonalKey: 'courgette' },
        { name: 'Tomato (tomaat)', qty: 120, unit: 'g', aisle: 'produce', seasonalKey: 'tomato' },
        { name: 'Lean pork strips', qty: 140, unit: 'g', aisle: 'protein' },
        { name: 'Wholewheat couscous', qty: 80, unit: 'g', aisle: 'grains' },
        { name: 'Dried thyme', qty: 0.5, unit: 'tsp', aisle: 'basics' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Toss cubed eggplant, courgette and quartered tomato with oil and thyme; roast 20 min at 210 °C.',
        'Soak wholewheat couscous in boiling water for 5 min.',
        'Pan-sear seasoned lean pork strips 4–5 min until browned.',
        'Combine couscous, roasted Mediterranean veg and pork.'
      ]
    },
    {
      id: 'green-beans-tofu-ginger-rice',
      name: 'Green Beans, Bell Pepper & Tofu Ginger Rice',
      type: 'dinner',
      prepMin: 20,
      proteinTag: 'legumes',
      tags: ['quick', 'vegetarian', 'high-protein', 'budget'],
      seasons: [7, 8, 9],
      ingredients: [
        { name: 'Green beans (prinsessenbonen)', qty: 150, unit: 'g', aisle: 'produce', seasonalKey: 'green-beans' },
        { name: 'Bell pepper (paprika)', qty: 0.5, unit: 'pcs', aisle: 'produce', seasonalKey: 'bell-pepper' },
        { name: 'Carrot (wortel)', qty: 80, unit: 'g', aisle: 'produce', seasonalKey: 'carrot' },
        { name: 'Firm tofu', qty: 150, unit: 'g', aisle: 'protein' },
        { name: 'Brown rice', qty: 75, unit: 'g', aisle: 'grains' },
        { name: 'Soy sauce', qty: 1.5, unit: 'tbsp', aisle: 'basics' },
        { name: 'Garlic cloves', qty: 1, unit: 'pcs', aisle: 'produce' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Cook brown rice. Crisp cubed tofu in olive oil for 6 min and remove.',
        'Stir-fry trimmed green beans, sliced pepper, carrot and garlic with 2 tbsp water for 5 min.',
        'Return tofu with soy sauce and toss 2 min over high heat.',
        'Serve hot over brown rice.'
      ]
    },
    {
      id: 'fennel-broccoli-cod-traybake',
      name: 'Lemon Fennel, Broccoli & Cod Sheet-Pan',
      type: 'dinner',
      prepMin: 25,
      proteinTag: 'fish',
      tags: ['quick', 'high-protein'],
      seasons: [7, 8, 9, 10],
      ingredients: [
        { name: 'Fennel (venkel)', qty: 150, unit: 'g', aisle: 'produce', seasonalKey: 'fennel' },
        { name: 'Broccoli (broccoli)', qty: 140, unit: 'g', aisle: 'produce', seasonalKey: 'broccoli' },
        { name: 'Potato (aardappel)', qty: 200, unit: 'g', aisle: 'produce', seasonalKey: 'potato' },
        { name: 'Cod fillet', qty: 150, unit: 'g', aisle: 'protein' },
        { name: 'Lemon', qty: 0.25, unit: 'pcs', aisle: 'produce' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Roast thinly sliced fennel and diced potato with olive oil at 210 °C for 15 min.',
        'Add broccoli florets and place seasoned cod fillet on top with lemon slices.',
        'Roast another 10 min until cod flakes easily and broccoli edges char slightly.'
      ]
    },

    // --- YEAR-ROUND BELGIAN STAPLES ---
    {
      id: 'mushroom-chicken-rice-bowl',
      name: 'Creamy Mushroom, Carrot & Chicken Rice Bowl',
      type: 'dinner',
      prepMin: 25,
      proteinTag: 'chicken',
      tags: ['quick', 'batch-friendly', 'high-protein', 'budget'],
      seasons: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      ingredients: [
        { name: 'Mushrooms (champignons)', qty: 150, unit: 'g', aisle: 'produce', seasonalKey: 'mushrooms' },
        { name: 'Carrot (wortel)', qty: 100, unit: 'g', aisle: 'produce', seasonalKey: 'carrot' },
        { name: 'Onion (ui)', qty: 0.5, unit: 'pcs', aisle: 'produce', seasonalKey: 'onion' },
        { name: 'Chicken breast', qty: 150, unit: 'g', aisle: 'protein' },
        { name: 'Brown rice', qty: 75, unit: 'g', aisle: 'grains' },
        { name: 'Skyr / Greek yoghurt', qty: 40, unit: 'g', aisle: 'dairy' },
        { name: 'Dried thyme', qty: 0.5, unit: 'tsp', aisle: 'basics' },
        { name: 'Olive oil', qty: 1, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Cook brown rice. Brown diced chicken breast in olive oil and set aside.',
        'Sauté sliced mushrooms, diced carrot and onion with thyme for 7 min.',
        'Return chicken with a splash of water, take off heat and stir in skyr for a light creamy sauce.',
        'Serve immediately over warm brown rice.'
      ]
    },
    {
      id: 'carrot-lentil-soup-cottage-toast',
      name: 'Spiced Carrot & Red Lentil Soup with Cottage Toast',
      type: 'lunch',
      prepMin: 25,
      proteinTag: 'legumes',
      tags: ['quick', 'batch-friendly', 'vegetarian', 'budget'],
      seasons: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      ingredients: [
        { name: 'Carrot (wortel)', qty: 200, unit: 'g', aisle: 'produce', seasonalKey: 'carrot' },
        { name: 'Onion (ui)', qty: 0.5, unit: 'pcs', aisle: 'produce', seasonalKey: 'onion' },
        { name: 'Red lentils', qty: 65, unit: 'g', aisle: 'protein' },
        { name: 'Cottage cheese', qty: 100, unit: 'g', aisle: 'dairy' },
        { name: 'Wholegrain bread', qty: 2, unit: 'slices', aisle: 'grains' },
        { name: 'Vegetable stock cube', qty: 0.5, unit: 'pcs', aisle: 'basics' },
        { name: 'Curry powder', qty: 0.5, unit: 'tsp', aisle: 'basics' },
        { name: 'Olive oil', qty: 0.5, unit: 'tbsp', aisle: 'basics' }
      ],
      steps: [
        'Sauté chopped onion and carrot in olive oil with curry powder for 4 min.',
        'Add rinsed red lentils, stock cube and 350 ml water per serving; simmer 15 min.',
        'Blend until velvety (or leave rustic) and season to taste.',
        'Serve alongside toasted wholegrain bread topped with cottage cheese and pepper.'
      ]
    },
    {
      id: 'apple-pear-skyr-oats',
      name: 'Spiced Belgian Apple, Pear & Skyr Recovery Bowl',
      type: 'lunch',
      prepMin: 15,
      proteinTag: 'dairy',
      tags: ['quick', 'vegetarian', 'high-protein', 'budget'],
      seasons: [1, 2, 3, 4, 8, 9, 10, 11, 12],
      ingredients: [
        { name: 'Apple (appel)', qty: 0.5, unit: 'pcs', aisle: 'produce', seasonalKey: 'apple' },
        { name: 'Pear (peer)', qty: 0.5, unit: 'pcs', aisle: 'produce', seasonalKey: 'pear' },
        { name: 'Skyr / Greek yoghurt', qty: 250, unit: 'g', aisle: 'dairy' },
        { name: 'Rolled oats', qty: 65, unit: 'g', aisle: 'grains' },
        { name: 'Peanut butter', qty: 1, unit: 'tbsp', aisle: 'grains' },
        { name: 'Honey', qty: 1, unit: 'tsp', aisle: 'basics' }
      ],
      steps: [
        'Dice Belgian apple and Conference pear; warm 3 min in a pan with a splash of water and honey (or keep crisp and raw).',
        'Layer skyr and rolled oats in a bowl.',
        'Top with fruit and peanut butter for fast glycogen + 30 g protein recovery.'
      ]
    }
  ];

  var MEALS_BY_ID = {};
  for (var j = 0; j < MEALS.length; j++) {
    MEALS_BY_ID[MEALS[j].id] = MEALS[j];
  }

  return {
    MONTHS: MONTHS,
    DAY_LABELS: DAY_LABELS,
    AISLES: AISLES,
    AISLE_IDS: AISLE_IDS,
    PROTEIN_LABELS: PROTEIN_LABELS,
    PRODUCE: PRODUCE,
    PRODUCE_BY_KEY: PRODUCE_BY_KEY,
    MEALS: MEALS,
    MEALS_BY_ID: MEALS_BY_ID
  };
}));
