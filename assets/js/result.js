(() => {
  const KEY = 'monsterTypingGame_v2_lastResult';
  const $ = (id) => document.getElementById(id);
  const format = (seconds) => {
    if (!Number.isFinite(seconds)) return '--:--.-';
    const m = Math.floor(seconds / 60), s = Math.floor(seconds % 60), t = Math.floor((seconds % 1) * 10);
    return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${t}`;
  };
  let result = null;
  try { result = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) {}
  if (!result) {
    $('resultEyebrow').textContent = 'NO RESULT FOUND';
    $('resultTitle').textContent = 'まだ記録がありません';
    $('resultRank').textContent = '—';
    $('resultRank').classList.add('fail');
    $('resultMessage').textContent = 'タイトルからゲームを開始してください。';
    return;
  }
  const isEndless = result.mode === 'endless';
  const levelText = String(result.level || 1).padStart(2, '0');
  $('resultEyebrow').textContent = isEndless ? 'ENDLESS RESULT' : `LEVEL ${levelText} RESULT`;
  $('resultTitle').textContent = result.clear ? '逃げ切った！' : (isEndless ? '走行終了' : '捕まってしまった…');
  $('resultRank').textContent = result.clear ? (result.rank || 'C') : '×';
  $('resultRank').classList.toggle('fail', !result.clear);
  $('resultTime').textContent = format(result.time);
  $('resultAccuracy').textContent = `${Number(result.accuracy || 0).toFixed(1)}%`;
  $('resultCombo').textContent = String(result.maxCombo || 0);
  $('resultSpeed').textContent = `${Number(result.speed || 0).toFixed(1)} key/s`;
  $('resultDistanceLabel').textContent = isEndless ? '走行距離' : (result.clear ? 'クリア時のgap' : 'ゴールまで');
  $('resultDistance').textContent = isEndless ? `${Number(result.progress || 0).toFixed(1)}m` : (result.clear ? `${Number(result.gap || 0).toFixed(1)}m` : `${Number(result.remainingDistance || 0).toFixed(1)}m`);
  $('resultScore').textContent = Number(result.score || 0).toLocaleString('ja-JP');
  $('resultMessage').textContent = isEndless ? `エンドレスモード：${Number(result.progress || 0).toFixed(1)}m 走行しました。` : (result.clear ? `レベル${result.level || 1}をクリア！ おめでとう！` : `ゴールまであと ${Number(result.remainingDistance || 0).toFixed(1)}m でした。`);
})();