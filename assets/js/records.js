(() => {
  'use strict';
  const KEY = 'monsterTypingGame_v2', LAST = KEY + '_lastResult';
  const $ = (id) => document.getElementById(id);
  const format = (seconds) => {
    const value=Number(seconds);
    if(!Number.isFinite(value)||value<0)return '未クリア';
    const m=Math.floor(value/60),s=Math.floor(value%60),t=Math.floor((value%1)*10);
    return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${t}`;
  };
  const levelNames=['魔王の森','狼の森','巨像の洞窟','竜の火山','影の回廊','深淵の森','狂狼の峠','古代巨像','黒炎竜の巣','影王の祭壇','終焉の森','魔王城'];
  try{
    const save=JSON.parse(localStorage.getItem(KEY)||'{}');
    $('recordBestTime').textContent=format(save.bestStage1);
    $('recordBestRank').textContent=save.bestRank1||'--';
    $('recordMaxCombo').textContent=String(save.maxCombo||0);

    const list=$('levelRecords');
    if(list){
      list.replaceChildren();
      const header=document.createElement('div');header.className='level-record-row level-record-header';
      for(const label of ['LEVEL','エリア','ベストタイム','ランク']){
        const cell=document.createElement('span');cell.textContent=label;header.append(cell);
      }
      list.append(header);
      for(let level=1;level<=12;level++){
        const row=document.createElement('div');row.className='level-record-row';
        const values=[
          String(level).padStart(2,'0'),
          levelNames[level-1],
          format(save[`bestStage${level}`]),
          save[`bestRank${level}`]||'--'
        ];
        for(const value of values){const cell=document.createElement('span');cell.textContent=value;row.append(cell);}
        list.append(row);
      }
    }

    const result=JSON.parse(localStorage.getItem(LAST)||'null');
    if(!result)$('recordLastResult').textContent='まだプレイしていません';
    else if(result.mode==='endless')$('recordLastResult').textContent=`エンドレス / ${Number(result.progress||0).toFixed(1)}m / ${format(result.time)}`;
    else $('recordLastResult').textContent=`レベル${result.level||1} / ${result.clear?'クリア':'捕獲'} / ${format(result.time)}`;
  }catch(_){
    $('recordLastResult').textContent='記録を読み込めませんでした';
  }
})();