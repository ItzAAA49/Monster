(() => {
  'use strict';
  const STORAGE_KEY='monsterTypingSettings_v1';
  const defaults={glowEffects:true,ambientEffects:true,screenShake:true};
  const readSettings=()=>{
    try{return {...defaults,...JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}')};}
    catch(_){return {...defaults};}
  };
  const saveSettings=(value)=>{
    try{localStorage.setItem(STORAGE_KEY,JSON.stringify(value));}
    catch(_){}
  };
  const views={
    main:document.getElementById('menuMain'),
    play:document.getElementById('menuPlay'),
    levels:document.getElementById('menuLevels'),
    settings:document.getElementById('menuSettings'),
    credits:document.getElementById('menuCredits')
  };
  function show(name){
    for(const [key,node] of Object.entries(views)) if(node) node.hidden=key!==name;
  }
  document.querySelectorAll('[data-menu]').forEach(button=>{
    button.addEventListener('click',()=>show(button.dataset.menu));
  });
  document.querySelectorAll('[data-back]').forEach(button=>{
    button.addEventListener('click',()=>show(button.dataset.back));
  });
  document.getElementById('normalMode')?.addEventListener('click',()=>show('levels'));
  document.getElementById('endlessMode')?.addEventListener('click',()=>{
    location.href='game.html?mode=endless&level=1';
  });
  document.querySelectorAll('[data-level]').forEach(button=>{
    button.addEventListener('click',()=>{
      const level=Math.max(1,Math.min(12,Number(button.dataset.level)||1));
      location.href='game.html?mode=normal&level='+level;
    });
  });
  const settings=readSettings();
  const settingsMap={
    settingGlow:'glowEffects',
    settingParticles:'ambientEffects',
    settingShake:'screenShake'
  };
  for(const [id,key] of Object.entries(settingsMap)){
    const input=document.getElementById(id);
    if(!input)continue;
    input.checked=!!settings[key];
    input.addEventListener('change',()=>{
      settings[key]=input.checked;
      saveSettings(settings);
      const label=document.getElementById('settingsSaved');
      if(label)label.textContent='保存しました。次のプレイから反映されます。';
    });
  }
  show('main');
})();