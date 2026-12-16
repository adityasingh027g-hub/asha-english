/* Everyday English — UI. Never stores answers or recordings. It keeps only which lessons are finished, plus the app's own files for offline use. */
(function () {
  'use strict';
  var C = window.EE_CONTENT, E = window.EE_ENGINE, CLIPS = window.EE_AUDIO || {};
  var $ = function (id) { return document.getElementById(id); };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  // ---------- Asha (original illustration; her mouth moves while her audio plays) ----------
  var ASHA_SVG = '<svg viewBox="0 0 100 100" role="img" aria-label="Asha, your English tutor">' +
    '<circle cx="50" cy="50" r="50" fill="#FFE9B8"/>' +
    '<path d="M10 100C12 76 30 68 50 68S88 76 90 100Z" fill="#0B5D2A"/>' +
    '<path d="M50 68C62 72 76 82 82 100H66C64 88 58 78 50 73Z" fill="#E08A1E"/>' +
    '<rect x="43" y="58" width="14" height="14" rx="6" fill="#D39870"/>' +
    '<circle cx="50" cy="15" r="9" fill="#2A1A12"/>' +
    '<ellipse cx="50" cy="40" rx="22" ry="25" fill="#2A1A12"/>' +
    '<ellipse cx="50" cy="45" rx="18" ry="21" fill="#E8B48A"/>' +
    '<path d="M31 41C31 22 69 22 69 41C62 30 38 30 31 41Z" fill="#2A1A12"/>' +
    '<circle cx="50" cy="33" r="1.9" fill="#C62828"/>' +
    '<ellipse cx="42" cy="45" rx="2.2" ry="2.6" fill="#2A1A12"/><ellipse cx="58" cy="45" rx="2.2" ry="2.6" fill="#2A1A12"/>' +
    '<path d="M38 40Q42 38 46 40M54 40Q58 38 62 40" stroke="#2A1A12" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
    '<path d="M43 54Q50 61 57 54" stroke="#8A2B2B" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
    '<ellipse class="mouth" cx="50" cy="57" rx="5.5" ry="4" fill="#7A1F1F"/></svg>';
  each(document.querySelectorAll('[data-avatar]'), function (el) { el.innerHTML = ASHA_SVG; });
  function setSpeaking(on) { each(document.querySelectorAll('.avatar'), function (el) { el.classList.toggle('speaking', on); }); }

  // ---------- audio: pre-rendered clips only. Never falls back to another voice. ----------
  var Player = (function () {
    var current = null, token = 0;
    var el = new Audio();                        // one element for every clip: iPhones only let an already-used player play
    var log = window.__eeAudioLog = [];           // test hook: which clips actually started/ended
    function stop() {
      token++;
      if (current) { var done = current; current = null; el.pause(); done({ ok: false, reason: 'stopped' }); }
      setSpeaking(false);
    }
    function one(id) {
      return new Promise(function (resolve) {
        var clip = CLIPS[id];
        if (!clip) { resolve({ ok: false, reason: 'missing', id: id }); return; }
        var entry = { id: id, src: clip.file, started: false, ended: false };
        var settled = false;
        function finish(r) {
          if (settled) return;
          settled = true; if (current === finish) current = null;
          el.onplaying = el.onended = el.onerror = null; setSpeaking(false); r.id = id; resolve(r);
        }
        log.push(entry); current = finish;
        el.onplaying = function () { entry.started = true; entry.duration = el.duration; setSpeaking(true); };
        el.onended = function () { entry.ended = true; finish({ ok: true }); };
        el.onerror = function () { finish({ ok: false, reason: 'error' }); };
        el.src = clip.file;
        var p = el.play();
        if (p && p.catch) p.catch(function () { finish({ ok: false, reason: 'blocked' }); });
      });
    }
    function problemText(r, id) {
      if (r.reason === 'missing') return 'No recorded audio for this line yet (' + id + '). The words are shown on screen. · इस पंक्ति की आवाज़ अभी उपलब्ध नहीं है।';
      if (r.reason === 'blocked') return 'Your browser blocked the sound. Tap “Hear again”. · “फिर सुनिए” दबाइए।';
      return 'This sound could not be played. · आवाज़ नहीं चल पाई।';
    }
    // Plays clip ids in order; stops at the first problem and says so.
    function sequence(ids, noteEl) {
      stop(); var mine = token, results = [];
      if (noteEl) noteEl.textContent = '';
      return (async function () {
        for (var i = 0; i < ids.length; i++) {
          if (mine !== token) return results;
          var r = await one(ids[i]); results.push(r);
          if (!r.ok) { if (noteEl && mine === token) noteEl.textContent = problemText(r, ids[i]); return results; }
          if (i < ids.length - 1) await sleep(280);
        }
        return results;
      })();
    }
    return { sequence: sequence, stop: stop };
  })();

  // iPhone / iPad (an iPad can call itself a Mac). There the microphone is opened only by a tap: opened by the app
  // itself, it can look as if it is listening while no words ever arrive.
  var IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  // Tells iOS whether the app is about to record or to play (ignored by other browsers).
  function audioMode(type) { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) { /* not supported */ } }

  // ---------- speech recognition (browser feature; may send audio to the browser maker's servers) ----------
  var Speech = (function () {
    var rec = null, active = null;
    function ctor() { return window.SpeechRecognition || window.webkitSpeechRecognition || null; }
    var QUIET_AFTER_WORDS = 4000, QUIET_BEFORE_WORDS = 10000;   // she speaks slowly and pauses to think
    // Listens until she taps stop or stays quiet. Browsers end a session at the first pause, so we start again.
    function listen(lang, onLive) {
      return new Promise(function (resolve) {
        var SR = ctor(); if (!SR) { resolve({ ok: false, error: 'unsupported' }); return; }
        var parts = [], live = '', stopped = false, done = false, timer = null, error = null;
        function all() { return parts.map(function (x) { return x[0]; }).concat(live ? [live] : []).join(' ').trim(); }
        function finish() {
          if (done) return; done = true; clearTimeout(timer); var r = rec; rec = null; active = null;
          if (r) { try { r.abort(); } catch (e) { /* already closed */ } }
          audioMode('playback');
          var text = all();
          if (!text) { resolve({ ok: false, error: error || 'no-speech' }); return; }
          // other possible hearings: the same sentence with one part swapped for the recogniser's next guesses
          var others = [];
          parts.forEach(function (alts, i) {
            alts.slice(1).forEach(function (alt) { others.push(parts.map(function (x, j) { return j === i ? alt : x[0]; }).join(' ').trim()); });
          });
          resolve({ ok: true, text: text, others: others });
        }
        function wait() { clearTimeout(timer); timer = setTimeout(function () { stopped = true; finish(); }, all() ? QUIET_AFTER_WORDS : QUIET_BEFORE_WORDS); }
        function session() {
          var r;
          try { r = new SR(); } catch (e) { error = 'unsupported'; finish(); return; }
          r.lang = lang; r.interimResults = true; r.maxAlternatives = 5; r.continuous = false;
          var interim = '';
          r.onresult = function (ev) {
            interim = '';
            for (var i = ev.resultIndex || 0; i < ev.results.length; i++) {
              var res = ev.results[i];
              if (res.isFinal === false) { interim += res[0].transcript; continue; }
              var alts = [];
              for (var j = 0; j < (res.length || 1); j++) if (res[j]) alts.push(String(res[j].transcript || '').trim());
              if (alts[0]) parts.push(alts);
            }
            live = interim.trim(); if (onLive) onLive(all()); wait();
          };
          r.onerror = function (ev) {
            var code = (ev && ev.error) || 'error';
            if (code !== 'no-speech' && code !== 'aborted') { error = code; stopped = true; }
          };
          r.onend = function () {
            if (done) return;
            if (live) { parts.push([live]); live = ''; }
            if (stopped) finish(); else setTimeout(function () { if (!done) session(); }, 150);
          };
          rec = r;
          try { r.start(); } catch (e) { error = 'error'; finish(); }
        }
        active = function () { stopped = true; try { rec.stop(); } catch (e) { /* closed */ } setTimeout(finish, 1200); };
        audioMode('play-and-record'); wait(); session();
      });
    }
    function stop() { if (active) active(); }
    return { listen: listen, stop: stop, supported: !!ctor() };
  })();

  // Unclear speech is never treated as a grammar mistake: she is just asked to say it again.
  var MSG = {
    unclear: ['I could not hear that clearly. Please say it again.', 'मुझे साफ़ सुनाई नहीं दिया। कृपया दोबारा बोलिए।'],
    denied:  ['The microphone is blocked. Type your answer instead, or allow the microphone in your browser settings.', 'माइक्रोफ़ोन बंद है। लिखकर जवाब दीजिए, या ब्राउज़र की सेटिंग में माइक्रोफ़ोन की अनुमति दीजिए।'],
    nomic:   ['No microphone was found. You can type your answer.', 'माइक्रोफ़ोन नहीं मिला। आप लिख सकती हैं।'],
    network: ['Speech recognition could not connect to the internet. You can type your answer.', 'इंटरनेट नहीं मिला। आप लिख सकती हैं।'],
    unsupported: ['This browser cannot listen. Please type your answer (Chrome usually works).', 'यह ब्राउज़र सुन नहीं सकता। कृपया लिखिए (Chrome में अक्सर चलता है)।'],
    other:   ['The microphone did not work. Please try again, or type your answer.', 'माइक्रोफ़ोन काम नहीं किया। फिर कोशिश कीजिए या लिखिए।']
  };
  function classify(r) {
    if (r.ok) {
      if (!r.text) return 'unclear';
      return 'text';
    }
    switch (r.error) {
      case 'no-speech': case 'aborted': return 'unclear';
      case 'not-allowed': case 'service-not-allowed': return 'denied';
      case 'audio-capture': return 'nomic';
      case 'network': return 'network';
      case 'unsupported': return 'unsupported';
      default: return 'other';
    }
  }
  function say(el, key) { el.textContent = MSG[key][0] + '  ' + MSG[key][1]; el.className = 'status' + (key === 'unclear' ? '' : ' err'); }
  function plain(el, text) { el.textContent = text; el.className = 'status'; }

  // ---------- state ----------
  var S = { topic: null, node: null, carry: null, lang: 'en-IN', result: null, listening: false, firstFix: null, lastTarget: null, done: [], ever: [], hear: [], hands: true, turn: 0, retried: null, repeatTries: 0 };
  var screens = ['home', 'talk', 'end'];
  function show(name) {
    screens.forEach(function (n) { $('screen-' + n).hidden = n !== name; });
    window.scrollTo(0, 0);
  }
  function stage(name) {
    ['ask', 'confirm', 'fb'].forEach(function (n) { $('stage-' + n).hidden = n !== name; });
  }
  function bubble(en, hi, note, hearIds) {
    $('b-react').textContent = ''; $('b-en').textContent = en; $('b-hi').textContent = hi || ''; $('b-note').textContent = note || '';
    S.hear = hearIds || [];
    $('btn-hear').hidden = !S.hear.length;
  }

  // ---------- medals ----------
  // Won by finishing lessons, never by getting everything right, and never taken away.
  var MEDALS = [
    { need: 1,               clip: 'ui_medal1', ico: '🥉', en: 'Bronze medal', hi: 'कांस्य पदक' },
    { need: 5,               clip: 'ui_medal2', ico: '🥈', en: 'Silver medal', hi: 'रजत पदक' },
    { need: 10,              clip: 'ui_medal3', ico: '🥇', en: 'Gold medal',   hi: 'स्वर्ण पदक' },
    { need: C.TOPICS.length, clip: 'ui_medal4', ico: '🏆', en: 'Trophy',       hi: 'ट्रॉफ़ी' }
  ];
  var EVER_KEY = 'ee_ever';   // every lesson she has ever finished; unlike ee_done it is never cleared
  function everList() {
    var ever;
    try { ever = JSON.parse(localStorage.getItem(EVER_KEY) || '[]'); } catch (e) { ever = S.ever.slice(); }
    doneList().forEach(function (id) { if (ever.indexOf(id) < 0) ever.push(id); });   // lessons finished before medals existed
    return ever;
  }
  // Records a finished lesson and returns the medal it has just won, if any.
  function winMedal(id) {
    var ever = everList(), before = ever.length;
    if (ever.indexOf(id) < 0) ever.push(id);
    S.ever = ever;
    try { localStorage.setItem(EVER_KEY, JSON.stringify(ever)); } catch (e) { /* private mode */ }
    return MEDALS.filter(function (m) { return m.need > before && m.need <= ever.length; })[0] || null;
  }
  function buildMedals() {
    var n = everList().length, box = $('medals');
    box.textContent = '';
    MEDALS.forEach(function (m) {
      var li = document.createElement('li'), won = n >= m.need;
      li.className = won ? 'medal won' : 'medal';
      li.setAttribute('aria-label', m.en + (won ? ', won' : ', not won yet'));
      var ico = document.createElement('span'); ico.className = 'medal-ico'; ico.setAttribute('aria-hidden', 'true'); ico.textContent = m.ico;
      var lab = document.createElement('span'); lab.className = 'medal-need'; lab.setAttribute('aria-hidden', 'true'); lab.textContent = won ? '✓' : m.need;
      li.appendChild(ico); li.appendChild(lab); box.appendChild(li);
    });
    var next = MEDALS.filter(function (m) { return n < m.need; })[0];
    var left = next ? next.need - n : 0;
    $('medal-next').textContent = next
      ? 'Finish ' + left + ' more ' + (left === 1 ? 'lesson' : 'lessons') + ' to win the ' + next.en + '. · ' + next.hi + ' के लिए ' + left + ' पाठ और।'
      : 'You have won every medal! · आपने सारे मेडल जीत लिए!';
  }
  function showAward(m) {
    $('award').hidden = !m;
    if (!m) return;
    $('award-ico').textContent = m.ico;
    $('award-en').textContent = 'Congratulations! You won the ' + m.en + '!';
    $('award-hi').textContent = 'बधाई हो! आपने ' + m.hi + ' जीता!';
  }

  // ---------- home ----------
  function buildTopics() {
    buildMedals();
    var box = $('topics'), done = doneList();
    box.textContent = '';
    $('lesson-count').textContent = done.length + ' of ' + C.TOPICS.length + ' lessons done · ' + done.length + '/' + C.TOPICS.length + ' पाठ पूरे';
    C.TOPICS.forEach(function (t) {
      var b = document.createElement('button'); b.className = 'topic'; b.type = 'button';
      var ico = document.createElement('span'); ico.className = 'topic-ico'; ico.setAttribute('aria-hidden', 'true'); ico.textContent = t.icon;
      var tx = document.createElement('span'); tx.className = 'topic-text';
      var b1 = document.createElement('b'); b1.textContent = t.titleEn;
      var s1 = document.createElement('span'); s1.textContent = t.titleHi;
      tx.appendChild(b1); tx.appendChild(s1);
      var go = document.createElement('span'); go.className = 'topic-go'; go.setAttribute('aria-hidden', 'true'); go.textContent = done.indexOf(t.id) >= 0 ? '✓' : '›';
      b.appendChild(ico); b.appendChild(tx); b.appendChild(go);
      b.addEventListener('click', function () { startTopic(t.id, false); });
      box.appendChild(b);
    });
  }
  var DONE_KEY = 'ee_done';
  function doneList() {
    try { return JSON.parse(localStorage.getItem(DONE_KEY) || '[]'); } catch (e) { return S.done; }
  }
  function markDone(id) {
    var d = doneList(); if (d.indexOf(id) < 0) d.push(id);
    if (C.TOPICS.every(function (t) { return d.indexOf(t.id) >= 0; })) d = [];   // every lesson done: start the round again
    S.done = d;
    try { localStorage.setItem(DONE_KEY, JSON.stringify(d)); } catch (e) { /* private mode: remember for this visit only */ }
    buildTopics();
  }
  // The first lesson she has not finished.
  function nextTopic(skip) {
    var d = doneList();
    var left = C.TOPICS.filter(function (t) { return d.indexOf(t.id) < 0 && t.id !== skip; });
    return (left[0] || C.TOPICS[0]).id;
  }

  // ---------- hands-free conversation ----------
  // After Asha speaks, the microphone opens by itself. S.turn changes whenever the screen moves on or she
  // touches something, so anything still waiting from an earlier moment is dropped.
  function hands() { return S.hands && Speech.supported && !$('screen-talk').hidden; }
  function later(ms, turn, fn) { setTimeout(function () { if (turn === S.turn && hands()) fn(); }, ms); }
  function cancelAuto() { S.turn++; Speech.stop(); $('confirm-wait').textContent = ''; }
  // Plays clips, then carries on the conversation, unless the sound was blocked or she did something else.
  function sayThen(ids, noteEl, turn, fn) {
    Player.sequence(ids, noteEl).then(function (results) {
      if (results.some(function (r) { return r.reason === 'blocked'; })) return;
      if (turn === S.turn && hands()) fn();
    });
  }
  async function autoListen(kind, turn, tries) {
    await sleep(450);
    while (S.listening) await sleep(150);             // the previous session is still closing
    if (turn !== S.turn || !hands()) return;
    if (IOS) { plain($(kind === 'answer' ? 'mic-status' : 'say-status'), 'Tap the microphone, then speak. · माइक दबाइए, फिर बोलिए।'); return; }
    if (kind === 'answer') listenAnswer({ auto: true, tries: tries || 0 });
    else listenRepeat({ auto: true, tries: tries || 0 });
  }
  function listenAnswer(how) {
    micInto(S.lang, $('btn-mic'), $('mic-label'), 'Tap to speak · बोलने के लिए दबाइए', $('mic-status'), $('answer-text'),
      function () { stage('confirm'); window.scrollTo(0, 0); if (hands()) countdown(); }, 'answer', how);
  }
  function listenRepeat(how) {
    micInto('en-IN', $('btn-say'), $('say-label'), 'Now you say it · अब आप बोलिए', $('say-status'), $('repeat-text'), checkRepeat, 'repeat', how);
  }
  // She sees what Asha heard for a few seconds, and can still change it, before it is checked.
  function countdown() {
    var turn = ++S.turn, left = 4;
    (function tick() {
      if (turn !== S.turn || !hands()) return;
      if (!left) { $('confirm-wait').textContent = ''; checkAnswer($('answer-text').value); return; }
      $('confirm-wait').textContent = 'Checking in ' + left + '… tap the words to change them · बदलना हो तो शब्द दबाइए';
      left--; setTimeout(tick, 1000);
    })();
  }
  function handsLabel() {
    $('btn-hands').hidden = !Speech.supported;
    $('btn-hands').textContent = S.hands ? '⏸ Pause · रुकिए' : '▶ Keep talking · बात कीजिए';
    $('btn-hands').setAttribute('aria-pressed', String(!S.hands));
  }
  function toggleHands() {
    S.hands = !S.hands; handsLabel(); cancelAuto();
    if (!S.hands) { Player.stop(); return; }
    var turn = S.turn;
    if (!$('stage-ask').hidden) autoListen('answer', turn);
    else if (!$('stage-confirm').hidden) countdown();
    else if (!$('repeat-area').hidden && !S.attempted) autoListen('repeat', turn);
    else next();
  }

  // ---------- conversation ----------
  function startTopic(id, bridge) {
    var t = C.topic(id);
    S.topic = t; S.carry = null; S.firstFix = null; S.lastTarget = null;
    show('talk');
    ask(C.NODES[t.start], [bridge ? 'ui_bridge' : null, 't_' + t.id]);
  }

  function ask(node, leadClips, rx) {
    S.node = node; S.result = null;
    var a = C.askOf(node, S.carry);
    $('topic-name').textContent = S.topic.icon + ' ' + S.topic.titleEn + ' · ' + S.topic.titleHi;
    bubble(a.en, a.hi, '', [a.clip]);
    if (rx) $('b-react').textContent = rx.text + (rx.hi ? '  ·  ' + rx.hi : '');
    $('typed').value = ''; $('answer-text').value = ''; $('repeat-text').value = '';
    $('type-box').hidden = true; $('btn-type').hidden = false; $('say-type-box').hidden = true;
    $('rule-card').hidden = true; $('btn-rule').hidden = false;
    plain($('mic-status'), ''); plain($('say-status'), '');
    $('audio-note').textContent = '';
    stage('ask');
    window.scrollTo(0, 0);
    $('confirm-wait').textContent = '';
    var turn = ++S.turn;
    sayThen((leadClips || []).filter(Boolean).concat([a.clip]), $('audio-note'), turn, function () { autoListen('answer', turn); });
  }

  // The rule, shown only when she asks for it.
  function showRule() {
    var r = C.ruleOf(S.node);
    $('rule-title').textContent = r.titleEn; $('rule-title-hi').textContent = r.titleHi;
    $('rule-change').textContent = r.change; $('rule-change-hi').textContent = r.changeHi;
    var ex = $('rule-example'); ex.textContent = '';
    var text = r.example.text, i = text.toLowerCase().indexOf(r.key.toLowerCase());
    if (i < 0) ex.textContent = text;
    else {
      ex.appendChild(document.createTextNode(text.slice(0, i)));
      var m = document.createElement('mark'); m.textContent = text.slice(i, i + r.key.length); ex.appendChild(m);
      ex.appendChild(document.createTextNode(text.slice(i + r.key.length)));
    }
    $('rule-example-hi').textContent = r.example.hi;
    S.ruleClip = r.example.clip;
    $('rule-card').hidden = false; $('btn-rule').hidden = true;
    $('rule-card').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    Player.sequence(['ui_rule', r.example.clip], $('audio-note'));
  }

  // The app heard nothing on an iPhone: the keyboard's own microphone still works.
  function keyboardHelp(kind, statusEl) {
    var box = kind === 'answer' ? 'type-box' : 'say-type-box', link = kind === 'answer' ? 'btn-type' : 'btn-say-type';
    $(box).hidden = false; $(link).hidden = true;
    plain(statusEl, 'I could not hear you. Tap the box below, then the 🎤 on your keyboard, and speak. · नीचे के डिब्बे को दबाइए, फिर कीबोर्ड का 🎤 दबाकर बोलिए।');
  }

  async function micInto(lang, btn, labelEl, idleLabel, statusEl, textEl, onText, kind, how) {
    how = how || { auto: false, tries: 0 };
    if (S.listening) { Speech.stop(); return; }
    var turn = ++S.turn;
    Player.stop();                                    // keep Asha's voice out of the microphone
    S.listening = true; btn.classList.add('listening'); btn.setAttribute('aria-pressed', 'true');
    labelEl.textContent = 'Listening… tap to stop · सुन रही हूँ';
    plain(statusEl, 'Speak now · अब बोलिए');
    var r = await Speech.listen(lang, function (words) { plain(statusEl, '“' + words + '”'); });
    S.listening = false; btn.classList.remove('listening'); btn.setAttribute('aria-pressed', 'false'); labelEl.textContent = idleLabel;
    if (turn !== S.turn) { plain(statusEl, ''); return; }   // she moved on while it was listening
    var k = classify(r);
    if (k === 'text') {
      // if her words make no sense to Asha, try the recogniser's other guesses before giving up
      var text = r.text;
      if (S.node && E.analyze(S.node, text).status === 'unsure') {
        text = (r.others || []).filter(function (o) { return E.analyze(S.node, o).status !== 'unsure'; })[0] || text;
      }
      plain(statusEl, ''); textEl.value = text; onText(text);
    }
    else if (IOS && (k === 'unclear' || k === 'denied' || k === 'other')) {
      keyboardHelp(kind, statusEl);
      if (k === 'denied') plain(statusEl, statusEl.textContent + ' (Settings → General → Keyboard → Enable Dictation)');
    }
    else if (k === 'unclear' && hands()) {           // ask once more, then wait for her to tap
      say(statusEl, k);
      if (how.tries < 1) sayThen(['ui_again'], $('audio-note'), turn, function () { autoListen(kind, turn, how.tries + 1); });
      else plain(statusEl, 'Tap the microphone when you are ready. · तैयार हों तो माइक दबाइए।');
    }
    else if (k === 'denied' && how.auto) plain(statusEl, 'Tap the microphone to speak. · बोलने के लिए माइक दबाइए।');   // some phones only open it after a tap
    else { say(statusEl, k); if (k === 'unclear') Player.sequence(['ui_again'], $('audio-note')); }
  }

  function checkAnswer(text) {
    text = (text || '').trim();
    if (!text) { plain($('mic-status'), 'Please speak or type your answer first. · पहले बोलिए या लिखिए।'); return; }
    Speech.stop();
    showFeedback(E.analyze(S.node, text));
  }

  var LABEL = { fix: 'Say it like this', fragment: 'Say it like this', hindi: 'In English', model: 'A good way to say it', correct: 'A model sentence', unsure: 'Example only — not your answer' };
  var LEAD = { fix: 'ui_listen', fragment: 'ui_model', model: 'ui_model', hindi: 'ui_english', unsure: 'ui_unsure', correct: 'ui_great' };

  function showFeedback(res) {
    S.result = res; S.attempted = false;
    var t = res.target; S.lastTarget = t;
    var lead = t.clip || res.status === 'correct' ? LEAD[res.status] : 'ui_read';
    bubble(res.tutorEn, res.tutorHi, res.noteEn, [lead, t.clip].filter(Boolean));
    $('heard').textContent = 'You said · आपने कहा: “' + res.heard + '”';
    $('target-label').textContent = res.status === 'correct' && !t.clip ? 'You said it right' : LABEL[res.status]; $('target-label').classList.toggle('example', res.status === 'unsure');
    $('target-en').textContent = t.text; $('target-hi').textContent = t.hi;
    $('repeat-text').value = ''; plain($('say-status'), ''); $('say-type-box').hidden = true; $('btn-say-type').hidden = false;
    $('audio-note').textContent = '';
    var needsRepeat = res.status !== 'correct' && res.status !== 'unsure';   // not understood: she can simply go on
    $('repeat-area').hidden = !needsRepeat;
    $('btn-retry').hidden = res.status !== 'unsure';
    $('btn-hear-target').hidden = !t.clip;
    $('btn-skip').hidden = !needsRepeat;
    $('btn-next').hidden = needsRepeat;               // a correct answer has nothing to repeat
    if (needsRepeat && !S.firstFix) S.firstFix = t;
    stage('fb');
    window.scrollTo(0, 0);
    var seq = [lead];
    if (needsRepeat && t.clip) seq.push(t.clip, 'ui_now_you');
    S.repeatTries = 0; $('confirm-wait').textContent = '';
    var turn = ++S.turn, node = S.node;
    sayThen(seq, $('audio-note'), turn, function () {
      if (needsRepeat) { autoListen('repeat', turn); return; }
      if (res.status === 'unsure' && res.heard.split(/\s+/).length < 3 && S.retried !== node) { S.retried = node; later(2000, turn, function () { ask(node, []); }); return; }
      later(2500, turn, next);
    });
  }

  function checkRepeat(text) {
    text = (text || '').trim();
    if (!text) { plain($('say-status'), 'Please say it or type it first. · पहले बोलिए या लिखिए।'); return; }
    Speech.stop();
    var tgt = S.result.target;
    var out = tgt.clip ? E.checkRepeat(S.node, text) : (E.normEn(text) === E.normEn(tgt.text) ? { ok: true } : E.checkRepeat(S.node, text));
    S.attempted = true;
    var turn = ++S.turn;
    var goOn = function () { later(1500, turn, next); };
    var tryAgain = function () { if (S.repeatTries++ < 1) autoListen('repeat', turn); else goOn(); };
    var again = tgt.clip ? ['ui_once_more', tgt.clip] : ['ui_once_more'];
    if (out.ok) { plain($('say-status'), 'Arre wah! I am so proud of you! · शाबाश! बहुत बढ़िया!'); sayThen(['ui_great'], $('audio-note'), turn, goOn); }
    else if (out.reason === 'hindi') { plain($('say-status'), 'Please try it in English, as you heard. · अंग्रेज़ी में बोलने की कोशिश कीजिए।'); sayThen(again, $('audio-note'), turn, tryAgain); }
    else { plain($('say-status'), 'So close, my dear! Lovely try. Listen once more, or continue. · बहुत अच्छी कोशिश! एक बार और सुनिए।'); sayThen(again, $('audio-note'), turn, tryAgain); }
    $('btn-next').hidden = false; $('btn-skip').hidden = true;   // never block her: she can go on after one try
  }

  // Her next question depends on what she said.
  function next() {
    Player.stop();
    var id = E.nextNodeId(S.node, S.result);
    if (S.result.slot) S.carry = S.result.slot;
    if (id === 'END') { var medal = winMedal(S.topic.id); markDone(S.topic.id); endTopic(medal); return; }
    // Asha answers the exact word she heard ("Oh, apples! Nice."); otherwise a general friendly reply.
    var rx = S.result.slot && !S.node.noRx ? C.reactionFor(S.result.slot) : null;
    var lead = rx ? rx.clip : C.REACTIONS[Math.floor(Math.random() * C.REACTIONS.length)];
    ask(C.NODES[id], [lead], rx);
  }

  function endTopic(medal) {
    cancelAuto();
    showAward(medal);
    var t = S.firstFix || S.lastTarget;
    S.takeaway = t;
    $('btn-replay').hidden = !t.clip;
    $('take-en').textContent = t.text; $('take-hi').textContent = t.hi;
    show('end');
    $('audio-note-end').textContent = '';
    Player.sequence([medal && medal.clip, 'ui_takeaway', t.clip].filter(Boolean), $('audio-note-end'));
  }

  // ---------- wiring ----------
  $('btn-talk').addEventListener('click', function () { startTopic(nextTopic(), false); });
  $('btn-hello').addEventListener('click', function () { Player.sequence(['ui_hello'], $('audio-note-home')); });
  $('btn-hear').addEventListener('click', function () {
    cancelAuto(); var turn = S.turn;
    sayThen(S.hear.filter(Boolean), $('audio-note'), turn, function () {
      if (!$('stage-ask').hidden) autoListen('answer', turn);
      else if (!$('repeat-area').hidden && !$('stage-fb').hidden && !S.attempted) autoListen('repeat', turn);
    });
  });
  $('btn-mic').addEventListener('click', function () { listenAnswer(); });
  $('btn-type').addEventListener('click', function () { cancelAuto(); $('type-box').hidden = false; $('btn-type').hidden = true; $('typed').focus(); });
  $('btn-typed-go').addEventListener('click', function () { checkAnswer($('typed').value); });
  $('btn-rule').addEventListener('click', function () { cancelAuto(); showRule(); });
  $('btn-hear-rule').addEventListener('click', function () { cancelAuto(); Player.sequence([S.ruleClip], $('audio-note')); });
  $('btn-check').addEventListener('click', function () { checkAnswer($('answer-text').value); });
  $('btn-redo').addEventListener('click', function () {
    cancelAuto(); Player.stop(); stage('ask'); $('answer-text').value = ''; plain($('mic-status'), '');
    if (hands()) autoListen('answer', S.turn);
  });
  ['focus', 'input'].forEach(function (ev) { $('answer-text').addEventListener(ev, cancelAuto); });
  $('btn-hands').addEventListener('click', toggleHands);
  document.addEventListener('visibilitychange', function () { if (document.hidden && !$('screen-talk').hidden) { cancelAuto(); Player.stop(); } });
  $('btn-hear-target').addEventListener('click', function () {
    cancelAuto(); var turn = S.turn;
    sayThen([S.result.target.clip], $('audio-note'), turn, function () { if (!$('repeat-area').hidden && !S.attempted) autoListen('repeat', turn); });
  });
  $('btn-say').addEventListener('click', function () { listenRepeat(); });
  $('btn-say-type').addEventListener('click', function () { cancelAuto(); $('say-type-box').hidden = false; $('btn-say-type').hidden = true; $('repeat-text').focus(); });
  $('btn-repeat-check').addEventListener('click', function () { checkRepeat($('repeat-text').value); });
  $('btn-retry').addEventListener('click', function () { Player.stop(); ask(S.node, []); });
  $('btn-next').addEventListener('click', next);
  $('btn-skip').addEventListener('click', next);
  $('btn-end').addEventListener('click', function () {
    Player.stop(); cancelAuto();
    if (S.firstFix || S.lastTarget) endTopic(); else show('home');
  });
  $('btn-replay').addEventListener('click', function () { Player.sequence([S.takeaway.clip], $('audio-note-end')); });
  $('btn-more').addEventListener('click', function () { startTopic(nextTopic(S.topic && S.topic.id), true); });
  $('btn-done').addEventListener('click', function () { show('home'); Player.sequence(['ui_bye'], $('audio-note-home')); });
  each(document.querySelectorAll('button.seg'), function (b) {
    b.addEventListener('click', function () {
      S.lang = b.getAttribute('data-lang');
      each(document.querySelectorAll('button.seg'), function (o) { o.setAttribute('aria-pressed', String(o === b)); });
    });
  });

  // ---------- offline copy on the phone ----------
  if ('serviceWorker' in navigator) {
    var sw = navigator.serviceWorker;
    sw.addEventListener('message', function (e) {
      var d = e.data || {}, note = $('offline-note');
      if (d.type !== 'progress') return;
      if (d.done >= d.total) note.textContent = '✓ Ready, even without internet · बिना इंटरनेट के भी तैयार';
      else if (d.failed) note.textContent = 'Some sounds are not saved yet. Open again with internet. · कुछ आवाज़ें अभी सेव नहीं हुईं।';
      else note.textContent = 'Saving Asha’s voice on this phone… ' + Math.floor(d.done * 100 / d.total) + '% · आवाज़ सेव हो रही है';
    });
    sw.register('sw.js').then(function () { return sw.ready; }).then(function (reg) { reg.active.postMessage('warm'); }).catch(function () { /* app still works online */ });
  }

  // ---------- daily reminder: a repeating calendar event (a web page cannot ring by itself) ----------
  (function () {
    var d = new Date(); d.setDate(d.getDate() + 1);
    var day = d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2);
    var link = location.href.split(/[?#]/)[0].replace(/index\.html$/, '');
    $('btn-gcal').href = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('English practice with Asha') +
      '&dates=' + day + 'T080000/' + day + 'T081500&recur=' + encodeURIComponent('RRULE:FREQ=DAILY') + '&details=' + encodeURIComponent(link);
  })();

  handsLabel();
  buildTopics();
  window.__ee = { state: S };                       // read-only peek for tests
})();
