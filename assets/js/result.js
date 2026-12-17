(() => {
  'use strict';
  const KEY = 'monsterTypingGame_v2_lastResult';
  const $ = (id) => document.getElementById(id);
  const format = (seconds) => {
    const value = Number(seconds);
    if (!Number.isFinite(value) || value < 0) return '--:--.-';
    const m = Math.floor(value / 60), s = Math.floor(value % 60), t = Math.floor((value % 1) * 10);
    return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${t}`;
  };

  let result = null;
  try {
    const raw = localStorage.getItem(KEY);
    result = raw ? JSON.parse(raw) : null;
    if (!result || typeof result !== 'object' || Array.isArray(result)) result = null;
  } catch (_) {}
  const mode = result?.mode === 'endless' ? 'endless' : 'normal';
  const level = Math.max(1, Math.min(12, Math.floor(Number(result?.level) || 1)));
  const replayUrl = result ? `game.html?mode=${mode}&level=${level}` : 'index.html';
  const retryLink = $('retryLink');
  if (retryLink) retryLink.href = replayUrl;

  // Match the keyboard shortcuts described in the guide.
  window.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName || '')) return;
    if (event.key === 'r' || event.key === 'R') {
      event.preventDefault();
      location.href = replayUrl;
    } else if (event.key === 'Enter') {
      event.preventDefault();
      location.href = 'index.html';
    }
  });

  if (!result) {
    $('resultEyebrow').textContent = 'NO RESULT FOUND';
    $('resultTitle').textContent = 'まだ記録がありません';
    $('resultRank').textContent = '—';
    $('resultRank').classList.add('fail');
    $('resultMessage').textContent = 'タイトルからモードとレベルを選んでください。';
    return;
  }

  const isEndless = mode === 'endless';
  $('resultEyebrow').textContent = isEndless ? 'ENDLESS RESULT' : `LEVEL ${String(level).padStart(2,'0')} RESULT`;
  $('resultTitle').textContent = result.clear ? '逃げ切った！' : (isEndless ? '走行終了' : '捕まってしまった…');
  $('resultRank').textContent = result.clear ? (result.rank || 'C') : '×';
  $('resultRank').classList.toggle('fail', !result.clear);
  $('resultTime').textContent = format(result.time);
  $('resultAccuracy').textContent = `${Number(result.accuracy || 0).toFixed(1)}%`;
  $('resultCombo').textContent = String(result.maxCombo || 0);
  $('resultSpeed').textContent = `${Number(result.speed || 0).toFixed(1)} key/s`;
  $('resultDistanceLabel').textContent = isEndless ? '走行距離' : (result.clear ? 'クリア時のgap' : 'ゴールまで');
  $('resultDistance').textContent = isEndless
    ? `${Number(result.progress || 0).toFixed(1)}m`
    : (result.clear ? `${Number(result.gap || 0).toFixed(1)}m` : `${Number(result.remainingDistance || 0).toFixed(1)}m`);
  $('resultScore').textContent = Number(result.score || 0).toLocaleString('ja-JP');
  $('resultMessage').textContent = isEndless
    ? `エンドレスモード：${Number(result.progress || 0).toFixed(1)}m 走行しました。`
    : (result.clear ? `レベル${level}をクリア！ おめでとう！` : `ゴールまであと ${Number(result.remainingDistance || 0).toFixed(1)}m でした。`);
})();