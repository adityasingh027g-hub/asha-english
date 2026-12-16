/* Guided-conversation engine. One set of rules for every node in content.js.
   analyze(node, text) -> { status, heard, slot, pol, target, tutorEn, tutorHi, noteEn }
   status: correct | fix | fragment | model | hindi | unsure | empty
   "correct" is returned only for sentences on the approved list below.
   nextNodeId(node, result) picks Asha's next question from what she said.
   No network, no storage. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./content.js'));
  else root.EE_ENGINE = factory(root.EE_CONTENT);
})(typeof self !== 'undefined' ? self : this, function (C) {

  function normEn(s) {
    return String(s).toLowerCase().normalize('NFC')
      .replace(/[‘’`]/g, "'")
      .replace(/\bwon't\b/g, 'will not').replace(/\bcan't\b/g, 'can not').replace(/n't\b/g, ' not')
      .replace(/\bi'm\b/g, 'i am').replace(/\b(\w+)'ll\b/g, '$1 will').replace(/\bgonna\b/g, 'going to')
      .replace(/-/g, ' ')
      .replace(/[^a-z0-9'\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  // Hindi: drop nukta, fold chandrabindu into anusvara (बाज़ार == बाजार, खरीदूँगी == खरीदूंगी).
  function normHi(s) {
    return String(s).normalize('NFD').replace(/़/g, '').replace(/ँ/g, 'ं').normalize('NFC')
      .replace(/[।,.?!]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  var DEVANAGARI = /[ऀ-ॿ]/;
  var ROMAN_HI = /\b(maine|mene|mai|kharid\w*|khareed\w*|gayi|gaya|gai|gaye|jaunga|jaungi|haan|nahi|nahin)\b/;
  var HI_FUTURE = /[ूऊ]ंग[ीा]|ेंग[ेी]|ेग[ाी]|(?:unga|ungi|enge|yenge)\b/;
  var IRREGULAR_PAST = /\b(went|bought|ate|drank|made|saw|met|came|took|felt|woke|got|had|was|were|did|gave|said|told|found|sat|slept|spoke|wore|wrote|brought|ran|sent|paid|left|kept)\b/;
  var NOT_PAST = /\b(tired|married|excited|interested|bored|worried|scared|pleased|relaxed)\b/;
  var YES_EN = /\b(yes|yeah|yep|sure|of course|haan|han|ji)\b/, NO_EN = /\b(no|nope|not|never|nahi|nahin)\b/;

  function findSlot(node, en, nh) {
    var list = C.slotsOf(node), best = null, pos = 1e9, i, j, m, p;
    for (i = 0; i < list.length; i++) for (j = 0; j < list[i].alias.length; j++) {
      m = new RegExp('(?:^|\\b)(?:' + list[i].alias[j] + ')(?:\\b|$)').exec(en);
      if (m && m.index < pos) { best = list[i]; pos = m.index; }
    }
    if (best) return best;
    pos = 1e9;
    for (i = 0; i < list.length; i++) for (j = 0; j < list[i].hi.length; j++) {
      p = nh.indexOf(normHi(list[i].hi[j]));
      if (p >= 0 && p < pos) { best = list[i]; pos = p; }
    }
    return best;
  }
  function slotCount(node, en, nh) {
    return C.slotsOf(node).filter(function (s) {
      return s.alias.some(function (a) { return new RegExp('\\b(?:' + a + ')\\b').test(en); }) ||
             s.hi.some(function (h) { return nh.indexOf(normHi(h)) >= 0; });
    }).length;
  }

  // ---- which English sentences are right ----
  // Asha says "That's right" ONLY when the whole sentence matches one of these patterns.
  // Anything else is either a recognised mistake, or "here is a good way to say it".
  var NP = {
    place: { market: 'the market', temple: 'the temple|a temple', park: 'the park|a park', garden: 'the garden', shop: 'the shop|a shop|the store',
      school: 'the school|school', hospital: 'the hospital|hospital', bank: 'the bank', station: 'the station|the railway station',
      postoffice: 'the post office', relative: "my relative's house|a relative's house|my relative's home", doctor: 'the doctor|a doctor|the clinic' },
    person: { mil: 'my mother in law', fil: 'my father in law', dil: 'my daughter in law', husband: 'my husband', son: 'my son', daughter: 'my daughter',
      grandson: 'my grandson', granddaughter: 'my granddaughter', mother: 'my (?:mother|mom|mum|mummy)', father: 'my (?:father|dad|papa)',
      sister: 'my sister', brother: 'my brother', friend: 'my friend|a friend|my friends', neighbour: 'my neighbou?r|my neighbou?rs' },
    food: { milk: 'milk', vegetables: 'vegetables', fruit: 'fruit|fruits', rice: 'rice', bread: 'bread|a loaf of bread', sugar: 'sugar', tea: 'tea',
      onions: 'onions|an onion', tomatoes: 'tomatoes|a tomato', potatoes: 'potatoes|a potato', apples: 'apples|an apple', bananas: 'bananas|a banana',
      flour: 'flour|atta', dal: 'dal|lentils', eggs: 'eggs|an egg', oil: 'oil', salt: 'salt', spinach: 'spinach', cauliflower: 'cauliflower|a cauliflower',
      peas: 'peas', carrots: 'carrots|a carrot', cucumber: 'cucumber|cucumbers|a cucumber', garlic: 'garlic', ginger: 'ginger', lemons: 'lemons|a lemon',
      curd: 'curd|yogurt', butter: 'butter', ghee: 'ghee', paneer: 'paneer', biscuits: 'biscuits', nuts: 'nuts|dry fruits', mangoes: 'mangoes|a mango',
      oranges: 'oranges|an orange', grapes: 'grapes', chillies: 'chillies|chilies', coriander: 'coriander', brinjal: 'brinjal|a brinjal|eggplant',
      cabbage: 'cabbage|a cabbage', guava: 'guavas|a guava', pomegranate: 'pomegranates|a pomegranate', okra: 'okra|ladyfinger', radish: 'radish|a radish', jaggery: 'jaggery' },
    dish: { rice: 'rice', dal: 'dal', roti: 'roti|rotis|chapati|chapatis', sabzi: 'sabzi|sabji|vegetable curry', khichdi: 'khichdi', rajma: 'rajma',
      paratha: 'paratha|parathas|a paratha', poha: 'poha', kheer: 'kheer', pulao: 'pulao', idli: 'idli|idlis', dosa: 'dosa|dosas|a dosa', pakora: 'pakoras|pakora' },
    bfast: { poha: 'poha', paratha: 'paratha|parathas|a paratha', idli: 'idli|idlis', upma: 'upma', dosa: 'dosa|dosas|a dosa',
      bread: 'bread|toast|bread and butter', eggs: 'eggs|an egg', fruit: 'fruit|fruits' },
    drink: { lemonwater: 'lemon water', tea: 'tea|a cup of tea|green tea|a cup of green tea', coffee: 'coffee|a cup of coffee', milk: 'milk|a glass of milk', water: 'water|a glass of water|hot water|warm water|a glass of (?:hot|warm) water' },
    time: { five: "(?:half past (?:five|5)|(?:five|5)(?: (?:thirty|30|fifteen|15|forty five|45))?)(?: o'clock| am| pm)?",
      six: "(?:half past (?:six|6)|(?:six|6)(?: (?:thirty|30|fifteen|15|forty five|45))?)(?: o'clock| am| pm)?",
      seven: "(?:half past (?:seven|7)|(?:seven|7)(?: (?:thirty|30|fifteen|15|forty five|45))?)(?: o'clock| am| pm)?",
      eight: "(?:half past (?:eight|8)|(?:eight|8)(?: (?:thirty|30|fifteen|15|forty five|45))?)(?: o'clock| am| pm)?",
      nine: "(?:half past (?:nine|9)|(?:nine|9)(?: (?:thirty|30|fifteen|15|forty five|45))?)(?: o'clock| am| pm)?",
      ten: "(?:half past (?:ten|10)|(?:ten|10)(?: (?:thirty|30|fifteen|15|forty five|45))?)(?: o'clock| am| pm)?" },
    feeling: { fine: 'fine|good|well|okay|ok', tired: 'tired', weak: 'weak', happy: 'happy' },
    festival: { diwali: 'diwali|deepavali', holi: 'holi', eid: 'eid', christmas: 'christmas', rakhi: 'raksha bandhan|rakhi', navratri: 'navratri',
      dussehra: 'dussehra', ganesh: 'ganesh chaturthi' },
    cloth: { saree: 'a saree|a sari|sarees|saris', kurta: 'a kurta|kurtas', salwar: 'a salwar suit|a salwar kameez|salwar suits', lehenga: 'a lehenga', newclothes: 'new clothes' },
    vehicle: { bus: 'bus', auto: 'auto|auto rickshaw|rickshaw', taxi: 'taxi|cab', train: 'train', car: 'car' },
    city: { delhi: 'delhi', mumbai: 'mumbai', jaipur: 'jaipur', agra: 'agra', varanasi: 'varanasi|banaras|kashi', haridwar: 'haridwar', kolkata: 'kolkata', chennai: 'chennai' },
    hobby: { music: 'music|singing', reading: 'reading|reading books', gardening: 'gardening', stitching: 'stitching|sewing|knitting', walking: 'walking', cooking: 'cooking' },
    plant: { tulsi: 'tulsi|a tulsi plant', roses: 'roses|rose plants', marigold: 'marigolds|marigold plants', mint: 'mint', aloevera: 'aloe vera|an aloe vera plant', moneyplant: 'a money plant' },
    weather: { hot: 'hot|warm', cold: 'cold|cool', rainy: 'rainy|raining', sunny: 'sunny', cloudy: 'cloudy' }
  };
  function fill(p) { return p.replace(/\{[a-zA-Z]+\}/g, function (k) { return P[k] !== undefined ? P[k] : k; }); }
  var CHORE_PAST = 'cleaned (?:the|my) house|washed (?:the |my )?clothes|cooked(?: (?:the )?food| lunch| dinner| breakfast)?|watched (?:tv|television)|went for a walk|prayed';
  var CHORE_BASE = 'clean (?:the|my) house|wash (?:the |my )?clothes|cook(?: (?:the )?food| lunch| dinner| breakfast)?|watch (?:tv|television)|go for a walk|pray';

  function group(type) { return '(?:' + Object.keys(NP[type]).map(function (k) { return NP[type][k]; }).join('|') + ')'; }
  var P = {};
  Object.keys(NP).forEach(function (t) { P['{' + t + '}'] = group(t); });
  P['{people}'] = group('person') + '(?: and (?:my )?(?:' + group('person').replace(/my |a /g, '') + '))?';
  P['{foods}'] = group('food') + '(?:(?: and)? (?:some )?' + group('food') + ')*';
  P['{F}'] = '(?:i will|i shall|i am going to)';
  P['{cpast}'] = '(?:' + CHORE_PAST + ')';
  P['{cbase}'] = '(?:' + CHORE_BASE + ')';
  P['{ride}'] = '(?:the {v}|a (?:bus|taxi|cab|train|car|rickshaw)|an auto(?: rickshaw)?)'.replace('{v}', group('vehicle'));
  P['{home}'] = '(?:my|our) (?:house|home)';
  P['{child}'] = '(?:as a child|in my childhood|when i was (?:small|young|little|a child))';

  // one array of whole sentences per question (time words like "yesterday" are removed first)
  var OK = {
    mk1: ['i (?:went|walked) to {place}'],
    mk1p: ['i (?:met|saw) {people}(?: there)?'],
    mk1b: ['i went(?: there)? with {people}'],
    mk2: ['i bought (?:some )?{foods}(?: (?:at|from) the market)?'],
    mk2e: ['{F} (?:cook|make) (?:some )?{dish}(?: and {dish})?'],
    mk3: ['{F} buy (?:some )?{foods}'],
    mo1: ['i (?:wake up|get up) at {time}'],
    mo2: ['i (?:drink|have) {drink}'],
    mo3: ['i (?:ate|had) (?:some )?{bfast}(?: for breakfast)?'],
    mo4: ['{F} (?:cook|make) (?:some )?{dish}(?: and {dish})?(?: for lunch)?'],
    fa1: ['i (?:live|stay|am living|am staying) with (?:{people}|my family)'],
    fa2: ['i (?:talked|spoke) (?:to|with) {people}', 'i called {people}'],
    fa4: ['{F} (?:meet|see|visit) {people}'],
    fa5: ['(?:we will|we are going to) go to {place}(?: together)?', '{F} go to {place}(?: with {people})?'],
    he1: ['i (?:feel|am|am feeling) (?:very |so |a little |a bit )?{feeling}'],
    he3: ['i (?:ate|had) (?:some )?{dish}(?: and {dish})?(?: for dinner)?'],
    he4: ['{F} go to {place}'],
    wk1: ['i (?:went|walked) to {place}', 'i {cpast}', 'i (?:met|visited) {people}', 'i cooked {dish}'],
    wk3: ['{people} came(?: to {home})?'],
    wk3e: ['i (?:cooked|made) (?:some )?{dish}(?: and {dish})?(?: for (?:him|her|them|{people}))?'],
    wk4: ['{F} (?:go to|visit) {place}', '{F} {cbase}', '{F} (?:meet|visit) {people}', '{F} cook {dish}'],
    hm1: ['i {cpast}(?: and {cpast})?'],
    hm2: ['{F} {cbase}(?: and {cbase})?'],
    hm4: ['{person} helps me(?: at home)?', '{person} and (?:my )?(?:[a-z]+(?: in law)?) help me(?: at home)?'],
    fe1: ['i (?:like|love) {festival}(?: the most| very much)?'],
    fe2: ['i (?:cook|make) (?:some )?{dish}(?: and {dish})?(?: for (?:the festival|{festival}))?'],
    fe3: ['{people} came(?: to {home})?(?: for (?:the festival|{festival}))?'],
    fe4: ['{F} wear {cloth}(?: (?:at|for|on) (?:the (?:next )?festival|{festival}))?'],
    ph1: ['i (?:called|phoned) {people}', 'i (?:talked|spoke) (?:to|with) {people}(?: on the phone)?'],
    ph3: ['{F} call(?: (?:her|him|my friend))? at {time}'],
    tr1: ['i went(?: to the market)? (?:by {vehicle}|in (?:an auto|a taxi|a car))', 'i took {ride}(?: to the market)?'],
    tr2: ['i want to (?:visit|see|go to) {city}'],
    tr3: ['{F} go(?: to {city}| there)? by {vehicle}', '{F} take {ride}'],
    we1: ["(?:it is|it's|the weather is) (?:very |so |a little )?{weather}"],
    we2: ['i wore {cloth}'],
    we3: ['i (?:drink|have) {drink}(?: when it is hot)?'],
    we3c: ['i (?:eat|have) (?:some )?{dish}(?: when it is cold)?'],
    we3r: ['i (?:cook|make) (?:some )?{dish}(?: when it (?:rains|is raining|is rainy))?'],
    gu1: ['{people} (?:visited me|came to (?:visit|see) me|came to {home})'],
    gu2: ['i (?:served|made|gave them) (?:them )?{drink}(?: to (?:them|my guests))?'],
    gu4: ['{F} (?:cook|make) (?:some )?{dish}(?: and {dish})?(?: for (?:them|my guests))?'],
    ki1: ['i (?:like|love) {dish}(?: the most| very much)?', 'my favou?rite food is {dish}'],
    ki2: ['i (?:used|cooked|made) (?:some )?{foods}(?: in the kitchen)?', 'i (?:cooked|made) {dish}'],
    ki4: ['{F} (?:make|cook) (?:some )?{dish}(?: next)?'],
    cl1: ['i (?:like|love) (?:to wear|wearing) {cloth}(?: at home)?', 'i wear {cloth}(?: at home)?'],
    cl3: ['{people} gave me (?:a|a nice) (?:present|gift)', '{people} gave me {cloth}'],
    cl4: ['{F} wear {cloth}(?: to (?:the|a) wedding)?'],
    ga1: ['i (?:have|grow|keep) {plant}(?: at home| in my (?:house|home|garden))?'],
    ga3: ['{F} grow {plant}(?: next)?'],
    er1: ['i (?:went|walked) to {place}'],
    er3: ['{F} take {ride}', '{F} go(?: there)? by {vehicle}'],
    er4: ['{F} take {people}(?: with me)?'],
    ni1: ['i (?:go to bed|go to sleep|sleep) at {time}'],
    ni2: ['i (?:drink|have) {drink}(?: before (?:bed|sleeping|going to bed))?'],
    ni4: ['{F} (?:first )?{cbase}(?: first)?'],
    ch1: ['i (?:lived|stayed) in {city}(?: {child})?'],
    ch3: ['{people} (?:cooked(?: food)?|made food) for me(?: {child})?'],
    ch4: ['i (?:loved|liked) (?:to eat )?{dish}(?: {child})?', 'i ate {dish}(?: {child})?'],
    ho1: ['i (?:like|love|enjoy) {hobby}', 'i (?:like|love) (?:to (?:read|sing|cook|walk|stitch)|listening to music)', 'i enjoy listening to music'],
    ho4: ['{F} try {hobby}', '{F} learn (?:gardening|stitching|sewing|knitting|cooking|music)'],
    nb1: ['i (?:met|saw|called|greeted) {people}'],
    nb3: ['(?:they|she|he) (?:sent|gave)(?: me| us)? (?:some )?{dish}(?: to {home})?'],
    nb4: ['(?:we will|we are going to|i will|i am going to) walk (?:to|in) {place}(?: together| with {people})?'],
    en2: ['i want to (?:speak|talk)(?: english| in english)? (?:with|to) {people}(?: in english)?'],
    en4: ['{F} (?:practise|practice|study|speak)(?: english)? at {time}']
  };
  // More everyday answers that are correct English (checked whole sentences).
  var ACT = '(?:{cpast}|watched a (?:movie|film)|went shopping|stayed (?:at )?home|was at home|went to (?:my|a) friend\'s house|went to (?:the mall|the office|work|school)|visited {people}|studied|played(?: (?:cricket|football|games))?|read (?:a book|the newspaper)|did my homework|worked|rested)';
  P['{act}'] = fill(ACT);
  var MORE = {
    mk1: ['i {act}(?: and {act})?'], wk1: ['i {act}(?: and {act})?'], hm1: ['i {act}(?: and {act})?'],
    mk2: ['i did not buy anything', 'i bought (?:a |a new )(?:shirt|phone|book|pen|bag|toy|saree|dress)', 'i bought (?:new )?(?:shoes|clothes)'],
    fa1: ['i (?:live|stay|am living|am staying) with my (?:parents|family|children|wife|wife and children|husband and children|mother and father)', 'i (?:live|stay) alone'],
    he1: ['i (?:am|feel|am feeling) (?:very |quite )?(?:fine|good|well|great|okay)(?: thank you| thanks)?', 'i am not (?:feeling )?well', 'i have (?:a headache|a cold|a fever|a cough|fever)'],
    fe1: ['my favou?rite festival is {festival}'],
    we1: ["(?:it is|it's|the weather is) (?:very |so )?(?:nice|good|pleasant|lovely)", "(?:it is|it's) a (?:nice|lovely|pleasant|hot|cold|rainy|sunny|cloudy) day"]
  };
  Object.keys(MORE).forEach(function (id) { OK[id] = OK[id].concat(MORE[id]); });

  // yes/no questions: [verb phrase after "I", past phrase]
  var YN = {
    mk1t: ['pray(?: there)?', 'prayed(?: there)?'], mk4: ['like (?:going to the market|it)'], mo2c: ['drink (?:it|tea|coffee)(?: with sugar)?'],
    mo3e: ['like (?:it|them|{bfast})'], mo5: ['like (?:cooking|to cook|it)'], fa3: ['(?:talk|speak) (?:to|with) (?:him|her|{person})(?: every day)?'],
    he1t: ['sleep well(?: last night)?', 'slept well(?: last night)?'], he2: ['take (?:my medicine|it)(?: today)?', '(?:took|have taken) (?:my medicine|it)(?: today)?'],
    wk2: ['offer (?:any )?flowers(?: there)?', 'offered flowers(?: there)?'], hm3: ['watch (?:tv|television|it)(?: in the evening)?'],
    ph2: ['call (?:him|her|{person})(?: every week)?'], ph4: ['use (?:whatsapp|it)'], tr4: ['like (?:travelling|traveling|to travel|it)'],
    we4: ['like (?:the rain|rain|it)'], gu3: ['stay(?: for dinner)?', 'stayed(?: for dinner)?'], ki3: ['make (?:pickle|pickles|it)(?: at home)?'],
    cl2: ['buy (?:any )?(?:clothes|new clothes)(?: this month)?', 'bought (?:some )?(?:new )?clothes(?: this month)?'],
    ga2: ['water (?:the |my )?plants(?: today)?', 'watered (?:the |my )?plants(?: today)?'], ga4: ['like (?:flowers|them)'],
    er2: ['pay (?:any )?(?:bills?)', 'paid (?:a|the|one) bill'], ni3: ['lock (?:the door|it)(?: last night)?', 'locked (?:the door|it)(?: last night)?'],
    ch2: ['play(?: games)?(?: with (?:my )?friends)?', 'played(?: games)?(?: with (?:my )?friends)?'], nb2: ['help (?:them|my neighbou?rs)'],
    ho2: ['sing(?: at home)?'], ho3: ['listen to (?:any )?music(?: today)?', 'listened to music(?: today)?'],
    en1: ['practi[sc]e(?: english)?(?: yesterday)?', 'practi[sc]ed(?: english)?(?: yesterday)?'], en3: ['watch (?:english shows|them)']
  };

  var TIMES = {
    past: 'yesterday|today|this morning|this week|this month|last night|last week|last sunday|last time|on sunday|in the morning',
    future: 'tomorrow morning|tomorrow evening|tomorrow|today|tonight|this evening|this week|next week|next sunday|next time|on sunday|in the morning',
    present: 'today|every day|daily|in the morning|every morning|at night'
  };
  function core(en, tense) {
    var t = '(?:' + (TIMES[tense] || TIMES.past) + ')', out = en.replace(/^(?:(?:um|uh|hmm|so|well) )+/, ''), prev;
    if (tense === 'present') out = out.replace(/\b(?:usually|always) /g, '');
    do { prev = out; out = out.replace(new RegExp('^' + t + ' '), '').replace(new RegExp(' ' + t + '$'), ''); } while (out !== prev);
    return out;
  }
  function matches(patterns, s) { return patterns.some(function (p) { return new RegExp('^(?:' + fill(p) + ')$').test(s); }); }
  function sentenceOk(node, c, en) {
    if (/\b([a-z]+) \1\b/.test(en) || /\bsome (?:a|an)\b/.test(en)) return false;   // "milk milk", "some a paratha"
    var p = OK[node.id] || []; return matches(p, c) || matches(p, en); }

  // "I went to market" -> the only thing missing is "the"
  function missingArticle(node, c, slot) {
    if (!slot || !NP[slot.type]) return null;
    var full = NP[slot.type][slot.id].split('|')[0], m = /^(the|a|an) (.+)$/.exec(full);
    if (!m || c.indexOf(full) >= 0) return null;
    var fixed = c.replace(new RegExp('\\b' + m[2] + '\\b'), full);
    return fixed !== c && sentenceOk(node, fixed, fixed) ? full : null;
  }
  function isFragment(node, c, slot) {
    var names = NP[slot.type] ? NP[slot.type][slot.id] : slot.en + '|' + slot.past;
    var one = '(?:(?:some|the|a|an|my) )?(?:' + names + '|' + slot.alias.join('|') + ')';
    return new RegExp('^(?:(?:with|at|by|to|in) )?' + one + '$').test(c);
  }

  // A mistake Asha is sure about: the main verb (right after the subject) is in the wrong form.
  var SUBJ = '^(?:i|me|we|he|she|they|my [a-z]+(?: in law)?)';
  function wrongVerb(node, c) {
    var t = node.tense, i, F, forms, re;
    function has(r) { return new RegExp(r).test(c); }
    for (i = 0; i < node.verbs.length; i++) {
      F = C.forms(node.verbs[i]);
      forms = [F.base, F.s, F.ing];
      if (F.irregular) forms.push(F.base + 'ed', F.base + 'd');
      if (t === 'past') {
        re = '(?:' + forms.join('|') + ')';
        if (has(SUBJ + '(?: (?:am|is|are))? ' + re + '\\b') || has(SUBJ + ' did ' + F.past + '\\b') || has(SUBJ + ' (?:am|is|are|was) ' + F.past + '\\b')) return F;
      } else if (t === 'future') {
        if (has('\\bwill (?:not )?(?:to |(?:' + [F.past, F.ing, F.s].join('|') + ')\\b)')) return F;
        if (has(SUBJ + ' (?:' + [F.base, F.s, F.past, F.ing].join('|') + ')\\b')) return F;
      } else if (node.third) {
        if (has('^my [a-z]+(?: in law)? (?:is )?(?:' + [F.base, F.ing].join('|') + ')\\b')) return F;
      } else {
        if (has(SUBJ + ' (?:am|is|are) (?:not )?' + F.base + '\\b') || (!node.ingOk && !/^(?:live|stay)$/.test(F.base) && has(SUBJ + ' (?:am|is|are) (?:not )?' + F.ing + '\\b'))) return F;
        if (has('^(?:i|me|we|they) (?:' + [F.ing, F.s].concat(F.past === F.base ? [] : [F.past]).join('|') + ')\\b')) return F;
      }
    }
    return null;
  }

  // ---- messages ----
  var UNSURE_HI = 'धन्यवाद! यह जवाब मैंने अभी नहीं सीखा। यह सिर्फ़ एक उदाहरण है, आपका जवाब नहीं।';
  function tenseLine(node, F) {
    var b = F ? F.base : (node.verbs[0] || 'be'), f = F || C.forms(b);
    if (node.tense === 'past') return '‘' + f.base + '’ (' + f.hi + ') का बीता हुआ रूप ‘' + f.past + '’ है। काम हो चुका है, इसलिए ‘' + f.past + '’ बोलते हैं।';
    if (node.tense === 'future') return 'आगे की बात है, इसलिए ‘will’ के बाद ‘' + f.base + '’ बोलते हैं — ‘will ' + f.base + '’।';
    if (node.tense === 'present') return 'यह आदत या पक्की बात है, इसलिए सीधा ‘' + (node.third ? f.s : f.base) + '’ बोलते हैं।';
    return '';
  }
  function ynAnswers(node) { return { yes: node.models.yes.en, no: node.models.no.en }; }
  function shortAnswer(node, p) { return (p === 'no' ? 'No, ' : 'Yes, ') + (node.subj || 'I') + ' ' + node.aux + (p === 'no' ? ' not.' : '.'); }
  function ynHi(node) {
    return 'सवाल ‘' + (node.aux === 'do' ? 'Do' : 'Did') + ' ' + (node.subj || 'you') + '…?’ है, इसलिए जवाब ‘' + shortAnswer(node, 'yes') + '’ / ‘' + shortAnswer(node, 'no') + '’ होगा।';
  }
  var PRAISE_HI = { past: 'सही! बीते हुए समय के लिए यही ठीक है।', future: 'सही! आगे की बात के लिए ‘will’ बिल्कुल ठीक है।', present: 'सही! रोज़ की बात के लिए यही ठीक है।', yesno: 'सही! यह जवाब बिल्कुल ठीक है।' };
  var MISMATCH = {
    past:   'That sounded like the future. This question asks about the past.',
    future: 'That sounded like the past. This question asks about later.'
  };

  function base(status, ctx, o) {
    var r = { status: status, heard: ctx.text, slot: null, pol: null, target: null, tutorEn: '', tutorHi: '', noteEn: '' };
    for (var k in o) r[k] = o[k];
    return r;
  }
  var RIGHT = 'Arre wah! That’s right. I am so proud of you!';
  var WRONG = 'Not quite, my dear, but you tried so nicely! ';
  var MODEL_EN = 'Thank you for telling me! Here is one way to say it:';
  var MODEL_HI = 'बताने के लिए धन्यवाद! इसे ऐसे भी बोल सकती हैं।';
  // the Hindi grammar tip is shown only if its verb really is in the sentence on screen
  function tipFor(node, F, text) {
    var want = node.tense === 'past' ? F.past : node.tense === 'future' ? 'will ' + F.base : node.third ? F.s : F.base;
    return new RegExp('\\b' + want + '\\b', 'i').test(text) ? tenseLine(node, F) : '';
  }
  function exampleNote(node, slot) { return slot ? '' : 'I used “' + C.defaultSlot(node).en + '” as the example.'; }
  function oneSlotNote(node, ctx, slot) { return slot && slotCount(node, ctx.en, ctx.nh) > 1 ? 'We will practise one at a time: ' + slot.en + '.' : ''; }
  function unsure(node, ctx, why, pol) {
    return base('unsure', ctx, {
      target: node.tense === 'yesno' ? C.modelOf(node, pol || 'yes') : C.modelOf(node, C.defaultSlot(node)),
      tutorEn: 'Thank you! I have not learned that answer yet. Here is an example — it is not your answer.',
      tutorHi: UNSURE_HI, noteEn: why || ''
    });
  }

  // ---- yes / no questions ----
  function polarity(node, ctx) {
    var tk = ctx.hindi ? ctx.nh.split(' ') : [];
    if (ctx.hindi) {
      if (tk.indexOf('नहीं') >= 0 || tk.indexOf('नही') >= 0 || tk.indexOf('ना') >= 0 || /\b(nahi|nahin)\b/.test(ctx.en)) return 'no';
      if (tk.indexOf('हां') >= 0 || tk.indexOf('जी') >= 0 || /\b(haan|han|ji)\b/.test(ctx.en)) return 'yes';
    }
    if (NO_EN.test(ctx.en)) return 'no';
    if (YES_EN.test(ctx.en) || /^sometimes$/.test(ctx.en)) return 'yes';
    // implicit "yes": she used the verb ("I like cooking", "I took my medicine")
    var ph = YN[node.id] || ['(?!)', '(?!)'], did = node.aux === 'did';
    return matches(['(?:i|they) ' + (did ? ph[1] : ph[0]), '(?:i|they) ' + node.aux], core(ctx.en, did ? 'past' : 'present')) ? 'yes' : null;
  }
  // "right" | "wrong" | "short" (only yes/no) | "other"
  function judgeYesNo(node, ctx, pol) {
    var subj = node.subj || 'i', aux = node.aux, ph = YN[node.id] || ['(?!)'];
    var c = core(ctx.en, aux === 'did' ? 'past' : 'present');
    var lead = pol === 'no' ? '(?:no |nope )' : '(?:yes |yeah |yep |sure |of course |haan ji |ji )';
    var rest = c.replace(new RegExp('^' + lead), '');
    var short_ = subj + ' ' + aux + (pol === 'no' ? ' not' : '');
    var full = pol === 'no' ? subj + ' ' + aux + ' not ' + ph[0] : subj + ' ' + (aux === 'did' ? ph[1] : '(?:' + aux + ' )?' + ph[0]);
    var said = new RegExp('^' + lead).test(c);
    if (said && rest === short_) return 'right';
    var plain = c.replace(/ very much$/, '');
    if (plain !== c && said && matches([short_, full], plain.replace(new RegExp('^' + lead), ''))) return 'right';
    if (/^(?:yes )?of course$|^(?:no )?not really$/.test(c) || (aux === 'do' && /^(?:yes )?sometimes$/.test(c))) return 'right';
    if (matches([full, short_ + ' ' + ph[0]], rest)) return 'right';
    if (/^(?:yes|yeah|yep|sure|no|nope|of course)$/.test(c)) return 'short';
    var badAux = aux === 'do' ? '(?:does|am|is|are|did|was|will)' : '(?:do|does|am|is|are|was|will)';
    if (new RegExp('^(?:i|we|they|he|she) ' + badAux + '\\b').test(rest)) return 'wrong';
    if (subj !== 'i' && new RegExp('^i (?:' + aux + ')\\b').test(rest)) return 'wrong';
    var bad = node.verbs.map(C.forms).some(function (F) {
      if (new RegExp('^' + subj + ' (?:do|did) (?:not )?' + (F.past === F.base ? '(?!)' : F.past) + '\\b').test(rest)) return true;
      return new RegExp('^' + subj + ' (?:' + (aux === 'did' ? F.base + '|' + F.s : F.past + '|' + F.s) + ')\\b').test(rest);
    });
    return bad ? 'wrong' : 'other';
  }
  function yesNo(node, ctx) {
    var pol = polarity(node, ctx);
    if (!pol) return unsure(node, ctx);
    var tgt = C.modelOf(node, pol);
    if (ctx.hindi) {
      return base('hindi', ctx, { pol: pol, target: tgt, tutorEn: 'In English you can say:',
        tutorHi: '‘' + tgt.hi.replace('।', '') + '’ को अंग्रेज़ी में ‘' + tgt.text.replace('.', '') + '’ कहते हैं। ' + ynHi(node) });
    }
    var j = judgeYesNo(node, ctx, pol);
    if (j === 'right') return base('correct', ctx, { pol: pol, target: tgt, tutorEn: RIGHT, tutorHi: PRAISE_HI.yesno });
    if (j === 'wrong') return base('fix', ctx, { pol: pol, target: tgt, tutorEn: WRONG + 'Answer with “' + shortAnswer(node, pol) + '”', tutorHi: ynHi(node) });
    if (j === 'short') return base('fragment', ctx, { pol: pol, target: tgt, tutorEn: 'Good! Let’s say the full answer:', tutorHi: 'पूरा जवाब बोलिए। ' + ynHi(node) });
    return base('model', ctx, { pol: pol, target: tgt, tutorEn: MODEL_EN, tutorHi: MODEL_HI });
  }

  // ---- everything else ----
  function analyze(node, raw) {
    var text = String(raw == null ? '' : raw).trim();
    var ctx = { text: text, en: normEn(text), nh: normHi(text) };
    if (!text) return base('empty', ctx, {});
    ctx.hindi = DEVANAGARI.test(text) || ROMAN_HI.test(ctx.en);
    if (node.tense === 'yesno') return yesNo(node, ctx);

    var slot = findSlot(node, ctx.en, ctx.nh), t = node.tense;
    var tgt = C.modelOf(node, slot || C.defaultSlot(node));
    var note = slot ? oneSlotNote(node, ctx, slot) : exampleNote(node, slot);
    var F0 = C.forms(node.verbs[0] || 'be');

    if (ctx.hindi) {
      if ((t === 'past' || t === 'present') && HI_FUTURE.test(ctx.nh)) return unsure(node, ctx, MISMATCH.past);
      if (!slot) return unsure(node, ctx);
      return base('hindi', ctx, { slot: slot, target: tgt, noteEn: note, tutorEn: 'In English you can say:',
        tutorHi: '‘' + tgt.hi.replace('।', '') + '’ को अंग्रेज़ी में ‘' + tgt.text.replace('.', '') + '’ कहते हैं। ' + tipFor(node, F0, tgt.text) });
    }
    var c = core(ctx.en, t);
    if (sentenceOk(node, c, ctx.en)) {
      var said = ctx.text.replace(/[.!?]+$/, '');
      if (!slot) tgt = { text: said.charAt(0).toUpperCase() + said.slice(1) + '.', hi: '', clip: null };
      return base('correct', ctx, { slot: slot, target: tgt, tutorEn: RIGHT, tutorHi: PRAISE_HI[t] });
    }
    if (t === 'past' && /\b(tomorrow|will|next)\b/.test(ctx.en)) return unsure(node, ctx, MISMATCH.past);
    if (t === 'future' && /\b(yesterday|ago)\b|\blast (?:night|week|month|year|sunday)\b/.test(ctx.en)) return unsure(node, ctx, MISMATCH.future);

    var F = wrongVerb(node, c);
    if (F) {
      var tip = tipFor(node, F, tgt.text);
      var say = t === 'past' ? F.past : t === 'future' ? 'will ' + F.base : node.third ? F.s : F.base;
      return base('fix', ctx, { slot: slot, target: tgt, noteEn: note, tutorEn: WRONG + (tip ? 'One thing to change: say ‘' + say + '’.' : 'Listen to how we say it.'), tutorHi: tip || tenseLine(node, F) });
    }
    var art = missingArticle(node, c, slot);
    if (art) {
      var w = art.split(' ')[0];
      return base('fix', ctx, { slot: slot, target: tgt, noteEn: note, tutorEn: WRONG + 'One thing to add: say ‘' + art + '’.', tutorHi: '‘' + art.slice(w.length + 1) + '’ से पहले ‘' + w + '’ लगाइए।' });
    }
    if (slot) {
      if (isFragment(node, c, slot)) return base('fragment', ctx, { slot: slot, target: tgt, noteEn: note, tutorEn: 'Good! Let’s say the full sentence:', tutorHi: 'पूरा वाक्य बोलिए।' });
      return base('model', ctx, { slot: slot, target: tgt, noteEn: note, tutorEn: MODEL_EN, tutorHi: MODEL_HI });
    }
    return unsure(node, ctx);
  }

  // Did her second attempt match? Natural variations pass when the meaning and grammar are right.
  function checkRepeat(node, raw) {
    var r = analyze(node, raw);
    if (r.status === 'correct') return { ok: true };
    return { ok: false, reason: r.status === 'hindi' ? 'hindi' : r.status };
  }

  // Her next question depends on what she said.
  function nextNodeId(node, result) {
    var key = node.tense === 'yesno' ? result.pol : (result.slot && result.slot.id);
    if (!key && node.open) return node.open;          // e.g. "I watched TV": do not ask who she went with
    return (key && node.next[key]) || node.next._;
  }

  return { analyze: analyze, checkRepeat: checkRepeat, nextNodeId: nextNodeId, normEn: normEn, normHi: normHi, OK: OK, YN: YN, NP: NP };
});
