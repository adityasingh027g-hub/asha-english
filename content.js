/* Content for Everyday English: vocabulary, verbs, conversation nodes, topics, tutor lines.
   Works in the browser (window.EE_CONTENT) and in Node (tests, audio build).
   A "node" is one question Asha asks. Her next question depends on what she says (node.next),
   and she reacts to the exact word she heard (reactionFor). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EE_CONTENT = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  // ---------- vocabulary ----------
  // alias: English / romanised-Hindi regex sources. hi: Devanagari substrings to listen for.
  // hid: Hindi shown in model sentences. hob: Hindi with a postposition (oblique). g: m | f | mp | fp.
  function W(id, en, hid, g, alias, hi, extra) {
    var o = { id: id, en: en, hid: hid, g: g || 'm', alias: alias, hi: hi };
    if (extra) for (var k in extra) o[k] = extra[k];
    return o;
  }
  var VOCAB = {
    place: [
      W('market', 'the market', 'बाज़ार', 'm', ['market', 'bazaar', 'bazar', 'baazar', 'mandi'], ['बाजार', 'मार्केट', 'मंडी']),
      W('temple', 'the temple', 'मंदिर', 'm', ['temple', 'mandir'], ['मंदिर']),
      W('park', 'the park', 'पार्क', 'm', ['park'], ['पार्क']),
      W('garden', 'the garden', 'बगीचे', 'm', ['garden'], ['बगीचा', 'बगीचे']),
      W('shop', 'the shop', 'दुकान', 'f', ['shop', 'store'], ['दुकान']),
      W('school', 'the school', 'स्कूल', 'm', ['school'], ['स्कूल']),
      W('hospital', 'the hospital', 'अस्पताल', 'm', ['hospital'], ['अस्पताल', 'हॉस्पिटल']),
      W('bank', 'the bank', 'बैंक', 'm', ['bank'], ['बैंक']),
      W('station', 'the station', 'स्टेशन', 'm', ['station'], ['स्टेशन']),
      W('postoffice', 'the post office', 'डाकघर', 'm', ['post office'], ['डाकघर', 'पोस्ट ऑफिस', 'पोस्ट ऑफ़िस']),
      W('relative', 'my relative’s house', 'रिश्तेदार के घर', 'm', ['relatives?', 'relative’s house'], ['रिश्तेदार']),
      W('doctor', 'the doctor', 'डॉक्टर के पास', 'm', ['doctor', 'clinic'], ['डॉक्टर', 'क्लिनिक'])
    ],
    food: [
      W('milk', 'milk', 'दूध', 'm', ['milk', 'doodh', 'dudh'], ['दूध']),
      W('vegetables', 'vegetables', 'सब्ज़ियाँ', 'fp', ['vegetables?', 'veggies', 'veg', 'sabzi', 'sabji'], ['सब्ज']),
      W('fruit', 'fruit', 'फल', 'm', ['fruits?', 'phal'], ['फल']),
      W('rice', 'rice', 'चावल', 'm', ['rice', 'chawal'], ['चावल']),
      W('bread', 'bread', 'ब्रेड', 'f', ['bread'], ['ब्रेड', 'डबल रोटी']),
      W('sugar', 'sugar', 'चीनी', 'f', ['sugar', 'cheeni', 'chini'], ['चीनी']),
      W('tea', 'tea', 'चाय', 'f', ['tea', 'chai'], ['चाय']),
      W('onions', 'onions', 'प्याज़', 'm', ['onions?', 'pyaz', 'pyaaz'], ['प्याज']),
      W('tomatoes', 'tomatoes', 'टमाटर', 'm', ['tomato(?:es)?', 'tamatar'], ['टमाटर']),
      W('potatoes', 'potatoes', 'आलू', 'mp', ['potato(?:es)?', 'aloo', 'alu'], ['आलू']),
      W('apples', 'apples', 'सेब', 'mp', ['apples?', 'seb'], ['सेब']),
      W('bananas', 'bananas', 'केले', 'mp', ['bananas?', 'kela'], ['केल']),
      W('flour', 'flour', 'आटा', 'm', ['flour', 'atta', 'aata'], ['आटा']),
      W('dal', 'dal', 'दाल', 'f', ['dal', 'daal', 'lentils?'], ['दाल']),
      W('eggs', 'eggs', 'अंडे', 'mp', ['eggs?', 'anda', 'ande'], ['अंडे', 'अंडा']),
      W('oil', 'oil', 'तेल', 'm', ['oil', 'tel'], ['तेल']),
      W('salt', 'salt', 'नमक', 'm', ['salt', 'namak'], ['नमक']),
      W('spinach', 'spinach', 'पालक', 'f', ['spinach', 'palak'], ['पालक']),
      W('cauliflower', 'cauliflower', 'फूलगोभी', 'f', ['cauliflower', 'gobhi'], ['गोभी']),
      W('peas', 'peas', 'मटर', 'm', ['peas', 'matar'], ['मटर']),
      W('carrots', 'carrots', 'गाजर', 'f', ['carrots?', 'gajar'], ['गाजर']),
      W('cucumber', 'cucumber', 'खीरा', 'm', ['cucumbers?', 'kheera'], ['खीरा']),
      W('garlic', 'garlic', 'लहसुन', 'm', ['garlic', 'lahsun'], ['लहसुन']),
      W('ginger', 'ginger', 'अदरक', 'm', ['ginger', 'adrak'], ['अदरक']),
      W('lemons', 'lemons', 'नींबू', 'mp', ['lemons?', 'nimbu'], ['नींबू']),
      W('curd', 'curd', 'दही', 'm', ['curd', 'yogurt', 'dahi'], ['दही']),
      W('butter', 'butter', 'मक्खन', 'm', ['butter', 'makkhan'], ['मक्खन']),
      W('ghee', 'ghee', 'घी', 'm', ['ghee'], ['घी']),
      W('paneer', 'paneer', 'पनीर', 'm', ['paneer'], ['पनीर']),
      W('biscuits', 'biscuits', 'बिस्कुट', 'mp', ['biscuits?'], ['बिस्कुट']),
      W('nuts', 'nuts', 'मेवे', 'mp', ['nuts', 'dry fruits?'], ['मेवे', 'मेवा']),
      W('mangoes', 'mangoes', 'आम', 'mp', ['mangoes', 'mango', 'aam'], ['आम']),
      W('oranges', 'oranges', 'संतरे', 'mp', ['oranges?', 'santra'], ['संतर']),
      W('grapes', 'grapes', 'अंगूर', 'mp', ['grapes?', 'angoor'], ['अंगूर']),
      W('chillies', 'chillies', 'मिर्च', 'fp', ['chill(?:i|y|ies|is)', 'mirch'], ['मिर्च']),
      W('coriander', 'coriander', 'धनिया', 'm', ['coriander', 'dhaniya'], ['धनिया']),
      W('brinjal', 'brinjal', 'बैंगन', 'm', ['brinjal', 'eggplant', 'baingan'], ['बैंगन']),
      W('cabbage', 'cabbage', 'पत्तागोभी', 'f', ['cabbage', 'patta gobhi'], ['पत्तागोभी', 'पत्ता गोभी']),
      W('guava', 'guavas', 'अमरूद', 'mp', ['guavas?', 'amrood'], ['अमरूद']),
      W('pomegranate', 'pomegranates', 'अनार', 'mp', ['pomegranates?', 'anar'], ['अनार']),
      W('okra', 'okra', 'भिंडी', 'f', ['okra', 'ladyfinger', 'bhindi'], ['भिंडी']),
      W('radish', 'radish', 'मूली', 'f', ['radish', 'mooli'], ['मूली']),
      W('jaggery', 'jaggery', 'गुड़', 'm', ['jaggery', 'gur'], ['गुड़'])
    ],
    dish: [
      W('rice', 'rice', 'चावल', 'm', ['rice', 'chawal'], ['चावल']),
      W('dal', 'dal', 'दाल', 'f', ['dal', 'daal', 'lentils?'], ['दाल']),
      W('roti', 'roti', 'रोटी', 'f', ['rotis?', 'chapati', 'chapatis?', 'phulka'], ['रोटी', 'चपाती']),
      W('sabzi', 'sabzi', 'सब्ज़ी', 'f', ['sabzi', 'sabji', 'vegetable curry'], ['सब्जी']),
      W('khichdi', 'khichdi', 'खिचड़ी', 'f', ['khichdi', 'khichri'], ['खिचडी']),
      W('rajma', 'rajma', 'राजमा', 'm', ['rajma'], ['राजमा']),
      W('paratha', 'paratha', 'पराठा', 'm', ['parathas?', 'paratha'], ['पराठा', 'परांठा']),
      W('poha', 'poha', 'पोहा', 'm', ['poha'], ['पोहा']),
      W('kheer', 'kheer', 'खीर', 'f', ['kheer'], ['खीर']),
      W('pulao', 'pulao', 'पुलाव', 'm', ['pulao', 'pulav'], ['पुलाव']),
      W('idli', 'idli', 'इडली', 'f', ['idli', 'idlis'], ['इडली']),
      W('dosa', 'dosa', 'डोसा', 'm', ['dosa', 'dosas'], ['डोसा'])
    ],
    bfast: [
      W('poha', 'poha', 'पोहा', 'm', ['poha'], ['पोहा']),
      W('paratha', 'paratha', 'पराठा', 'm', ['parathas?', 'paratha'], ['पराठा', 'परांठा']),
      W('idli', 'idli', 'इडली', 'f', ['idli', 'idlis'], ['इडली']),
      W('upma', 'upma', 'उपमा', 'm', ['upma'], ['उपमा']),
      W('dosa', 'dosa', 'डोसा', 'm', ['dosa', 'dosas'], ['डोसा']),
      W('bread', 'bread', 'ब्रेड', 'f', ['bread', 'toast'], ['ब्रेड', 'डबल रोटी']),
      W('eggs', 'eggs', 'अंडे', 'mp', ['eggs?', 'anda', 'ande'], ['अंडे', 'अंडा']),
      W('fruit', 'fruit', 'फल', 'mp', ['fruits?', 'phal'], ['फल'])
    ],
    drink: [
      W('lemonwater', 'lemon water', 'नींबू पानी', 'm', ['lemon water', 'nimbu pani'], ['नींबू पानी', 'नींबू']),
      W('tea', 'tea', 'चाय', 'f', ['tea', 'chai'], ['चाय']),
      W('coffee', 'coffee', 'कॉफ़ी', 'f', ['coffee'], ['कॉफी', 'कॉफ़ी']),
      W('milk', 'milk', 'दूध', 'm', ['milk', 'doodh', 'dudh'], ['दूध']),
      W('water', 'water', 'पानी', 'm', ['water', 'paani', 'pani'], ['पानी'])
    ],
    person: [
      W('mil', 'mother-in-law', 'मेरी सास', 'f', ['mother in law', 'saas'], ['सास'], { hob: 'अपनी सास' }),
      W('fil', 'father-in-law', 'मेरे ससुर', 'm', ['father in law', 'sasur'], ['ससुर'], { hob: 'अपने ससुर' }),
      W('dil', 'daughter-in-law', 'मेरी बहू', 'f', ['daughter in law', 'bahu'], ['बहू', 'बहु'], { hob: 'अपनी बहू' }),
      W('husband', 'husband', 'मेरे पति', 'm', ['husband', 'pati'], ['पति'], { hob: 'अपने पति' }),
      W('son', 'son', 'मेरा बेटा', 'm', ['son', 'beta'], ['बेटा', 'बेटे'], { hob: 'अपने बेटे' }),
      W('daughter', 'daughter', 'मेरी बेटी', 'f', ['daughter', 'beti'], ['बेटी'], { hob: 'अपनी बेटी' }),
      W('grandson', 'grandson', 'मेरा पोता', 'm', ['grandson', 'pota', 'nati'], ['पोता', 'पोते', 'नाती'], { hob: 'अपने पोते' }),
      W('granddaughter', 'granddaughter', 'मेरी पोती', 'f', ['granddaughter', 'poti'], ['पोती', 'नातिन'], { hob: 'अपनी पोती' }),
      W('mother', 'mother', 'मेरी माँ', 'f', ['mother', 'mom', 'mummy', 'maa'], ['माँ', 'मां'], { hob: 'अपनी माँ' }),
      W('father', 'father', 'मेरे पिता', 'm', ['father', 'dad', 'papa'], ['पिता'], { hob: 'अपने पिता' }),
      W('sister', 'sister', 'मेरी बहन', 'f', ['sister', 'behen', 'bahen', 'didi'], ['बहन', 'दीदी'], { hob: 'अपनी बहन' }),
      W('brother', 'brother', 'मेरा भाई', 'm', ['brother', 'bhai'], ['भाई'], { hob: 'अपने भाई' }),
      W('friend', 'friend', 'मेरी सहेली', 'f', ['friend', 'saheli', 'dost'], ['सहेली', 'दोस्त', 'मित्र'], { hob: 'अपनी सहेली' }),
      W('neighbour', 'neighbour', 'मेरी पड़ोसन', 'f', ['neighbou?rs?', 'padosi', 'padosan'], ['पड़ोसी', 'पड़ोसन'], { hob: 'अपनी पड़ोसन' })
    ],
    time: [
      W('five', 'five', 'पाँच', 'm', ['5', 'five', 'paanch'], ['पांच', 'पाँच', '5']),
      W('six', 'six', 'छह', 'm', ['6', 'six', 'chhe', 'chah'], ['छह', 'छः', 'छ:', '6']),
      W('seven', 'seven', 'सात', 'm', ['7', 'seven', 'saat'], ['सात', '7']),
      W('eight', 'eight', 'आठ', 'm', ['8', 'eight', 'aath'], ['आठ', '8']),
      W('nine', 'nine', 'नौ', 'm', ['9', 'nine', 'nau'], ['नौ', '9']),
      W('ten', 'ten', 'दस', 'm', ['10', 'ten', 'das'], ['दस', '10'])
    ],
    feeling: [
      W('fine', 'fine', 'ठीक', 'm', ['fine', 'good', 'well', 'okay', 'ok', 'theek'], ['ठीक', 'अच्छ'],
        { rx: 'I am glad you feel fine.', rxHi: 'अच्छा लगा कि आप ठीक हैं।' }),
      W('tired', 'tired', 'थकी हुई', 'm', ['tired', 'thaka', 'thaki'], ['थक'],
        { rx: 'Oh, you feel tired. Please rest.', rxHi: 'अरे, आप थकी हैं। थोड़ा आराम कीजिए।' }),
      W('weak', 'weak', 'कमज़ोर', 'm', ['weak', 'kamzor'], ['कमजोर'],
        { rx: 'Oh, you feel weak. Please take care.', rxHi: 'अरे, आप कमज़ोर महसूस कर रही हैं। अपना ध्यान रखिए।' }),
      W('happy', 'happy', 'खुश', 'm', ['happy', 'khush'], ['खुश'],
        { rx: 'I am happy to hear that!', rxHi: 'सुनकर बहुत अच्छा लगा!' })
    ],
    chore: [
      W('clean', 'clean the house', 'घर', 'm', ['clean', 'cleaned', 'cleaning', 'house', 'safai'], ['साफ', 'सफाई'],
        { past: 'cleaned the house', hp: 'मैंने घर साफ़ किया।', hf: 'मैं घर साफ़ करूँगी।' }),
      W('wash', 'wash the clothes', 'कपड़े', 'mp', ['wash', 'washed', 'washing', 'clothes', 'laundry'], ['कपड', 'धो'],
        { past: 'washed the clothes', hp: 'मैंने कपड़े धोए।', hf: 'मैं कपड़े धोऊँगी।' }),
      W('cook', 'cook the food', 'खाना', 'm', ['cook', 'cooked', 'cooking', 'food', 'lunch', 'dinner'], ['खाना', 'बनाया', 'पकाया'],
        { past: 'cooked the food', hp: 'मैंने खाना बनाया।', hf: 'मैं खाना बनाऊँगी।' }),
      W('tv', 'watch TV', 'टीवी', 'm', ['tv', 'television', 'serials?', 'watch', 'watched'], ['टीवी', 'सीरियल'],
        { past: 'watched TV', hp: 'मैंने टीवी देखा।', hf: 'मैं टीवी देखूँगी।' }),
      W('walk', 'go for a walk', 'सैर', 'f', ['walk', 'walked', 'walking'], ['सैर', 'टहल'],
        { past: 'went for a walk', hp: 'मैं सैर के लिए गई।', hf: 'मैं सैर के लिए जाऊँगी।' }),
      W('pray', 'pray', 'पूजा', 'f', ['pray', 'prayed', 'puja', 'worship'], ['पूजा', 'प्रार्थना'],
        { past: 'prayed', hp: 'मैंने पूजा की।', hf: 'मैं पूजा करूँगी।' })
    ],
    festival: [
      W('diwali', 'Diwali', 'दिवाली', 'f', ['diwali', 'deepavali'], ['दिवाली', 'दीवाली', 'दीपावली']),
      W('holi', 'Holi', 'होली', 'f', ['holi'], ['होली']),
      W('eid', 'Eid', 'ईद', 'f', ['eid'], ['ईद']),
      W('christmas', 'Christmas', 'क्रिसमस', 'm', ['christmas'], ['क्रिसमस', 'बड़ा दिन']),
      W('rakhi', 'Raksha Bandhan', 'रक्षाबंधन', 'm', ['raksha bandhan', 'rakhi'], ['राखी', 'रक्षाबंधन', 'रक्षा बंधन']),
      W('navratri', 'Navratri', 'नवरात्रि', 'f', ['navratri', 'navratra'], ['नवरात्रि', 'नवरात्र']),
      W('dussehra', 'Dussehra', 'दशहरा', 'm', ['dussehra', 'dasara'], ['दशहरा']),
      W('ganesh', 'Ganesh Chaturthi', 'गणेश चतुर्थी', 'f', ['ganesh chaturthi', 'ganesh', 'ganpati'], ['गणेश', 'गणपति'])
    ],
    cloth: [
      W('saree', 'a saree', 'साड़ी', 'f', ['sarees?', 'saree', 'sari'], ['साड़ी']),
      W('kurta', 'a kurta', 'कुर्ता', 'm', ['kurtas?', 'kurta'], ['कुर्ता']),
      W('salwar', 'a salwar suit', 'सलवार सूट', 'm', ['salwar suit', 'salwar', 'suit'], ['सलवार', 'सूट']),
      W('lehenga', 'a lehenga', 'लहंगा', 'm', ['lehenga'], ['लहंगा']),
      W('newclothes', 'new clothes', 'नए कपड़े', 'mp', ['new clothes', 'clothes'], ['नए कपड', 'कपड़े'])
    ],
    vehicle: [
      W('bus', 'bus', 'बस', 'f', ['bus'], ['बस']),
      W('auto', 'auto', 'ऑटो', 'm', ['auto', 'rickshaw', 'auto rickshaw'], ['ऑटो', 'रिक्शा']),
      W('taxi', 'taxi', 'टैक्सी', 'f', ['taxi', 'cab'], ['टैक्सी']),
      W('train', 'train', 'ट्रेन', 'f', ['train'], ['ट्रेन', 'रेल']),
      W('car', 'car', 'कार', 'f', ['car'], ['कार', 'गाड़ी'])
    ],
    city: [
      W('delhi', 'Delhi', 'दिल्ली', 'f', ['delhi', 'dilli'], ['दिल्ली']),
      W('mumbai', 'Mumbai', 'मुंबई', 'f', ['mumbai', 'bombay'], ['मुंबई', 'मुम्बई']),
      W('jaipur', 'Jaipur', 'जयपुर', 'm', ['jaipur'], ['जयपुर']),
      W('agra', 'Agra', 'आगरा', 'm', ['agra'], ['आगरा']),
      W('varanasi', 'Varanasi', 'वाराणसी', 'm', ['varanasi', 'banaras', 'kashi'], ['वाराणसी', 'बनारस', 'काशी']),
      W('haridwar', 'Haridwar', 'हरिद्वार', 'm', ['haridwar'], ['हरिद्वार']),
      W('kolkata', 'Kolkata', 'कोलकाता', 'm', ['kolkata', 'calcutta'], ['कोलकाता', 'कलकत्ता']),
      W('chennai', 'Chennai', 'चेन्नई', 'm', ['chennai', 'madras'], ['चेन्नई', 'मद्रास'])
    ],
    weather: [
      W('hot', 'hot', 'गर्मी', 'f', ['hot', 'warm', 'garmi'], ['गर्म', 'गरम'],
        { hp: 'आज गर्मी है।', rx: 'Yes, it is hot. Drink plenty of water.', rxHi: 'हाँ, गर्मी है। खूब पानी पीजिए।' }),
      W('cold', 'cold', 'ठंड', 'f', ['cold', 'cool', 'thand', 'thanda'], ['ठंड', 'ठण्ड', 'ठंडा'],
        { hp: 'आज ठंड है।', rx: 'Yes, it is cold. Stay warm.', rxHi: 'हाँ, ठंड है। गर्म रहिए।' }),
      W('rainy', 'rainy', 'बारिश', 'f', ['rainy', 'raining', 'rain', 'barish', 'baarish'], ['बारिश', 'बरसात'],
        { hp: 'आज बारिश हो रही है।', rx: 'Oh, the rain. Nice and cool.', rxHi: 'अरे वाह, बारिश! ठंडक हो गई।' }),
      W('sunny', 'sunny', 'धूप', 'f', ['sunny', 'sun', 'dhoop'], ['धूप'],
        { hp: 'आज धूप है।', rx: 'A sunny day. Lovely.', rxHi: 'धूप वाला दिन। बहुत अच्छा।' }),
      W('cloudy', 'cloudy', 'बादल', 'm', ['cloudy', 'clouds?', 'badal'], ['बादल'],
        { hp: 'आज बादल छाए हैं।', rx: 'A cloudy day. Pleasant.', rxHi: 'बादलों वाला दिन। सुहावना।' })
    ]
  };
  Object.keys(VOCAB).forEach(function (t) { VOCAB[t].forEach(function (e) { e.type = t; }); });
  function slotById(type, id) { var a = VOCAB[type]; for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }

  // ---------- verbs: hi = Hindi meaning; past/s/ing only where irregular ----------
  var VERBS = {
    go: { past: 'went', s: 'goes', hi: 'जाना' }, buy: { past: 'bought', hi: 'खरीदना' }, eat: { past: 'ate', hi: 'खाना' },
    drink: { past: 'drank', hi: 'पीना' }, cook: { hi: 'पकाना' }, make: { past: 'made', hi: 'बनाना' }, talk: { hi: 'बात करना' },
    speak: { past: 'spoke', hi: 'बोलना' }, call: { hi: 'फ़ोन करना' }, meet: { past: 'met', hi: 'मिलना' }, see: { past: 'saw', hi: 'देखना' },
    come: { past: 'came', hi: 'आना' }, take: { past: 'took', hi: 'लेना' }, feel: { past: 'felt', hi: 'महसूस करना' },
    wake: { past: 'woke', hi: 'उठना' }, get: { past: 'got', hi: 'उठना/पाना' }, live: { hi: 'रहना' }, like: { hi: 'पसंद करना' },
    love: { hi: 'बहुत पसंद करना' }, visit: { hi: 'जाना/मिलने जाना' }, watch: { hi: 'देखना' }, pray: { hi: 'पूजा करना' },
    clean: { hi: 'साफ़ करना' }, wash: { hi: 'धोना' }, sleep: { past: 'slept', hi: 'सोना' }, have: { past: 'had', s: 'has', hi: 'पीना/खाना' },
    stay: { hi: 'रहना' }, help: { hi: 'मदद करना' }, want: { hi: 'चाहना' }, wear: { past: 'wore', hi: 'पहनना' },
    use: { hi: 'इस्तेमाल करना' }, travel: { hi: 'सफ़र करना' }
  };
  function forms(b) {
    var v = VERBS[b] || {};
    return {
      base: b, irregular: !!v.past,
      past: v.past || (/e$/.test(b) ? b + 'd' : b + 'ed'),
      s: v.s || (/(o|s|sh|ch|x)$/.test(b) ? b + 'es' : b + 's'),
      ing: v.ing || (/e$/.test(b) && !/ee$/.test(b) ? b.slice(0, -1) + 'ing' : b + 'ing'),
      hi: v.hi || b
    };
  }

  // ---------- helpers for Hindi agreement ----------
  function agr(s, m, f, mp, fp) { return ({ m: m, f: f, mp: mp, fp: fp })[s.g] || m; }
  function eat(s) { return agr(s, 'खाया', 'खाई', 'खाए', 'खाईं'); }
  function buy(s) { return agr(s, 'खरीदा', 'खरीदी', 'खरीदे', 'खरीदीं'); }
  function made(s) { return agr(s, 'बनाया', 'बनाई', 'बनाए', 'बनाईं'); }
  function wore(s) { return agr(s, 'पहना', 'पहनी', 'पहने', 'पहनीं'); }
  function all(type, target, rest) { var m = { _: rest }; VOCAB[type].forEach(function (e) { m[e.id] = target; }); return m; }
  function some(ids, target, rest) { var m = { _: rest }; ids.forEach(function (i) { m[i] = target; }); return m; }
  var YES = { en: 'Yes, I do.', hi: 'हाँ, मुझे पसंद है।' }, NO = { en: 'No, I do not.', hi: 'नहीं, मुझे पसंद नहीं है।' };
  var YES_DID_PRAY = { en: 'Yes, I did.', hi: 'हाँ, मैंने पूजा की।' }, NO_DID_PRAY = { en: 'No, I did not.', hi: 'नहीं, मैंने पूजा नहीं की।' };
  var PERSONS_PLACES = ['temple', 'park', 'garden', 'market'];

  // ---------- conversation nodes ----------
  // tense: past | future | present | yesno.  verbs: verbs she may use.  slot: vocabulary to listen for.
  // next: slot id | 'yes'|'no' -> node id; '_' = default; 'END' ends the topic.
  var NODES = {
    // ===== At the market =====
    mk1: { topic: 'market', ask: { en: 'What did you do yesterday?', hi: 'कल आपने क्या किया?' }, tense: 'past', verbs: ['go'],
      slot: 'place', slotIds: ['market', 'temple', 'park', 'garden', 'shop', 'school', 'hospital', 'bank', 'station', 'postoffice', 'relative'], def: 'market',
      model: { en: 'I went to {s} yesterday.', hi: function (s) { return 'मैं कल ' + s.hid + ' गई।'; } },
      next: { market: 'mk2', shop: 'mk2', temple: 'mk1t', park: 'mk1p', garden: 'mk1p', school: 'mk1p', hospital: 'mk1p', bank: 'mk1p', station: 'mk1p', postoffice: 'mk1p', _: 'mk1b' } },
    mk1t: { topic: 'market', ask: { en: 'Did you pray there?', hi: 'क्या आपने वहाँ पूजा की?' }, tense: 'yesno', aux: 'did', verbs: ['pray'],
      models: { yes: YES_DID_PRAY, no: NO_DID_PRAY }, next: { _: 'mk2' } },
    mk1p: { topic: 'market', ask: { en: 'Who did you meet there?', hi: 'आप वहाँ किससे मिलीं?' }, tense: 'past', verbs: ['meet', 'see'],
      slot: 'person', def: 'friend',
      model: { en: 'I met my {s} there.', hi: function (s) { return 'मैं वहाँ ' + s.hob + ' से मिली।'; } },
      next: { _: 'mk2' } },
    mk1b: { topic: 'market', ask: { en: 'Who did you go with?', hi: 'आप किसके साथ गईं?' }, tense: 'past', verbs: ['go'],
      slot: 'person', def: 'son',
      model: { en: 'I went with my {s}.', hi: function (s) { return 'मैं ' + s.hob + ' के साथ गई।'; } },
      next: { _: 'mk2' } },
    mk2: { topic: 'market', ask: { en: 'What did you buy at the market this week?', hi: 'इस हफ़्ते आपने बाज़ार से क्या खरीदा?' }, tense: 'past', verbs: ['buy'],
      slot: 'food', def: 'milk',
      model: { en: 'I bought {s}.', hi: function (s) { return 'मैंने ' + s.hid + ' ' + buy(s) + '।'; } },
      next: all('food', 'mk2e', 'mk3') },
    mk2e: { topic: 'market', ask: { en: 'What will you make with {s}?', hi: function (s) { return 'आप ' + s.hid + ' से क्या बनाएँगी?'; } },
      echo: 'food', tense: 'future', verbs: ['make', 'cook'], slot: 'dish', def: 'rice',
      model: { en: 'I will make {s}.', hi: function (s) { return 'मैं ' + s.hid + ' बनाऊँगी।'; } },
      next: { _: 'mk3' } },
    mk3: { topic: 'market', ask: { en: 'What will you buy tomorrow?', hi: 'आप कल क्या खरीदेंगी?' }, tense: 'future', verbs: ['buy'],
      slot: 'food', def: 'vegetables',
      model: { en: 'I will buy {s} tomorrow.', hi: function (s) { return 'मैं कल ' + s.hid + ' खरीदूँगी।'; } },
      next: { _: 'mk4' } },
    mk4: { topic: 'market', ask: { en: 'Do you like going to the market?', hi: 'क्या आपको बाज़ार जाना पसंद है?' }, tense: 'yesno', aux: 'do', verbs: ['like'],
      models: { yes: YES, no: NO }, next: { _: 'END' } },

    // ===== My morning =====
    mo1: { topic: 'morning', ask: { en: 'What time do you wake up?', hi: 'आप सुबह कितने बजे उठती हैं?' }, tense: 'present', verbs: ['wake', 'get'],
      slot: 'time', def: 'six',
      model: { en: 'I wake up at {s}.', hi: function (s) { return 'मैं ' + s.hid + ' बजे उठती हूँ।'; } },
      next: { _: 'mo2' } },
    mo2: { topic: 'morning', ask: { en: 'What do you drink in the morning?', hi: 'आप सुबह क्या पीती हैं?' }, tense: 'present', verbs: ['drink', 'have'],
      slot: 'drink', def: 'tea',
      model: { en: 'I drink {s} in the morning.', hi: function (s) { return 'मैं सुबह ' + s.hid + ' पीती हूँ।'; } },
      next: { tea: 'mo2c', coffee: 'mo2c', _: 'mo3' } },
    mo2c: { topic: 'morning', ask: { en: 'Do you drink {s} with sugar?', hi: function (s) { return 'क्या आप ' + s.hid + ' चीनी के साथ पीती हैं?'; } },
      echo: 'drink', echoIds: ['tea', 'coffee'], tense: 'yesno', aux: 'do', verbs: ['drink'],
      models: { yes: { en: 'Yes, I do.', hi: 'हाँ, मैं पीती हूँ।' }, no: { en: 'No, I do not.', hi: 'नहीं, मैं नहीं पीती।' } },
      next: { _: 'mo3' } },
    mo3: { topic: 'morning', ask: { en: 'What did you eat for breakfast today?', hi: 'आज आपने नाश्ते में क्या खाया?' }, tense: 'past', verbs: ['eat'],
      slot: 'bfast', def: 'poha',
      model: { en: 'I ate {s} for breakfast.', hi: function (s) { return 'मैंने नाश्ते में ' + s.hid + ' ' + eat(s) + '।'; } },
      next: all('bfast', 'mo3e', 'mo4') },
    mo3e: { topic: 'morning', ask: { en: 'Do you like {s}?', hi: function (s) { return 'क्या आपको ' + s.hid + ' पसंद है?'; } },
      echo: 'bfast', tense: 'yesno', aux: 'do', verbs: ['like'],
      models: { yes: YES, no: NO }, next: { _: 'mo4' } },
    mo4: { topic: 'morning', ask: { en: 'What will you cook for lunch?', hi: 'आप दोपहर के खाने में क्या बनाएँगी?' }, tense: 'future', verbs: ['cook', 'make'],
      slot: 'dish', def: 'dal',
      model: { en: 'I will cook {s} for lunch.', hi: function (s) { return 'मैं दोपहर के खाने में ' + s.hid + ' बनाऊँगी।'; } },
      next: { _: 'mo5' } },
    mo5: { topic: 'morning', ask: { en: 'Do you like cooking?', hi: 'क्या आपको खाना बनाना पसंद है?' }, tense: 'yesno', aux: 'do', verbs: ['like', 'cook'],
      models: { yes: YES, no: NO }, next: { _: 'END' } },

    // ===== My family =====
    fa1: { topic: 'family', ask: { en: 'Who do you live with?', hi: 'आप किसके साथ रहती हैं?' }, tense: 'present', verbs: ['live', 'stay'],
      slot: 'person', def: 'husband',
      model: { en: 'I live with my {s}.', hi: function (s) { return 'मैं ' + s.hob + ' के साथ रहती हूँ।'; } },
      next: { _: 'fa2' } },
    fa2: { topic: 'family', ask: { en: 'Who did you talk to yesterday?', hi: 'कल आपने किससे बात की?' }, tense: 'past', verbs: ['talk', 'speak', 'call'],
      slot: 'person', def: 'daughter',
      model: { en: 'I talked to my {s} yesterday.', hi: function (s) { return 'मैंने कल ' + s.hob + ' से बात की।'; } },
      next: all('person', 'fa3', 'fa4') },
    fa3: { topic: 'family', ask: { en: 'Do you talk to your {s} every day?', hi: function (s) { return 'क्या आप रोज़ ' + s.hob + ' से बात करती हैं?'; } },
      echo: 'person', tense: 'yesno', aux: 'do', verbs: ['talk', 'speak', 'call'],
      models: { yes: { en: 'Yes, I do.', hi: 'हाँ, मैं रोज़ बात करती हूँ।' }, no: { en: 'No, I do not.', hi: 'नहीं, मैं रोज़ बात नहीं करती।' } },
      next: { _: 'fa4' } },
    fa4: { topic: 'family', ask: { en: 'Who will you meet this week?', hi: 'इस हफ़्ते आप किससे मिलेंगी?' }, tense: 'future', verbs: ['meet', 'see', 'visit'],
      slot: 'person', def: 'friend',
      model: { en: 'I will meet my {s} this week.', hi: function (s) { return 'मैं इस हफ़्ते ' + s.hob + ' से मिलूँगी।'; } },
      next: { _: 'fa5' } },
    fa5: { topic: 'family', ask: { en: 'Where will you go together?', hi: 'आप साथ में कहाँ जाएँगी?' }, tense: 'future', verbs: ['go'],
      slot: 'place', slotIds: PERSONS_PLACES, def: 'park',
      model: { en: 'We will go to {s} together.', hi: function (s) { return 'हम साथ ' + s.hid + ' जाएँगे।'; } },
      next: { _: 'END' } },

    // ===== My health =====
    he1: { topic: 'health', ask: { en: 'How are you feeling today?', hi: 'आज आप कैसा महसूस कर रही हैं?' }, tense: 'present', verbs: ['feel'], ingOk: true,
      okRe: '\\bi am\\b|\\bi feel\\b', slot: 'feeling', def: 'fine',
      model: { en: 'I feel {s} today.', hi: function (s) { return 'आज मैं ' + s.hid + ' महसूस कर रही हूँ।'; } },
      next: { tired: 'he1t', weak: 'he1t', _: 'he2' } },
    he1t: { topic: 'health', ask: { en: 'Did you sleep well last night?', hi: 'क्या आप कल रात अच्छी तरह सोईं?' }, tense: 'yesno', aux: 'did', verbs: ['sleep'],
      models: { yes: { en: 'Yes, I slept well.', hi: 'हाँ, मैं अच्छी तरह सोई।' }, no: { en: 'No, I did not sleep well.', hi: 'नहीं, मैं अच्छी तरह नहीं सोई।' } },
      next: { _: 'he2' } },
    he2: { topic: 'health', ask: { en: 'Did you take your medicine today?', hi: 'क्या आपने आज अपनी दवाई ली?' }, tense: 'yesno', aux: 'did', verbs: ['take'],
      models: { yes: { en: 'Yes, I took my medicine.', hi: 'हाँ, मैंने अपनी दवाई ली।' }, no: { en: 'No, I did not take my medicine.', hi: 'नहीं, मैंने अपनी दवाई नहीं ली।' } },
      next: { _: 'he3' } },
    he3: { topic: 'health', ask: { en: 'What did you eat for dinner yesterday?', hi: 'कल रात के खाने में आपने क्या खाया?' }, tense: 'past', verbs: ['eat'],
      slot: 'dish', def: 'dal',
      model: { en: 'I ate {s} for dinner.', hi: function (s) { return 'मैंने रात के खाने में ' + s.hid + ' ' + eat(s) + '।'; } },
      next: { _: 'he4' } },
    he4: { topic: 'health', ask: { en: 'Where will you go if you feel sick?', hi: 'अगर तबीयत ख़राब हो तो आप कहाँ जाएँगी?' }, tense: 'future', verbs: ['go'],
      slot: 'place', slotIds: ['doctor', 'hospital'], def: 'doctor',
      model: { en: 'I will go to {s}.', hi: function (s) { return 'मैं ' + s.hid + ' जाऊँगी।'; } },
      next: { _: 'END' } },

    // ===== My Sunday =====
    wk1: { topic: 'sunday', ask: { en: 'What did you do on Sunday?', hi: 'आपने रविवार को क्या किया?' }, tense: 'past',
      verbs: ['go', 'visit', 'cook', 'watch', 'clean', 'wash', 'meet', 'sleep', 'pray'],
      slot: 'place', slotIds: ['temple', 'park', 'garden', 'market', 'shop'], def: 'temple',
      model: { en: 'I went to {s} on Sunday.', hi: function (s) { return 'मैं रविवार को ' + s.hid + ' गई।'; } },
      next: { temple: 'wk2', _: 'wk3' } },
    wk2: { topic: 'sunday', ask: { en: 'Did you pray there?', hi: 'क्या आपने वहाँ पूजा की?' }, tense: 'yesno', aux: 'did', verbs: ['pray'],
      models: { yes: YES_DID_PRAY, no: NO_DID_PRAY }, next: { _: 'wk3' } },
    wk3: { topic: 'sunday', ask: { en: 'Who came to your house?', hi: 'आपके घर कौन आया?' }, tense: 'past', verbs: ['come'],
      slot: 'person', def: 'son',
      model: { en: 'My {s} came to my house.', hi: function (s) { return s.hid + ' मेरे घर ' + (s.g === 'm' ? 'आया' : 'आई') + '।'; } },
      next: all('person', 'wk3e', 'wk4') },
    wk3e: { topic: 'sunday', ask: { en: 'What did you cook for your {s}?', hi: function (s) { return 'आपने ' + s.hob + ' के लिए क्या बनाया?'; } },
      echo: 'person', tense: 'past', verbs: ['cook', 'make'], slot: 'dish', def: 'rice',
      model: { en: 'I cooked {s}.', hi: function (s) { return 'मैंने ' + s.hid + ' ' + made(s) + '।'; } },
      next: { _: 'wk4' } },
    wk4: { topic: 'sunday', ask: { en: 'What will you do next Sunday?', hi: 'आप अगले रविवार को क्या करेंगी?' }, tense: 'future',
      verbs: ['go', 'visit', 'cook', 'watch', 'meet'],
      slot: 'place', slotIds: ['temple', 'park', 'garden', 'market', 'shop'], def: 'park',
      model: { en: 'I will go to {s} next Sunday.', hi: function (s) { return 'मैं अगले रविवार को ' + s.hid + ' जाऊँगी।'; } },
      next: { _: 'END' } },

    // ===== At home =====
    hm1: { topic: 'home', ask: { en: 'What did you do this morning?', hi: 'आज सुबह आपने क्या किया?' }, tense: 'past',
      verbs: ['clean', 'wash', 'cook', 'watch', 'go', 'pray'], slot: 'chore', def: 'clean',
      model: { en: 'I {p} this morning.', hi: function (s) { return s.hp; } },
      next: { _: 'hm2' } },
    hm2: { topic: 'home', ask: { en: 'What will you do this evening?', hi: 'आप आज शाम को क्या करेंगी?' }, tense: 'future',
      verbs: ['clean', 'wash', 'cook', 'watch', 'go', 'pray'], slot: 'chore', def: 'tv',
      model: { en: 'I will {s} this evening.', hi: function (s) { return s.hf; } },
      next: { _: 'hm3' } },
    hm3: { topic: 'home', ask: { en: 'Do you watch TV in the evening?', hi: 'क्या आप शाम को टीवी देखती हैं?' }, tense: 'yesno', aux: 'do', verbs: ['watch'],
      models: { yes: { en: 'Yes, I do.', hi: 'हाँ, मैं देखती हूँ।' }, no: { en: 'No, I do not.', hi: 'नहीं, मैं नहीं देखती।' } },
      next: { _: 'hm4' } },
    hm4: { topic: 'home', ask: { en: 'Who helps you at home?', hi: 'घर पर आपकी मदद कौन करता है?' }, tense: 'present', verbs: ['help'], third: true,
      slot: 'person', def: 'daughter',
      model: { en: 'My {s} helps me.', hi: function (s) { return s.hid + ' मेरी मदद ' + (s.g === 'm' ? 'करते' : 'करती') + ' हैं।'; } },
      next: { _: 'END' } },

    // ===== Festivals =====
    fe1: { topic: 'festival', ask: { en: 'Which festival do you like?', hi: 'आपको कौन सा त्योहार पसंद है?' }, tense: 'present', verbs: ['like', 'love'],
      slot: 'festival', def: 'diwali',
      model: { en: 'I like {s}.', hi: function (s) { return 'मुझे ' + s.hid + ' पसंद है।'; } },
      next: all('festival', 'fe2', 'fe3') },
    fe2: { topic: 'festival', ask: { en: 'What do you cook for {s}?', hi: function (s) { return s.hid + ' पर आप क्या बनाती हैं?'; } },
      echo: 'festival', tense: 'present', verbs: ['cook', 'make'], slot: 'dish', def: 'kheer',
      model: { en: 'I cook {s} for the festival.', hi: function (s) { return 'मैं त्योहार पर ' + s.hid + ' बनाती हूँ।'; } },
      next: { _: 'fe3' } },
    fe3: { topic: 'festival', ask: { en: 'Who came to your house for the festival?', hi: 'त्योहार पर आपके घर कौन आया?' }, tense: 'past', verbs: ['come'],
      slot: 'person', def: 'son',
      model: { en: 'My {s} came for the festival.', hi: function (s) { return s.hid + ' त्योहार पर ' + (s.g === 'm' ? 'आया' : 'आई') + '।'; } },
      next: { _: 'fe4' } },
    fe4: { topic: 'festival', ask: { en: 'What will you wear at the next festival?', hi: 'अगले त्योहार पर आप क्या पहनेंगी?' }, tense: 'future', verbs: ['wear'],
      slot: 'cloth', def: 'saree',
      model: { en: 'I will wear {s}.', hi: function (s) { return 'मैं ' + s.hid + ' पहनूँगी।'; } },
      next: { _: 'END' } },

    // ===== Phone calls =====
    ph1: { topic: 'phone', ask: { en: 'Who did you call today?', hi: 'आज आपने किसे फ़ोन किया?' }, tense: 'past', verbs: ['call', 'talk', 'speak'],
      slot: 'person', def: 'daughter',
      model: { en: 'I called my {s} today.', hi: function (s) { return 'मैंने आज ' + s.hob + ' को फ़ोन किया।'; } },
      next: all('person', 'ph2', 'ph3') },
    ph2: { topic: 'phone', ask: { en: 'Do you call your {s} every week?', hi: function (s) { return 'क्या आप हर हफ़्ते ' + s.hob + ' को फ़ोन करती हैं?'; } },
      echo: 'person', tense: 'yesno', aux: 'do', verbs: ['call'],
      models: { yes: { en: 'Yes, I do.', hi: 'हाँ, मैं हर हफ़्ते फ़ोन करती हूँ।' }, no: { en: 'No, I do not.', hi: 'नहीं, मैं हर हफ़्ते फ़ोन नहीं करती।' } },
      next: { _: 'ph3' } },
    ph3: { topic: 'phone', noRx: true, ask: { en: 'What time will you call your friend tomorrow?', hi: 'आप कल अपनी सहेली को कितने बजे फ़ोन करेंगी?' }, tense: 'future', verbs: ['call'],
      slot: 'time', def: 'five',
      model: { en: 'I will call at {s}.', hi: function (s) { return 'मैं ' + s.hid + ' बजे फ़ोन करूँगी।'; } },
      next: { _: 'ph4' } },
    ph4: { topic: 'phone', ask: { en: 'Do you use WhatsApp?', hi: 'क्या आप व्हाट्सऐप इस्तेमाल करती हैं?' }, tense: 'yesno', aux: 'do', verbs: ['use'],
      models: { yes: { en: 'Yes, I do.', hi: 'हाँ, मैं इस्तेमाल करती हूँ।' }, no: { en: 'No, I do not.', hi: 'नहीं, मैं इस्तेमाल नहीं करती।' } },
      next: { _: 'END' } },

    // ===== Travel =====
    tr1: { topic: 'travel', ask: { en: 'How did you go to the market last time?', hi: 'पिछली बार आप बाज़ार कैसे गईं?' }, tense: 'past', verbs: ['go'],
      slot: 'vehicle', def: 'auto',
      model: { en: 'I went by {s}.', hi: function (s) { return 'मैं ' + s.hid + ' से गई।'; } },
      next: { _: 'tr2' } },
    tr2: { topic: 'travel', ask: { en: 'Which city do you want to visit?', hi: 'आप कौन से शहर जाना चाहती हैं?' }, tense: 'present', verbs: ['want'],
      slot: 'city', def: 'delhi',
      model: { en: 'I want to visit {s}.', hi: function (s) { return 'मैं ' + s.hid + ' जाना चाहती हूँ।'; } },
      next: all('city', 'tr3', 'tr4') },
    tr3: { topic: 'travel', ask: { en: 'How will you go to {s}?', hi: function (s) { return 'आप ' + s.hid + ' कैसे जाएँगी?'; } },
      echo: 'city', tense: 'future', verbs: ['go'], slot: 'vehicle', def: 'train',
      model: { en: 'I will go by {s}.', hi: function (s) { return 'मैं ' + s.hid + ' से जाऊँगी।'; } },
      next: { _: 'tr4' } },
    tr4: { topic: 'travel', ask: { en: 'Do you like travelling?', hi: 'क्या आपको सफ़र करना पसंद है?' }, tense: 'yesno', aux: 'do', verbs: ['like', 'travel'],
      models: { yes: YES, no: NO }, next: { _: 'END' } },

    // ===== Weather =====
    we1: { topic: 'weather', ask: { en: 'How is the weather today?', hi: 'आज मौसम कैसा है?' }, tense: 'present', verbs: [], ingOk: true,
      okRe: "\\bit is\\b|\\bit's\\b", slot: 'weather', def: 'hot',
      rule: { titleEn: 'Weather? Say “It is…”', titleHi: 'मौसम बताना है? ‘It is…’ बोलिए।', change: 'It is  +  hot', changeHi: 'मौसम के लिए ‘It is’ के बाद शब्द लगाइए।', key: 'is' },
      model: { en: 'It is {s} today.', hi: function (s) { return s.hp; } },
      next: { hot: 'we3', cold: 'we3c', rainy: 'we3r', _: 'we2' } },
    we2: { topic: 'weather', ask: { en: 'What did you wear yesterday?', hi: 'कल आपने क्या पहना?' }, tense: 'past', verbs: ['wear'],
      slot: 'cloth', def: 'saree',
      model: { en: 'I wore {s} yesterday.', hi: function (s) { return 'मैंने कल ' + s.hid + ' ' + wore(s) + '।'; } },
      next: { _: 'we4' } },
    we3: { topic: 'weather', ask: { en: 'What do you drink when it is hot?', hi: 'गर्मी में आप क्या पीती हैं?' }, tense: 'present', verbs: ['drink', 'have'],
      slot: 'drink', def: 'water',
      model: { en: 'I drink {s} when it is hot.', hi: function (s) { return 'गर्मी में मैं ' + s.hid + ' पीती हूँ।'; } },
      next: { _: 'we4' } },
    we3c: { topic: 'weather', ask: { en: 'What do you eat when it is cold?', hi: 'ठंड में आप क्या खाती हैं?' }, tense: 'present', verbs: ['eat', 'have'],
      slot: 'dish', def: 'khichdi',
      model: { en: 'I eat {s} when it is cold.', hi: function (s) { return 'ठंड में मैं ' + s.hid + ' खाती हूँ।'; } },
      next: { _: 'we4' } },
    we3r: { topic: 'weather', ask: { en: 'What do you cook when it rains?', hi: 'बारिश में आप क्या बनाती हैं?' }, tense: 'present', verbs: ['cook', 'make'],
      slot: 'dish', def: 'pakora',
      model: { en: 'I cook {s} when it rains.', hi: function (s) { return 'बारिश में मैं ' + s.hid + ' बनाती हूँ।'; } },
      next: { _: 'we4' } },
    we4: { topic: 'weather', ask: { en: 'Do you like the rain?', hi: 'क्या आपको बारिश पसंद है?' }, tense: 'yesno', aux: 'do', verbs: ['like'],
      models: { yes: YES, no: NO }, next: { _: 'END' } }
  };
  Object.keys(NODES).forEach(function (id) { NODES[id].id = id; });

  // we3r's default dish
  VOCAB.dish.push(W('pakora', 'pakoras', 'पकौड़े', 'mp', ['pakoras?', 'pakode', 'pakoda', 'fritters?'], ['पकौड', 'पकोड'], { type: 'dish' }));

  var TOPICS = [
    { id: 'market',   icon: '🛒', start: 'mk1', titleEn: 'At the market',  titleHi: 'बाज़ार में',   introEn: 'Let’s talk about the market.' },
    { id: 'morning',  icon: '☀️', start: 'mo1', titleEn: 'My morning',     titleHi: 'मेरी सुबह',   introEn: 'Let’s talk about your morning.' },
    { id: 'family',   icon: '👨‍👩‍👧', start: 'fa1', titleEn: 'My family',      titleHi: 'मेरा परिवार', introEn: 'Let’s talk about your family.' },
    { id: 'home',     icon: '🏠', start: 'hm1', titleEn: 'At home',        titleHi: 'घर पर',        introEn: 'Let’s talk about your day at home.' },
    { id: 'health',   icon: '💊', start: 'he1', titleEn: 'My health',      titleHi: 'मेरी सेहत',   introEn: 'Let’s talk about how you feel.' },
    { id: 'sunday',   icon: '🌤️', start: 'wk1', titleEn: 'My Sunday',      titleHi: 'मेरा रविवार', introEn: 'Let’s talk about Sunday.' },
    { id: 'festival', icon: '🪔', start: 'fe1', titleEn: 'Festivals',      titleHi: 'त्योहार',      introEn: 'Let’s talk about festivals.' },
    { id: 'phone',    icon: '📞', start: 'ph1', titleEn: 'Phone calls',    titleHi: 'फ़ोन पर बात',  introEn: 'Let’s talk about phone calls.' },
    { id: 'travel',   icon: '🚌', start: 'tr1', titleEn: 'Travel',         titleHi: 'सफ़र',          introEn: 'Let’s talk about travel.' },
    { id: 'weather',  icon: '⛅', start: 'we1', titleEn: 'The weather',    titleHi: 'मौसम',         introEn: 'Let’s talk about the weather.' }
  ];

  // Short tutor lines. Hindi stays on screen only (no Hindi audio in v1).
  var UI_LINES = {
    ui_hello:    'Namaste! I am Asha. Tap the big button, and we will talk. Take your time.',
    ui_again:    'I could not hear that clearly. Please say it again.',
    ui_great:    'That’s right. Well done.',
    ui_listen:   'Good try. Listen to how we say it.',
    ui_english:  'In English, we say it like this.',
    ui_unsure:   'I am not sure I understood. Here is an example. It is not your answer.',
    ui_now_you:  'Now you say it.',
    ui_once_more:'Almost. Listen once more.',
    ui_rule:     'Here is the rule. Listen to the example.',
    ui_takeaway: 'Well done. Here is one phrase to take with you.',
    ui_bridge:   'Let’s talk about something else.',
    ui_bye:      'Thank you for talking with me. See you soon.',
    r_1: 'Oh, nice!', r_2: 'That sounds lovely.', r_3: 'Very good!', r_4: 'I see. Good.'
  };
  var REACTIONS = ['r_1', 'r_2', 'r_3', 'r_4'];

  // ---------- Asha reacts to the exact word she heard ----------
  var RX = {
    place:    { en: 'Oh, {s}. Lovely.',               hi: function (s) { return 'अच्छा, ' + s.hid + '। वाह!'; } },
    food:     { en: 'Oh, {s}! Nice.',                 hi: function (s) { return 'अरे वाह, ' + s.hid + '!'; } },
    dish:     { en: 'Mmm, {s}! That sounds tasty.',   hi: function (s) { return 'वाह, ' + s.hid + '! बहुत बढ़िया।'; } },
    bfast:    { en: 'Mmm, {s}! A good breakfast.',    hi: function (s) { return 'वाह, ' + s.hid + '! अच्छा नाश्ता।'; } },
    drink:    { en: '{s}. Lovely.',                   hi: function (s) { return s.hid + '। बहुत अच्छा।'; } },
    person:   { en: 'Your {s}. How nice!',            hi: function (s) { return s.hid + '! कितना अच्छा।'; } },
    time:     { en: 'At {s}. A good habit!',          hi: function (s) { return s.hid + ' बजे। अच्छी आदत!'; } },
    chore:    { en: 'That is a good way to spend time.', hi: function () { return 'बहुत अच्छा!'; } },
    festival: { en: '{s}! A beautiful festival.',     hi: function (s) { return s.hid + '! कितना सुंदर त्योहार।'; } },
    cloth:    { en: '{s}. You will look lovely.',     hi: function (s) { return s.hid + '। आप सुंदर लगेंगी।'; } },
    vehicle:  { en: 'By {s}. I see.',                 hi: function (s) { return s.hid + ' से। अच्छा।'; } },
    city:     { en: '{s}! What a nice place.',        hi: function (s) { return s.hid + '! कितनी अच्छी जगह।'; } }
  };
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  // -> { text, hi, clip }  (shared clip when the line does not mention the word)
  function reactionFor(slot) {
    if (!slot) return null;
    if (slot.rx) return { text: slot.rx, hi: slot.rxHi, clip: 'rx_' + slot.type + '_' + slot.id };
    var t = RX[slot.type]; if (!t) return null;
    var shared = t.en.indexOf('{s}') < 0;
    return { text: cap(t.en.replace('{s}', slot.en)), hi: t.hi(slot), clip: shared ? 'rx_' + slot.type : 'rx_' + slot.type + '_' + slot.id };
  }

  // ---------- slots, sentences and clip ids ----------
  function slotsOf(node) {
    if (!node.slot) return [];
    var list = VOCAB[node.slot];
    if (!node.slotIds) return list;
    return node.slotIds.map(function (id) { return slotById(node.slot, id); });
  }
  function echoSlots(node) {
    var list = VOCAB[node.echo];
    return node.echoIds ? node.echoIds.map(function (id) { return slotById(node.echo, id); }) : list;
  }
  function defaultSlot(node) { return slotById(node.slot, node.def); }
  function askOf(node, carry) {
    var en = node.ask.en, hi = node.ask.hi;
    if (node.echo) {
      var list = echoSlots(node);
      var s = carry && carry.type === node.echo && list.indexOf(carry) >= 0 ? carry : list[0];
      return { en: en.replace('{s}', s.en), hi: hi(s), clip: 'a_' + node.id + '__' + s.id };
    }
    return { en: en, hi: hi, clip: 'a_' + node.id };
  }
  function modelOf(node, slotOrPol) {
    if (node.tense === 'yesno') {
      var p = slotOrPol === 'no' ? 'no' : 'yes', m = node.models[p];
      return { text: m.en, hi: m.hi, clip: 'm_' + node.id + '__' + p };
    }
    var s = slotOrPol || defaultSlot(node);
    return { text: node.model.en.replace('{s}', s.en).replace('{p}', s.past || s.en), hi: node.model.hi(s), clip: 'm_' + node.id + '__' + s.id };
  }

  // The rule card shown on request: derived from the node, so every question has one.
  function ruleOf(node) {
    var ex = node.tense === 'yesno' ? modelOf(node, 'yes') : modelOf(node, defaultSlot(node));
    if (node.rule) { var o = { example: ex }; for (var k in node.rule) o[k] = node.rule[k]; return o; }
    var b = node.verbs[0], F = forms(b), t = node.tense;
    var r = { example: ex };
    if (t === 'past') {
      r.titleEn = 'Already finished? Use the past.'; r.titleHi = 'काम हो चुका है? बीते हुए रूप का इस्तेमाल कीजिए।';
      r.change = b + '  →  ' + F.past; r.changeHi = '‘' + b + '’ (' + F.hi + ') का बीता हुआ रूप ‘' + F.past + '’ है।'; r.key = F.past;
      if (ex.text.toLowerCase().indexOf(r.key.toLowerCase()) < 0) { var w = ex.text.split(' '); r.key = w[1] || w[0]; }
    } else if (t === 'future') {
      r.titleEn = 'Talking about later? Use “will”.'; r.titleHi = 'आगे की बात है? ‘will’ बोलिए।';
      r.change = 'will  +  ' + b; r.changeHi = '‘will’ के बाद क्रिया जैसी है वैसी रहती है — ‘will ' + b + '’।'; r.key = 'will';
    } else if (t === 'present') {
      if (node.third) {
        r.titleEn = 'One person? Add “s” to the verb.'; r.titleHi = 'एक व्यक्ति की बात? क्रिया में ‘s’ लगाइए।';
        r.change = 'My son  ' + b + 's'; r.changeHi = 'He/she/my son के साथ ‘' + b + '’ की जगह ‘' + F.s + '’ बोलते हैं।'; r.key = F.s;
      } else {
        r.titleEn = node.ingOk ? 'Today? Say “I feel…” or “I am…”.' : 'Every day? Use the simple form.';
        r.titleHi = node.ingOk ? 'आज की बात? ‘I feel…’ या ‘I am…’ बोलिए।' : 'रोज़ की बात है? सीधा रूप बोलिए।';
        r.change = node.ingOk ? 'I feel  /  I am' : 'I ' + b + '   (not “I am ' + F.ing + '”)';
        r.changeHi = node.ingOk ? 'भावना बताने के लिए ‘feel’ या ‘am’ दोनों चलते हैं।' : 'रोज़ की आदत में ‘am ' + F.ing + '’ नहीं, सीधा ‘' + b + '’ बोलते हैं।';
        r.key = node.ingOk ? 'feel' : b;
      }
    } else {
      var aux = node.aux;
      r.titleEn = '“' + (aux === 'do' ? 'Do' : 'Did') + ' you…?” → “Yes, I ' + aux + '.”';
      r.titleHi = '‘' + (aux === 'do' ? 'Do' : 'Did') + ' you…?’ का जवाब ‘Yes, I ' + aux + '.’ से दीजिए।';
      r.change = (aux === 'do' ? 'Do' : 'Did') + ' you…?   →   Yes, I ' + aux + '.';
      r.changeHi = 'सवाल में जो ‘' + aux + '’ है, जवाब में भी वही ‘' + aux + '’ आता है।'; r.key = aux;
    }
    return r;
  }

  function allClips() {
    var out = [], seen = {};
    function add(id, text) { if (!seen[id]) { seen[id] = 1; out.push({ id: id, text: text }); } }
    TOPICS.forEach(function (t) { add('t_' + t.id, t.introEn); });
    Object.keys(UI_LINES).forEach(function (k) { add(k, UI_LINES[k]); });
    Object.keys(NODES).forEach(function (id) {
      var n = NODES[id], a;
      if (n.echo) echoSlots(n).forEach(function (s) { a = askOf(n, s); add(a.clip, a.en); });
      else { a = askOf(n); add(a.clip, a.en); }
      if (n.tense === 'yesno') ['yes', 'no'].forEach(function (p) { var m = modelOf(n, p); add(m.clip, m.text); });
      else slotsOf(n).forEach(function (s) { var m = modelOf(n, s); add(m.clip, m.text); });
    });
    // reactions: one per word she can say (a model-sentence slot of any node), plus shared lines
    var types = {};
    Object.keys(NODES).forEach(function (id) { var n = NODES[id]; if (n.slot && !n.noRx) slotsOf(n).forEach(function (s) { types[s.type + ':' + s.id] = s; }); });
    Object.keys(types).forEach(function (k) { var r = reactionFor(types[k]); if (r) add(r.clip, r.text); });
    return out;
  }

  return {
    VOCAB: VOCAB, VERBS: VERBS, NODES: NODES, TOPICS: TOPICS, UI_LINES: UI_LINES, REACTIONS: REACTIONS,
    forms: forms, slotsOf: slotsOf, defaultSlot: defaultSlot, askOf: askOf, modelOf: modelOf, ruleOf: ruleOf,
    reactionFor: reactionFor, allClips: allClips, slotById: slotById,
    topic: function (id) { return TOPICS.filter(function (t) { return t.id === id; })[0]; }
  };
});
