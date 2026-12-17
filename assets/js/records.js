(() => {
  const KEY = 'monsterTypingGame_v2', LAST = KEY + '_lastResult';
  const $ = (id) => document.getElementById(id);
  const format = (seconds) => {
    if (!Number.isFinite(seconds)) return '未クリア';
    const m = Math.floor(seconds / 60), s = Math.floor(seconds % 60), t = Math.floor((seconds % 1) * 10);
    return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${t}`;
  };
  try {
    const save = JSON.parse(localStorage.getItem(KEY) || '{}');
    $('recordBestTime').textContent = save.bestStage1 ? format(save.bestStage1) : '未クリア';
    $('recordBestRank').textContent = save.bestRank1 || '--';
    $('recordMaxCombo').textContent = String(save.maxCombo || 0);
    const result = JSON.parse(localStorage.getItem(LAST) || 'null');
    $('recordLastResult').textContent = result ? (result.clear ? 'クリア' : '捕獲') + ' / ' + format(result.time) : 'まだプレイしていません';
  } catch (_) {}
})();