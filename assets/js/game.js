'use strict';

(() => {
  const $ = (id) => document.getElementById(id);
  const canvas = $('gameCanvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) { document.body.textContent = 'このブラウザではCanvasを利用できません。'; return; }

  // Mode and level are selected on the title menu. Level 1 preserves the original baseline.
  const WIDTH = 960, HEIGHT = 540;
  const URL_PARAMS = new URLSearchParams(location.search);
  const GAME_MODE = URL_PARAMS.get('mode') === 'endless' ? 'endless' : 'normal';
  const SELECTED_LEVEL = Math.max(1, Math.min(12, Math.floor(Number(URL_PARAMS.get('level')) || 1)));
  const LEVEL_GOAL_DISTANCE = 120 + (SELECTED_LEVEL - 1) * 8;
  const GOAL_DISTANCE = GAME_MODE === 'endless' ? Infinity : LEVEL_GOAL_DISTANCE;
  const INITIAL_GAP = 25, MAX_GAP = 40;
  const BASE_MONSTER_SPEED = 0.7 + (SELECTED_LEVEL - 1) * 0.025;
  const PLAYER_X = 665, GROUND_Y = 435;
  const STORAGE_KEY = 'monsterTypingGame_v2';
  const LAST_RESULT_KEY = `${STORAGE_KEY}_lastResult`;
  const SETTINGS_KEY = 'monsterTypingSettings_v1';
  let gameSettings = { glowEffects:true, ambientEffects:true, screenShake:true };
  try { gameSettings = { ...gameSettings, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') }; } catch (_) {}
  const MODE_LABEL = GAME_MODE === 'endless' ? 'ENDLESS' : `NORMAL / LEVEL ${String(SELECTED_LEVEL).padStart(2,'0')}`;

  const DAILY_WORDS = [
    'さくら', 'でんしゃ', 'おにぎり', 'かばん', 'とけい', 'でんわ', 'かさ', 'くつ', 'ぼうし', 'めがね',
    'じてんしゃ', 'ひこうき', 'ふね', 'くるま', 'でんち', 'かぎ', 'まど', 'とびら', 'いす', 'つくえ',
    'ほん', 'えんぴつ', 'けしごむ', 'のーと', 'かみ', 'はさみ', 'のり', 'てれび', 'れいぞうこ', 'せんたくき',
    'そうじき', 'でんき', 'みず', 'おちゃ', 'ごはん', 'ぱん', 'たまご', 'ぎゅうにゅう', 'りんご', 'みかん',
    'ばなな', 'すいか', 'いちご', 'ねこ', 'いぬ', 'とり', 'さかな', 'うま', 'うさぎ', 'くま', 'ぞう', 'きりん', 'ぱんだ'
  ];

  const KANA = {
    'あ':['a'],'い':['i'],'う':['u'],'え':['e'],'お':['o'],
    'か':['ka'],'き':['ki'],'く':['ku'],'け':['ke'],'こ':['ko'],
    'さ':['sa'],'し':['shi','si'],'す':['su'],'せ':['se'],'そ':['so'],
    'た':['ta'],'ち':['chi','ti'],'つ':['tsu','tu'],'て':['te'],'と':['to'],
    'な':['na'],'に':['ni'],'ぬ':['nu'],'ね':['ne'],'の':['no'],
    'は':['ha'],'ひ':['hi'],'ふ':['fu','hu'],'へ':['he'],'ほ':['ho'],
    'ま':['ma'],'み':['mi'],'む':['mu'],'め':['me'],'も':['mo'],
    'や':['ya'],'ゆ':['yu'],'よ':['yo'],
    'ら':['ra'],'り':['ri'],'る':['ru'],'れ':['re'],'ろ':['ro'],
    'わ':['wa'],'を':['wo','o'],
    'が':['ga'],'ぎ':['gi'],'ぐ':['gu'],'げ':['ge'],'ご':['go'],
    'ざ':['za'],'じ':['ji','zi'],'ず':['zu'],'ぜ':['ze'],'ぞ':['zo'],
    'だ':['da'],'ぢ':['di','ji'],'づ':['du','zu'],'で':['de'],'ど':['do'],
    'ば':['ba'],'び':['bi'],'ぶ':['bu'],'べ':['be'],'ぼ':['bo'],
    'ぱ':['pa'],'ぴ':['pi'],'ぷ':['pu'],'ぺ':['pe'],'ぽ':['po'],
    'ぁ':['xa','la'],'ぃ':['xi','li'],'ぅ':['xu','lu'],'ぇ':['xe','le'],'ぉ':['xo','lo'],
    'ゃ':['xya','lya'],'ゅ':['xyu','lyu'],'ょ':['xyo','lyo'],'っ':['xtu','ltu'],
    'ん':['n','nn'],'ー':['-']
  };
  const DIGRAPHS = {
    'きゃ':['kya'],'きゅ':['kyu'],'きょ':['kyo'],
    'しゃ':['sha','sya'],'しゅ':['shu','syu'],'しょ':['sho','syo'],
    'ちゃ':['cha','tya','cya'],'ちゅ':['chu','tyu','cyu'],'ちょ':['cho','tyo','cyo'],
    'にゃ':['nya'],'にゅ':['nyu'],'にょ':['nyo'],
    'ひゃ':['hya'],'ひゅ':['hyu'],'ひょ':['hyo'],
    'みゃ':['mya'],'みゅ':['myu'],'みょ':['myo'],
    'りゃ':['rya'],'りゅ':['ryu'],'りょ':['ryo'],
    'ぎゃ':['gya'],'ぎゅ':['gyu'],'ぎょ':['gyo'],
    'じゃ':['ja','jya','zya'],'じゅ':['ju','jyu','zyu'],'じょ':['jo','jyo','zyo'],
    'ぢゃ':['dya','ja'],'ぢゅ':['dyu','ju'],'ぢょ':['dyo','jo'],
    'びゃ':['bya'],'びゅ':['byu'],'びょ':['byo'],
    'ぴゃ':['pya'],'ぴゅ':['pyu'],'ぴょ':['pyo'],
    'ふぁ':['fa'],'ふぃ':['fi'],'ふぇ':['fe'],'ふぉ':['fo']
  };
  const SMALL = { 'ゃ':['xya','lya'], 'ゅ':['xyu','lyu'], 'ょ':['xyo','lyo'] };
  const CONSONANT = /^[bcdfghjklmnpqrstvwxyz]$/;
  const unique = (values) => [...new Set(values)];

  // Combined yoon and split form are both accepted: kya OR ki+xya.
  function tokenizeKana(word) {
    const tokens = [];
    for (let i = 0; i < word.length; i++) {
      const pair = word.slice(i, i + 2);
      if (DIGRAPHS[pair]) {
        const split = [];
        for (const base of (KANA[word[i]] || [])) for (const small of (SMALL[word[i + 1]] || [])) split.push(base + small);
        tokens.push(unique([...DIGRAPHS[pair], ...split]));
        i++;
        continue;
      }
      const ch = word[i];
      if (ch === 'ん') {
        // Before a vowel, n-row, y-row or w-row, double n is mandatory.
        const nextChar = word[i + 1] || '';
        const needsDouble = /^[あいうえおなにぬねのやゆよわをん]/.test(nextChar);
        tokens.push(needsDouble ? ['nn'] : ['n', 'nn']);
        continue;
      }
      if (ch === 'っ') {
        const nextPair = word.slice(i + 1, i + 3);
        const nextChar = word[i + 1] || '';
        const nextOptions = DIGRAPHS[nextPair] || KANA[nextChar] || [];
        const doubled = [];
        for (const option of nextOptions) {
          const first = option[0];
          if (CONSONANT.test(first) && first !== 'n') doubled.push(first);
        }
        if (nextChar === 'ち') doubled.push('t', 'c'); // tchi / cchi
        tokens.push(unique([...doubled, 'xtu', 'ltu']));
        continue;
      }
      tokens.push(KANA[ch] || []);
    }
    return tokens.map((options) => unique(options.filter(Boolean)));
  }

  function makeRomajiVariants(word) {
    let variants = [''];
    for (const options of tokenizeKana(word)) {
      if (!options.length) return [];
      const next = [];
      for (const prefix of variants) {
        for (const option of options) {
          next.push(prefix + option);
          if (next.length >= 8192) break;
        }
        if (next.length >= 8192) break;
      }
      variants = unique(next);
    }
    return variants.sort((a, b) => a.length - b.length || a.localeCompare(b));
  }
  const words = DAILY_WORDS.map((kana) => ({ kana, variants: makeRomajiVariants(kana) }));
  const screens = ['titleScreen', 'countdownScreen', 'pauseScreen', 'imeScreen', 'caughtScreen', 'resultScreen'];
  const el = {
    topHud: $('topHud'), promptPanel: $('promptPanel'), bottomHud: $('bottomHud'), keyboardHint: $('keyboardHint'),
    goalFill: $('goalFill'), goalLabel: $('goalLabel'), gapFill: $('gapFill'), gapLabel: $('gapLabel'),
    promptJapanese: $('promptJapanese'), promptRomaji: $('promptRomaji'), promptNote: $('promptNote'),
    accuracyValue: $('accuracyValue'), speedValue: $('speedValue'), wpmValue: $('wpmValue'), comboValue: $('comboValue'), scoreValue: $('scoreValue'),
    dangerVignette: $('dangerVignette'), warningToast: $('warningToast'), countdownNumber: $('countdownNumber'),
    resultKicker: $('resultKicker'), resultHeading: $('resultHeading'), resultTime: $('resultTime'), resultAccuracy: $('resultAccuracy'),
    resultCombo: $('resultCombo'), resultSpeed: $('resultSpeed'), resultDistanceLabel: $('resultDistanceLabel'), resultDistance: $('resultDistance'),
    resultScore: $('resultScore'), resultExtra: $('resultExtra'), rankMark: $('rankMark')
  };

  let state = 'title', stateBeforePause = 'playing';
  let promptBag = [], currentPrompt = null, activeVariant = '', typed = '';
  let progress = 0, gap = INITIAL_GAP, monsterSpeed = BASE_MONSTER_SPEED;
  let stumbleRemaining = 0, elapsed = 0, countdownRemaining = 0, caughtDisplayRemaining = 0;
  let pendingCompletionRemaining = 0;
  let totalCorrect = 0, totalMisses = 0, combo = 0, maxCombo = 0, score = 0;
  let animationTime = 0, lastTimestamp = 0, toastRemaining = 0, shake = 0, missFlash = 0;
  let backgroundScroll = 0, backgroundSpeed = 0;
  let imeActive = false, imeFallbackTimer = 0, hudAccumulator = 0, resultIsClear = false;
  let currentPromptStartLength = 0;
  let savedData = loadSave();

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { version: 2 };
      return { version: 2, ...parsed };
    } catch (_) {
      try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
      return { version: 2 };
    }
  }
  function save() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(savedData)); } catch (_) {} }

  function setScreen(screenId = null) {
    for (const id of screens) $(id).hidden = true;
    if (screenId) $(screenId).hidden = false;
    const visible = ['countdown', 'playing', 'paused', 'imePaused'].includes(state);
    el.topHud.hidden = !visible;
    el.promptPanel.hidden = !visible;
    el.bottomHud.hidden = !visible;
    el.keyboardHint.hidden = !visible;
  }
  function accuracy() { const attempts = totalCorrect + totalMisses; return attempts === 0 ? 100 : totalCorrect / attempts * 100; }
  function keySpeed() { return elapsed > 0 ? totalCorrect / elapsed : 0; }
  function wpm() { return elapsed > 0 ? totalCorrect / 5 / (elapsed / 60) : 0; }
  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60), secs = Math.floor(seconds % 60), tenths = Math.floor((seconds % 1) * 10);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
  }
  function showToast(message, durationMs = 1300) {
    el.warningToast.textContent = message; el.warningToast.hidden = false; toastRemaining = durationMs / 1000;
  }
  function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; }
    return copy;
  }
  function pickPrompt() {
    if (!promptBag.length) {
      promptBag = shuffle(words);
      // pop() selects the final item, so move a repeated boundary item away from that slot.
      if (promptBag.length > 1 && currentPrompt && promptBag[promptBag.length - 1].kana === currentPrompt.kana) {
        const last = promptBag.length - 1;
        [promptBag[0], promptBag[last]] = [promptBag[last], promptBag[0]];
      }
    }
    return promptBag.pop();
  }
  function matchingVariants(prefix) { return currentPrompt ? currentPrompt.variants.filter((variant) => variant.startsWith(prefix)) : []; }
  function chooseActiveVariant(prefix) {
    const matches = matchingVariants(prefix);
    if (!matches.length) return '';
    if (activeVariant && matches.includes(activeVariant)) return activeVariant;
    return matches[0];
  }
  function updatePromptDisplay() {
    if (!currentPrompt) return;
    el.promptJapanese.textContent = currentPrompt.kana;
    const candidate = chooseActiveVariant(typed) || currentPrompt.variants[0] || '';
    activeVariant = candidate;
    const typedText = candidate.slice(0, typed.length);
    const currentChar = candidate.slice(typed.length, typed.length + 1);
    const remaining = candidate.slice(typed.length + 1);
    el.promptRomaji.replaceChildren();
    const typedSpan = document.createElement('span'); typedSpan.className = 'typed'; typedSpan.textContent = typedText;
    const currentSpan = document.createElement('span'); currentSpan.className = 'current'; currentSpan.textContent = currentChar;
    const remainingSpan = document.createElement('span'); remainingSpan.className = 'remaining'; remainingSpan.textContent = remaining;
    el.promptRomaji.append(typedSpan, currentSpan, remainingSpan);
    el.promptNote.textContent = stumbleRemaining > 0 ? '転倒中…' : '半角英数で入力してください';
  }
  function nextPrompt() {
    pendingCompletionRemaining = 0;
    currentPrompt = pickPrompt(); typed = ''; activeVariant = '';
    currentPromptStartLength = currentPrompt.kana.length;
    updatePromptDisplay();
  }

  function startGame() {
    state = 'countdown'; stateBeforePause = 'playing';
    promptBag = []; currentPrompt = null; typed = ''; activeVariant = '';
    progress = 0; gap = INITIAL_GAP; monsterSpeed = BASE_MONSTER_SPEED;
    stumbleRemaining = 0; elapsed = 0; countdownRemaining = 3.6; caughtDisplayRemaining = 0; pendingCompletionRemaining = 0;
    totalCorrect = 0; totalMisses = 0; combo = 0; maxCombo = 0; score = 0;
    animationTime = 0; shake = 0; missFlash = 0; toastRemaining = 0;
    imeActive = false; imeFallbackTimer = 0; resultIsClear = false;
    currentPrompt = pickPrompt(); currentPromptStartLength = currentPrompt.kana.length;
    updatePromptDisplay();
    el.dangerVignette.className = 'danger-vignette';
    el.warningToast.hidden = true;
    $('promptPanel').classList.remove('miss-flash');
    el.countdownNumber.textContent = '3';
    setScreen('countdownScreen'); updateHud(true);
  }
  function pauseGame() {
    if (state !== 'playing' && state !== 'countdown') return;
    stateBeforePause = state; state = 'paused'; setScreen('pauseScreen');
  }
  function resumeGame() {
    if (state !== 'paused') return;
    state = stateBeforePause;
    setScreen(state === 'countdown' ? 'countdownScreen' : null);
    lastTimestamp = performance.now();
  }
  function returnToTitle() { window.location.assign('index.html'); }
  function beginImePause(fallback = false) {
    if (state !== 'playing' && state !== 'countdown' && state !== 'imePaused') return;
    if (state !== 'imePaused') stateBeforePause = state;
    state = 'imePaused'; imeActive = !fallback; imeFallbackTimer = fallback ? 1.2 : 0;
    setScreen('imeScreen');
  }
  function endImePause() {
    if (state !== 'imePaused') return;
    imeActive = false; imeFallbackTimer = 0; state = stateBeforePause;
    setScreen(state === 'countdown' ? 'countdownScreen' : null);
    lastTimestamp = performance.now();
  }
  function checkEndConditions() {
    if (state !== 'playing') return true;
    if (gap <= 0) { gap = 0; caughtGame(); return true; }
    if (GAME_MODE === 'normal' && progress >= GOAL_DISTANCE) { progress = GOAL_DISTANCE; finishGame(); return true; }
    return false;
  }
  function completePrompt() {
    if (!currentPrompt || state !== 'playing') return;
    pendingCompletionRemaining = 0;
    score += currentPromptStartLength * 5;
    updateHud(true);
    if (!checkEndConditions()) nextPrompt();
  }
  function handleCorrectKey(key) {
    if (state !== 'playing' || stumbleRemaining > 0) return;
    totalCorrect++; combo++; maxCombo = Math.max(maxCombo, combo);
    const progressGain = combo >= 30 ? 1.2 : combo >= 10 ? 1.0 : 0.8;
    const gapGain = combo >= 30 ? 0.55 : combo >= 10 ? 0.45 : 0.35;
    progress = GAME_MODE === 'endless' ? progress + progressGain : Math.min(GOAL_DISTANCE, progress + progressGain);
    gap = Math.min(MAX_GAP, gap + gapGain); // Stage 3 later doubles this gain during boost.
    score += Math.floor(10 * (1 + combo / 50));
    typed += key;
    const matches = matchingVariants(typed);
    if (!matches.length) { handleWrongKey(); return; }
    const completed = matches.some((variant) => variant === typed);
    const hasLongerAlternative = matches.some((variant) => variant.length > typed.length);
    if (completed && hasLongerAlternative) {
      // The final ん accepts both n and nn. A short grace period keeps both usable.
      pendingCompletionRemaining = 0.28;
      activeVariant = chooseActiveVariant(typed);
      updatePromptDisplay();
      el.promptNote.textContent = '最後の「ん」：n / nn';
      updateHud(true);
      checkEndConditions();
    } else if (completed) {
      completePrompt();
    } else {
      pendingCompletionRemaining = 0;
      activeVariant = chooseActiveVariant(typed);
      updatePromptDisplay();
      updateHud(true);
      checkEndConditions();
    }
  }
  function handleWrongKey() {
    if (state !== 'playing' || stumbleRemaining > 0) return;
    totalMisses++; combo = 0; stumbleRemaining = 0.5; shake = gameSettings.screenShake ? 0.24 : 0; missFlash = 0.22;
    $('promptPanel').classList.add('miss-flash');
    showToast('ミス！ 0.5秒間、転倒しています', 900);
    updatePromptDisplay(); updateHud(true);
  }
  function handleTypingKey(event) {
    if (state !== 'playing') return;
    if (event.isComposing || event.key === 'Process' || event.keyCode === 229) {
      beginImePause(!event.isComposing && event.keyCode === 229); return;
    }
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    if (stumbleRemaining > 0 || !currentPrompt) return;
    let key = event.key;
    if (key.length === 1) key = key.toLowerCase();
    if (!/^[a-z-]$/.test(key)) return;
    event.preventDefault();
    // If the player types beyond a pending one-n ending, commit that word and
    // reprocess this key against the next prompt instead of losing the key.
    if (pendingCompletionRemaining > 0 && !matchingVariants(typed + key).length) {
      completePrompt();
      if (state !== 'playing') return;
    }
    const proposed = typed + key;
    const candidates = matchingVariants(proposed);
    if (candidates.length) { activeVariant = candidates[0]; handleCorrectKey(key); }
    else handleWrongKey();
  }
  function rankHigher(newRank, oldRank) {
    const order = { S: 4, A: 3, B: 2, C: 1 };
    return !oldRank || order[newRank] > order[oldRank];
  }
  function saveLastResult(clear, rank = '') {
    const rate = accuracy();
    const result = {
      clear,
      mode: GAME_MODE,
      level: SELECTED_LEVEL,
      modeLabel: MODE_LABEL,
      rank: clear ? rank : '',
      time: elapsed,
      accuracy: rate,
      maxCombo,
      speed: keySpeed(),
      gap,
      progress,
      goalDistance: GAME_MODE === 'normal' ? GOAL_DISTANCE : null,
      remainingDistance: GAME_MODE === 'normal' ? Math.max(0, GOAL_DISTANCE - progress) : null,
      score: Math.floor(score),
      finishedAt: new Date().toISOString()
    };
    try { localStorage.setItem(LAST_RESULT_KEY, JSON.stringify(result)); } catch (_) {}
    savedData.maxCombo = Math.max(savedData.maxCombo || 0, maxCombo);
    save();
  }
  function finishGame() {
    if (state !== 'playing') return;
    state = 'result'; resultIsClear = true;
    const rate = accuracy();
    const rank = rate >= 95 && gap >= 20 ? 'S' : rate >= 90 ? 'A' : rate >= 80 ? 'B' : 'C';
    score += Math.floor(gap * 100 + rate * 10);
    const bestTimeKey = `bestStage${SELECTED_LEVEL}`;
    const bestRankKey = `bestRank${SELECTED_LEVEL}`;
    savedData[bestTimeKey] = Math.min(savedData[bestTimeKey] || Infinity, elapsed);
    savedData[bestRankKey] = rankHigher(rank, savedData[bestRankKey]) ? rank : (savedData[bestRankKey] || rank);
    if (SELECTED_LEVEL === 1) {
      savedData.bestStage1 = savedData[bestTimeKey];
      savedData.bestRank1 = savedData[bestRankKey];
    }
    saveLastResult(true, rank);
    window.location.assign('result.html');
  }
  function caughtGame() {
    if (state !== 'playing') return;
    state = 'caught'; caughtDisplayRemaining = 1.5;
    el.dangerVignette.className = 'danger-vignette'; setScreen('caughtScreen');
  }
  function updateHud(force = false) {
    if (!force && hudAccumulator < 0.08) return;
    hudAccumulator = 0;
    const rate = accuracy(), speed = keySpeed();
    const goalHeading = el.goalLabel.parentElement?.querySelector('span');
    if (GAME_MODE === 'endless') {
      if (goalHeading) goalHeading.textContent = '走行距離';
      el.goalFill.style.width = `${(progress % 500) / 5}%`;
      el.goalLabel.textContent = `${progress.toFixed(1)}m`;
    } else {
      if (goalHeading) goalHeading.textContent = `LEVEL ${String(SELECTED_LEVEL).padStart(2,'0')} / ゴール`;
      el.goalFill.style.width = `${Math.min(100, progress / GOAL_DISTANCE * 100)}%`;
      el.goalLabel.textContent = `${progress.toFixed(1)} / ${GOAL_DISTANCE}m`;
    }
    el.gapFill.style.width = `${Math.max(0, Math.min(100, gap / MAX_GAP * 100))}%`;
    el.gapLabel.textContent = `${Math.max(0, gap).toFixed(1)}m`;
    el.gapFill.classList.toggle('safe', gap > 15);
    el.gapFill.classList.toggle('warn', gap <= 15 && gap > 8);
    el.gapFill.classList.toggle('danger', gap <= 8);
    el.accuracyValue.textContent = `${rate.toFixed(1)}%`;
    el.speedValue.textContent = `${speed.toFixed(1)} key/s`;
    el.wpmValue.textContent = `${Math.round(wpm())} WPM`;
    el.comboValue.textContent = String(combo);
    el.scoreValue.textContent = Math.floor(score).toLocaleString('ja-JP');
    const comboStat = el.comboValue.closest('.stat');
    comboStat.classList.toggle('combo-10', combo >= 10 && combo < 30);
    comboStat.classList.toggle('combo-30', combo >= 30);
    el.dangerVignette.classList.toggle('level-8', gap <= 8 && gap > 4 && state === 'playing');
    el.dangerVignette.classList.toggle('level-4', gap <= 4 && state === 'playing');
    el.dangerVignette.style.opacity = gameSettings.glowEffects && gap <= 8 && state === 'playing' ? '1' : '0';
  }

  function update(dt) {
    if (state === 'title' || state === 'playing') animationTime += dt;
    const backgroundTarget = state === 'playing' && stumbleRemaining <= 0 ? 185 : 0;
    backgroundSpeed += (backgroundTarget - backgroundSpeed) * Math.min(1, dt * 3.2);
    if (state === 'playing' && stumbleRemaining <= 0) backgroundScroll += backgroundSpeed * dt;
    if (toastRemaining > 0) { toastRemaining -= dt; if (toastRemaining <= 0) el.warningToast.hidden = true; }
    if (shake > 0) shake = Math.max(0, shake - dt);
    if (missFlash > 0) {
      missFlash = Math.max(0, missFlash - dt);
      if (missFlash === 0) $('promptPanel').classList.remove('miss-flash');
    }
    if (state === 'imePaused' && !imeActive && imeFallbackTimer > 0) {
      imeFallbackTimer -= dt;
      if (imeFallbackTimer <= 0) endImePause();
    }
    if (state === 'caught') {
      caughtDisplayRemaining -= dt;
      if (caughtDisplayRemaining <= 0) { state = 'result'; saveLastResult(false); window.location.assign('result.html'); }
      return;
    }
    if (state === 'countdown') {
      countdownRemaining -= dt;
      if (countdownRemaining > 2.6) el.countdownNumber.textContent = '3';
      else if (countdownRemaining > 1.6) el.countdownNumber.textContent = '2';
      else if (countdownRemaining > .6) el.countdownNumber.textContent = '1';
      else el.countdownNumber.textContent = '逃げろ！';
      if (countdownRemaining <= 0) {
        state = 'playing'; elapsed = 0; lastTimestamp = performance.now();
        setScreen(null); updateHud(true);
      }
      return;
    }
    if (state !== 'playing') return;
    if (pendingCompletionRemaining > 0) {
      pendingCompletionRemaining -= dt;
      if (pendingCompletionRemaining <= 0) completePrompt();
      if (state !== 'playing') return;
    }
    elapsed += dt;
    if (stumbleRemaining > 0) {
      stumbleRemaining = Math.max(0, stumbleRemaining - dt);
      if (stumbleRemaining === 0) updatePromptDisplay();
    }
    const accelerationStep = Math.floor(elapsed / 30);
    monsterSpeed = BASE_MONSTER_SPEED * Math.min(1.5, Math.pow(1.05, accelerationStep));
    gap -= monsterSpeed * dt;
    if (gap <= 0) { gap = 0; updateHud(true); caughtGame(); return; }
    hudAccumulator += dt; updateHud();
  }

  // Deterministic pseudo-random scenery: object positions are derived from
  // world tile indices, so the scenery never runs out, even after thousands of metres.
  function noise(n, salt = 0) {
    let x = (Math.imul(n | 0, 374761393) + Math.imul(salt | 0, 668265263)) | 0;
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967295;
  }
  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, '#050d19'); sky.addColorStop(.55, '#10202d'); sky.addColorStop(1, '#1a292b');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    // Moon and distant mountain silhouettes.
    ctx.save(); ctx.shadowColor = 'rgba(192,224,242,.38)'; ctx.shadowBlur = 34;
    ctx.fillStyle = 'rgba(193,220,233,.72)'; ctx.beginPath(); ctx.arc(790, 92, 31, 0, Math.PI*2); ctx.fill(); ctx.restore();
    ctx.fillStyle = 'rgba(10,23,34,.9)'; ctx.beginPath(); ctx.arc(802, 81, 29, 0, Math.PI*2); ctx.fill();
    const far = backgroundScroll * .12;
    ctx.fillStyle = '#0a1825'; ctx.beginPath(); ctx.moveTo(0, 335);
    for (let x=0;x<=WIDTH+12;x+=12) {
      const wx=x+far;
      const y=294+Math.sin(wx*.0031)*17+Math.sin(wx*.0087+1.7)*9+Math.sin(wx*.0011)*13;
      ctx.lineTo(x,y);
    }
    ctx.lineTo(WIDTH,GROUND_Y+8);ctx.lineTo(0,GROUND_Y+8);ctx.closePath();ctx.fill();
    // Far tree line, medium trees, and close branches use separate parallax speeds.
    drawSceneryLayer(backgroundScroll*.24, 310, 260, 0, 1);
    drawSceneryLayer(backgroundScroll*.52, 395, 205, 1, 2);
    drawSceneryLayer(backgroundScroll*.88, 425, 150, 2, 3);
    // The ground is always an opaque full-width surface; its markings tile seamlessly.
    const ground=ctx.createLinearGradient(0,GROUND_Y,0,HEIGHT);
    ground.addColorStop(0,'#1b302d');ground.addColorStop(1,'#071115');
    ctx.fillStyle=ground;ctx.fillRect(0,GROUND_Y,WIDTH,HEIGHT-GROUND_Y);
    ctx.fillStyle='rgba(142,177,158,.32)';ctx.fillRect(0,GROUND_Y,WIDTH,2);
    const spacing=72, offset=backgroundScroll*1.18;
    const first=Math.floor(offset/spacing)-1;
    for(let tile=first;tile<first+Math.ceil(WIDTH/spacing)+3;tile++){
      const x=tile*spacing-(offset%spacing);
      const r=noise(tile,91), y=GROUND_Y+18+noise(tile,93)*72;
      ctx.strokeStyle='rgba(137,169,143,.24)';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+7+r*12,y-1-noise(tile,95)*3);ctx.stroke();
      if(noise(tile,97)>.48){ctx.fillStyle='rgba(6,16,18,.55)';ctx.beginPath();ctx.ellipse(x+32,y+17,5+noise(tile,99)*8,2,0,0,Math.PI*2);ctx.fill();}
    }
  }
  function drawSceneryLayer(scroll, baseY, height, layer, density) {
    const spacing = layer===0?235:layer===1?172:124;
    const offset = scroll % spacing;
    const first = Math.floor(scroll/spacing)-2;
    const count = Math.ceil(WIDTH/spacing)+5;
    for(let j=0;j<count;j++){
      const tile=first+j, r=noise(tile,layer*31+7), r2=noise(tile,layer*31+13);
      const x=tile*spacing-offset+(r-.5)*spacing*.38;
      const h=height*(.48+r2*.66);
      const width=(layer===2?1.25:1)*(17+r*24);
      const ground=baseY+(r2-.5)*12;
      drawPineSilhouette(x,ground,h,width,layer,r);
      if(layer>0 && noise(tile,layer*31+19)>.37) drawRockSilhouette(x+spacing*(.22+r*.22),ground+3,8+r2*13);
      if(layer===2 && noise(tile,layer*31+23)>.22) drawGrassSilhouette(x+spacing*.34,ground+5,noise(tile,layer*31+29));
    }
  }
  function drawPineSilhouette(x,base,height,width,layer,seed) {
    ctx.fillStyle=layer===0?'#0b1924':layer===1?'#09151c':'#071114';
    ctx.beginPath();ctx.moveTo(x-width*.12,base-height*.18);
    ctx.bezierCurveTo(x-width*.32,base-height*.43,x-width*.7,base-height*.55,x-width*.44,base-height*.66);
    ctx.bezierCurveTo(x-width*.2,base-height*.73,x-width*.42,base-height*.88,x,base-height);
    ctx.bezierCurveTo(x+width*.34,base-height*.82,x+width*.28,base-height*.72,x+width*.54,base-height*.63);
    ctx.bezierCurveTo(x+width*.79,base-height*.51,x+width*.31,base-height*.38,x+width*.2,base-height*.18);
    ctx.lineTo(x+width*.12,base);ctx.closePath();ctx.fill();
    ctx.fillRect(x-width*.045,base-height*.22,width*.09,height*.22);
  }
  function drawRockSilhouette(x,y,r) {
    ctx.fillStyle='#081218';ctx.beginPath();ctx.moveTo(x-r*1.4,y);
    ctx.bezierCurveTo(x-r*1.5,y-r*.6,x-r*.7,y-r*1.3,x-r*.15,y-r);
    ctx.bezierCurveTo(x+r*.35,y-r*1.4,x+r*1.3,y-r*.6,x+r*1.4,y);
    ctx.closePath();ctx.fill();
  }
  function drawGrassSilhouette(x,y,seed) {
    ctx.strokeStyle='#081417';ctx.lineWidth=2.3;ctx.lineCap='round';
    for(let k=0;k<3;k++){const dx=(k-1)*4,h=8+seed*9+k*2;ctx.beginPath();ctx.moveTo(x+dx,y);ctx.quadraticCurveTo(x+dx-3,y-h*.6,x+dx+(seed-.5)*8,y-h);ctx.stroke();}
  }
  // Stage-one slime is a heavy, deforming shadow mass with a clean silhouette.
  function drawSlime(x, groundY, time, danger) {
    const phase=time*5.2, impact=Math.max(0,Math.sin(phase+.4));
    const squash=1+Math.sin(phase)*.09, stretch=1/squash;
    ctx.save();ctx.translate(x,groundY);ctx.scale(squash,stretch);
    ctx.shadowColor=danger?'rgba(255,48,72,.82)':'rgba(110,202,220,.28)';ctx.shadowBlur=danger?25:12;
    ctx.fillStyle='#02070b';ctx.strokeStyle='rgba(165,204,222,.24)';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(-48,0);
    ctx.bezierCurveTo(-58,-9,-49,-28,-36,-42);
    ctx.bezierCurveTo(-24,-55,-22,-69,-5,-68);
    ctx.bezierCurveTo(11,-72,18,-55,29,-49);
    ctx.bezierCurveTo(48,-38,56,-17,49,-4);
    ctx.bezierCurveTo(42,8,25,8,12,5);
    ctx.bezierCurveTo(-2,14,-28,10,-48,0);ctx.closePath();ctx.fill();ctx.stroke();
    // Weighted lower lobes ripple independently to suggest a viscous creature.
    ctx.beginPath();ctx.moveTo(-42,-2);ctx.quadraticCurveTo(-32,8,-20,2);ctx.quadraticCurveTo(-5,12,8,3);ctx.quadraticCurveTo(25,11,43,-1);ctx.stroke();
    ctx.shadowColor=danger?'#ff344f':'#ff617b';ctx.shadowBlur=danger?22:13;ctx.fillStyle=danger?'#ff8c9c':'#ff708a';
    ctx.beginPath();ctx.ellipse(-13,-39,4.2,3.1,-.12,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.ellipse(14,-39,4.2,3.1,.12,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  // A 16-phase sprint cycle. Every limb is a Bezier anatomical silhouette,
  // driven by the same gait phase to preserve shoulder/hip/knee/elbow alignment.
  function drawPlayer(x, ground, time, fallen) {
    ctx.save();ctx.translate(x,ground);
    const phase=((time*2.25)%(Math.PI*2));
    if(fallen){
      const t=Math.min(1,Math.max(0,(.5-stumbleRemaining)/.5));
      ctx.rotate(-.12-t*.48);ctx.translate(-t*10, t*3);
      drawFallenHuman(t);
    }else{
      const p=phase, swing=Math.sin(p), lift=Math.max(0,Math.cos(p));
      const frontLeg={hipX:1,hipY:-48,kneeX:1+swing*19,kneeY:-27-lift*12,footX:1+swing*38,footY:-3-lift*19};
      const backLeg={hipX:-1,hipY:-48,kneeX:-1-swing*19,kneeY:-25+lift*7,footX:-1-swing*35,footY:-2+lift*4};
      const armA=Math.sin(p+Math.PI), armB=-armA;
      ctx.lineJoin='round';ctx.lineCap='round';
      // Far limbs first; pure black fill with a restrained cool rim.
      limb(frontLeg.hipX-1,frontLeg.hipY,frontLeg.kneeX-1,frontLeg.kneeY,frontLeg.footX-1,frontLeg.footY,8,7);
      limb(-8,-70,-18+armA*23,-54-armA*8,-25+armA*36,-36-armA*13,6.2,5.5);
      // Torso, pelvis, neck and head as a single anatomically proportioned profile.
      ctx.fillStyle='#010407';ctx.strokeStyle='rgba(187,216,235,.34)';ctx.lineWidth=1.25;
      ctx.beginPath();ctx.moveTo(-13,-76);
      ctx.bezierCurveTo(-10,-85,5,-88,13,-79);
      ctx.bezierCurveTo(19,-68,17,-57,12,-48);
      ctx.bezierCurveTo(8,-42,9,-36,13,-30);
      ctx.bezierCurveTo(2,-25,-12,-28,-17,-35);
      ctx.bezierCurveTo(-12,-45,-15,-57,-18,-67);
      ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.ellipse(2,-96,11,14,-.12,0,Math.PI*2);ctx.fill();ctx.stroke();
      // Near arm swings opposite to the near leg.
      limb(10,-73,18+armB*22,-56-armB*7,25+armB*34,-39-armB*11,6.5,5.6);
      limb(frontLeg.hipX+1,frontLeg.hipY,frontLeg.kneeX+1,frontLeg.kneeY,frontLeg.footX+1,frontLeg.footY,9,7.5);
      // Small foot silhouettes keep ground contact readable in flight and landing phases.
    }
    ctx.restore();
  }
  function limb(hx,hy,kx,ky,fx,fy,upper,lower) {
    ctx.fillStyle='#010407';ctx.strokeStyle='rgba(183,214,233,.32)';ctx.lineWidth=1.15;
    ctx.beginPath();ctx.moveTo(hx-upper*.55,hy);
    ctx.bezierCurveTo(hx-upper,hy+10,kx-upper*.48,ky-8,kx,ky);
    ctx.bezierCurveTo(kx+upper*.45,ky+8,fx-lower,fy-2,fx+lower,fy);
    ctx.bezierCurveTo(fx+lower+5,fy+2,fx+lower+2,fy+5,fx-lower+1,fy+5);
    ctx.bezierCurveTo(fx-5,fy+4,kx-lower*.45,ky+9,kx-lower*.55,ky+1);
    ctx.bezierCurveTo(kx-upper*.6,ky-7,hx+upper*.55,hy+8,hx+upper*.55,hy);
    ctx.closePath();ctx.fill();ctx.stroke();
  }
  function drawFallenHuman(t) {
    ctx.fillStyle='#010407';ctx.strokeStyle='rgba(183,214,233,.32)';ctx.lineWidth=1.2;
    ctx.beginPath();ctx.moveTo(-25,-23);ctx.bezierCurveTo(-15,-34,2,-32,13,-24);ctx.bezierCurveTo(25,-17,35,-16,45,-19);ctx.lineTo(53,-14);ctx.lineTo(37,-8);ctx.bezierCurveTo(15,-8,3,-12,-9,-11);ctx.bezierCurveTo(-22,-8,-34,-12,-35,-19);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.ellipse(-32,-25,10,10,-.3,0,Math.PI*2);ctx.fill();ctx.stroke();
    limb(-12,-21,-24,-11,-33,-4,6,5);limb(9,-19,24,-12,36,-9,6,5);
  }
  function drawSpeedLines() {
    if (combo < 10 || state !== 'playing' || stumbleRemaining > 0) return;
    ctx.save();ctx.strokeStyle=`rgba(121,230,221,${Math.min(.32,.09+combo/160)})`;ctx.lineWidth=2;
    for(let i=0;i<5;i++){const y=GROUND_Y-24-i*19,offset=(animationTime*(70+i*12))%120;ctx.beginPath();ctx.moveTo(PLAYER_X-105-offset,y);ctx.lineTo(PLAYER_X-62-offset,y);ctx.stroke();}
    ctx.restore();
  }
  function drawScene() {
    ctx.save();
    if(shake>0){const strength=shake*11;ctx.translate(Math.sin(animationTime*70)*strength,Math.cos(animationTime*53)*strength*.4);}
    drawBackground();
    const monsterX=PLAYER_X-Math.min(MAX_GAP,Math.max(0,gap))/MAX_GAP*(PLAYER_X-42);
    drawSlime(monsterX,GROUND_Y,animationTime,gap<=15);
    drawPlayer(PLAYER_X,GROUND_Y+3,animationTime,stumbleRemaining>0);
    drawSpeedLines();
    ctx.restore();
  }

  function drawTitleScene() {
    ctx.fillStyle = '#02060c'; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const fog = ctx.createRadialGradient(WIDTH * .5, HEIGHT * .48, 20, WIDTH * .5, HEIGHT * .48, 430);
    fog.addColorStop(0, 'rgba(33,63,79,.34)'); fog.addColorStop(1, 'rgba(2,5,10,0)');
    ctx.fillStyle = fog; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    for (let i = 0; i < 22; i++) drawTree(i * 54 - 20, HEIGHT, 110 + (i * 31 % 75), i % 3, i % 2 === 0);
    const blink = Math.sin(animationTime * .85) > .985 ? .35 : 1;
    ctx.save(); ctx.shadowColor = '#ff405f'; ctx.shadowBlur = 24; ctx.fillStyle = `rgba(255,93,112,${blink})`;
    const gaze = Math.sin(animationTime * .35) * 2;
    ctx.beginPath(); ctx.ellipse(438 + gaze, 286, 8, 5 * blink, -.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(480 + gaze, 282, 8, 5 * blink, .1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    const floor = ctx.createLinearGradient(0, 420, 0, HEIGHT);
    floor.addColorStop(0, '#142329'); floor.addColorStop(1, '#050a10');
    ctx.fillStyle = floor; ctx.fillRect(0, 420, WIDTH, 120);
  }
  // The dedicated visual-renderer.js owns canvas drawing; keep game logic in this file only.
  function render() {}

  function frame(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min(.05, Math.max(0, (timestamp - lastTimestamp) / 1000));
    lastTimestamp = timestamp;
    update(dt); render(); requestAnimationFrame(frame);
  }

  $('startButton').addEventListener('click', startGame);
  $('retryResultButton').addEventListener('click', startGame);
  $('resumeButton').addEventListener('click', resumeGame);
  $('pauseButton').addEventListener('click', pauseGame);
  $('pauseTitleButton').addEventListener('click', returnToTitle);
  $('resultTitleButton').addEventListener('click', returnToTitle);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (state === 'playing' || state === 'countdown') pauseGame();
      else if (state === 'paused') resumeGame();
      return;
    }
    if (event.key === 'Enter' && state === 'paused') { event.preventDefault(); resumeGame(); return; }
    if (event.key === 'Enter' && state === 'result') { event.preventDefault(); returnToTitle(); return; }
    if ((event.key === 'r' || event.key === 'R') && state === 'result') {
      event.preventDefault(); startGame(); return;
    }
    handleTypingKey(event);
  });
  window.addEventListener('compositionstart', () => beginImePause(false));
  window.addEventListener('compositionend', () => endImePause());
  window.addEventListener('blur', () => {
    if (state === 'playing' || state === 'countdown') pauseGame();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (state === 'playing' || state === 'countdown')) pauseGame();
  });

  // Debug API is present only when opened with ?test=1.
  if (new URLSearchParams(location.search).has('test')) {
    window.__MONSTER_TEST__ = {
      variants: (kana) => makeRomajiVariants(kana),
      wordData: () => words.map(({ kana, variants }) => ({ kana, variantCount: variants.length })),
      setPrompt: (kana) => { currentPrompt = words.find((word) => word.kana === kana) || { kana, variants: makeRomajiVariants(kana) }; typed = ''; activeVariant = ''; pendingCompletionRemaining = 0; currentPromptStartLength = kana.length; updatePromptDisplay(); },
      nextPrompt,
      start: startGame,
      type: (key) => window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })),
      getState: () => ({ state, mode:GAME_MODE, level:SELECTED_LEVEL, goalDistance:GOAL_DISTANCE, progress, gap, combo, typed, prompt: currentPrompt?.kana, totalCorrect, totalMisses, remainingPrompts: promptBag.length, stumbleRemaining, pendingCompletionRemaining, elapsed, speed: monsterSpeed, score, accuracy: accuracy() }),
      set: (patch) => {
        if ('progress' in patch) progress = patch.progress;
        if ('gap' in patch) gap = patch.gap;
        if ('combo' in patch) combo = patch.combo;
        if ('elapsed' in patch) elapsed = patch.elapsed;
        if ('stumbleRemaining' in patch) stumbleRemaining = patch.stumbleRemaining;
        if ('state' in patch) state = patch.state;
        updateHud(true);
      }
    };
  }

  // The title is a separate page. Entering game.html starts the countdown.
  startGame();
  requestAnimationFrame(frame);
})();