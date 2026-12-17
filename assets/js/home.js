(() => {
  const KEY = 'monsterTypingGame_v2';
  const format = (seconds) => {
    if (!Number.isFinite(seconds)) return '--:--.-';
    const m = Math.floor(seconds / 60), s = Math.floor(seconds % 60), t = Math.floor((seconds % 1) * 10);
    return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${t}`;
  };
  try {
    const save = JSON.parse(localStorage.getItem(KEY) || '{}');
    document.getElementById('homeBestTime').textContent = save.bestStage1 ? format(save.bestStage1) : '--:--.-';
    document.getElementById('homeBestRank').textContent = Array.from({length:12},(_,i)=>save['bestRank'+(i+1)]).filter(Boolean).sort((a,b)=>({S:4,A:3,B:2,C:1}[b]||0)-({S:4,A:3,B:2,C:1}[a]||0))[0] || '--';
    document.getElementById('homeMaxCombo').textContent = String(save.maxCombo || 0);
  } catch (_) {}
})();