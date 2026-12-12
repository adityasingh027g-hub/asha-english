/* Guided-conversation engine. One set of rules for every node in content.js.
   analyze(node, text) -> { status, heard, slot, pol, target, tutorEn, tutorHi, noteEn }
   status: correct | fix | fragment | hindi | unsure | empty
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

  // ---- grammar for English answers ----
  function tokens(en) { return en.split(' '); }
  function wrongTokens(F, withEdForIrregular) {
    var w = [F.base, F.s, F.ing];
    if (withEdForIrregular && F.irregular) { w.push(F.base + 'ed'); w.push(F.base + 'd'); }
    return w;
  }
  // -> { res: 'correct' | 'wrong' | 'none', verb: forms of the verb she got wrong }
  function grammar(node, ctx) {
    var en = ctx.en, tk = tokens(en), t = node.tense, Fs = node.verbs.map(C.forms), i, F, m;
    function hasAny(arr) { return arr.some(function (w) { return tk.indexOf(w) >= 0; }); }

    if (t === 'past') {
      for (i = 0; i < Fs.length; i++) {
        F = Fs[i];
        if (tk.indexOf(F.past) >= 0 || new RegExp('\\bdid (?:not )?' + F.base + '\\b').test(en)) return { res: 'correct' };
      }
      for (i = 0; i < Fs.length; i++) { F = Fs[i]; if (hasAny(wrongTokens(F, true))) return { res: 'wrong', verb: F }; }
      if (IRREGULAR_PAST.test(en) || (/\b\w{4,}ed\b/.test(en.replace(NOT_PAST, '')))) return { res: 'correct' };
      return { res: 'none' };
    }
    if (t === 'future') {
      m = /\b(?:will|shall|going to) (?:not )?(\w+)/.exec(en);
      if (m) {
        for (i = 0; i < Fs.length; i++) { F = Fs[i]; if ([F.past, F.ing, F.s].indexOf(m[1]) >= 0) return { res: 'wrong', verb: F }; }
        return { res: 'correct' };
      }
      for (i = 0; i < Fs.length; i++) { F = Fs[i]; if (hasAny([F.base, F.past, F.s, F.ing])) return { res: 'wrong', verb: F }; }
      return { res: 'none' };
    }
    // present
    if (node.third) {
      F = Fs[0];
      if (tk.indexOf(F.s) >= 0) return { res: 'correct' };
      if (tk.indexOf(F.base) >= 0) return { res: 'wrong', verb: F };
      return { res: 'none' };
    }
    for (i = 0; i < Fs.length; i++) {
      F = Fs[i];
      if (new RegExp('\\b(?:am|is|are) (?:not )?' + F.base + '\\b').test(en)) return { res: 'wrong', verb: F };
      if (!node.ingOk && (new RegExp('\\b(?:am|is|are) (?:not )?' + F.ing + '\\b').test(en))) return { res: 'wrong', verb: F };
      if (new RegExp('\\bi ' + F.ing + '\\b').test(en)) return { res: 'wrong', verb: F };
      if (tk.indexOf(F.past) >= 0 && tk.indexOf(F.base) < 0) return { res: 'wrong', verb: F };
    }
    if (node.okRe && new RegExp(node.okRe).test(en)) return { res: 'correct' };
    for (i = 0; i < Fs.length; i++) { F = Fs[i]; if (hasAny([F.base, F.s])) return { res: 'correct' }; }
    return { res: 'none' };
  }

  // ---- messages ----
  var UNSURE_HI = 'मैं ठीक से समझ नहीं पाई। यह सिर्फ़ एक उदाहरण है, आपका जवाब नहीं।';
  function tenseLine(node, F) {
    var b = F ? F.base : (node.verbs[0] || 'be'), f = F || C.forms(b);
    if (node.tense === 'past') return '‘' + f.base + '’ (' + f.hi + ') का बीता हुआ रूप ‘' + f.past + '’ है। काम हो चुका है, इसलिए ‘' + f.past + '’ बोलते हैं।';
    if (node.tense === 'future') return 'आगे की बात है, इसलिए ‘will’ के बाद ‘' + f.base + '’ बोलते हैं — ‘will ' + f.base + '’।';
    if (node.tense === 'present') return 'यह रोज़ की बात है, इसलिए ‘am ' + f.ing + '’ नहीं, सीधा ‘' + f.base + '’ बोलते हैं।';
    return '';
  }
  var YN_FIX_HI = { do: 'सवाल ‘Do you…?’ है, इसलिए जवाब ‘Yes, I do.’ / ‘No, I do not.’ होगा।', did: 'सवाल ‘Did you…?’ है, इसलिए जवाब ‘Yes, I did.’ / ‘No, I did not.’ होगा।' };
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
  function exampleNote(node, slot) { return slot ? '' : 'I used “' + C.defaultSlot(node).en + '” as the example.'; }
  function oneSlotNote(node, ctx, slot) { return slot && slotCount(node, ctx.en, ctx.nh) > 1 ? 'We will practise one at a time: ' + slot.en + '.' : ''; }
  function unsure(node, ctx, why, pol) {
    return base('unsure', ctx, {
      target: node.tense === 'yesno' ? C.modelOf(node, pol || 'yes') : C.modelOf(node, C.defaultSlot(node)),
      tutorEn: 'I’m not sure I understood that. Here is an example — it is not your answer.',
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
    if (YES_EN.test(ctx.en)) return 'yes';
    // implicit "yes": she used the verb ("I like cooking", "I took my medicine")
    var g = grammar({ tense: node.aux === 'did' ? 'past' : 'present', verbs: node.verbs, ingOk: true }, ctx);
    return g.res === 'correct' ? 'yes' : null;
  }
  function yesNo(node, ctx) {
    var pol = polarity(node, ctx);
    if (!pol) return unsure(node, ctx);
    var tgt = C.modelOf(node, pol);
    if (ctx.hindi) {
      return base('hindi', ctx, { pol: pol, target: tgt, tutorEn: 'In English you can say:',
        tutorHi: '‘' + tgt.hi.replace('।', '') + '’ को अंग्रेज़ी में ‘' + tgt.text.replace('.', '') + '’ कहते हैं। ' + YN_FIX_HI[node.aux] });
    }
    var wrongAux = node.aux === 'do' ? /\bi (?:am|is|are|did|was|will)\b/ : /\bi (?:do|does|am|is|are|will)\b/;
    var Fs = node.verbs.map(C.forms), tk = tokens(ctx.en), bad = false;
    if (wrongAux.test(ctx.en)) bad = true;
    if (node.aux === 'did' && Fs.some(function (F) { return (tk.indexOf(F.base) >= 0 || tk.indexOf(F.s) >= 0) && tk.indexOf(F.past) < 0 && !/\bdid\b/.test(ctx.en); })) bad = true;
    if (node.aux === 'do' && Fs.some(function (F) { return tk.indexOf(F.past) >= 0 && tk.indexOf(F.base) < 0; })) bad = true;
    if (bad) {
      return base('fix', ctx, { pol: pol, target: tgt, tutorEn: 'Not quite, my dear, but you tried so nicely! One small change: answer with “' + node.aux + '”.', tutorHi: YN_FIX_HI[node.aux] });
    }
    return base('correct', ctx, { pol: pol, target: tgt, tutorEn: 'Arre wah! That’s right. I’m so proud of you!', tutorHi: PRAISE_HI.yesno });
  }

  // Her own sentence with just the verb put right. null when a safe one-word change is not possible.
  function ownFix(node, ctx, F) {
    var s = ctx.en, from = '(?:' + [F.base, F.s, F.ing, F.base + 'ed', F.past].join('|') + ')';
    var want = node.tense === 'past' ? F.past : node.tense === 'future' ? 'will ' + F.base : node.third ? F.s : F.base;
    var re = node.tense === 'future' ? new RegExp('\\b(?:(?:am|is|are) |will |shall )?' + from + '\\b') : new RegExp('\\b(?:(?:am|is|are) )?' + from + '\\b');
    var out = s.replace(re, want);
    if (out === s || out.split(' ').length < 3 || out.split(' ').length > 14) return null;
    out = out.replace(/\bi\b/g, 'I');
    return { text: out.charAt(0).toUpperCase() + out.slice(1) + '.', hi: '', clip: null };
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
        tutorHi: '‘' + tgt.hi.replace('।', '') + '’ को अंग्रेज़ी में ‘' + tgt.text.replace('.', '') + '’ कहते हैं। ' + tenseLine(node, F0) });
    }
    if (t === 'past' && /\b(tomorrow|will|next)\b/.test(ctx.en)) return unsure(node, ctx, MISMATCH.past);
    if (t === 'future' && /\b(yesterday|last|ago)\b/.test(ctx.en)) return unsure(node, ctx, MISMATCH.future);

    var g = grammar(node, ctx);
    if (g.res === 'correct') {
      return base('correct', ctx, { slot: slot, target: tgt, tutorEn: 'Arre wah! That’s right. I’m so proud of you!', tutorHi: PRAISE_HI[t] });
    }
    if (g.res === 'wrong') {
      var F = g.verb;
      var lead = t === 'past' ? 'say ‘' + F.past + '’' : t === 'future' ? 'say ‘will ' + F.base + '’' : 'say ‘' + (node.third ? F.s : F.base) + '’';
      var own = slot ? null : ownFix(node, ctx, F);
      if (own) { tgt = own; note = ''; }
      return base('fix', ctx, { slot: slot, target: tgt, noteEn: note, tutorEn: 'Not quite, my dear, but you tried so nicely! One small change: ' + lead + '.', tutorHi: tenseLine(node, F) });
    }
    if (slot) {
      return base('fragment', ctx, { slot: slot, target: tgt, noteEn: note, tutorEn: 'Good! Let’s say the full sentence:',
        tutorHi: 'पूरा वाक्य बोलिए — पहले ‘I’ फिर क्रिया।' });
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
    return (key && node.next[key]) || node.next._;
  }

  return { analyze: analyze, checkRepeat: checkRepeat, nextNodeId: nextNodeId, normEn: normEn, normHi: normHi };
});
