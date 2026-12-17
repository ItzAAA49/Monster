(() => {
  'use strict';
  const TAU=Math.PI*2;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function silhouette(ctx,draw,edge='rgba(160,196,226,.28)'){
    ctx.save();ctx.fillStyle='#01040a';ctx.strokeStyle=edge;ctx.lineWidth=1.4;ctx.lineJoin='round';ctx.lineCap='round';ctx.shadowColor='rgba(110,150,195,.18)';ctx.shadowBlur=6;draw();ctx.restore();
  }
  function demon(ctx,x,base,scale,glow){
    const art=window.MonsterCharacterArt;
    if(art) art.drawDemon(ctx,x,base,2.55,false,scale,glow);
  }

  function runner(ctx,x,base,scale=1){
    const art=window.MonsterCharacterArt;
    if(art) art.drawRunner(ctx,x,base,2.6,1,0,false,0,scale);
  }

  function tree(ctx,x,y,h,alpha){
    ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='#030914';
    ctx.beginPath();ctx.moveTo(x-4,y);ctx.lineTo(x-10,y-h*.4);ctx.lineTo(x-24,y-h*.48);ctx.lineTo(x-12,y-h*.53);ctx.lineTo(x-20,y-h*.76);ctx.lineTo(x-6,y-h*.69);ctx.lineTo(x,y-h);ctx.lineTo(x+8,y-h*.68);ctx.lineTo(x+24,y-h*.78);ctx.lineTo(x+14,y-h*.5);ctx.lineTo(x+25,y-h*.43);ctx.lineTo(x+7,y-h*.35);ctx.lineTo(x+5,y);ctx.closePath();ctx.fill();ctx.restore();
  }
  function draw(canvas,mode,clear){
    if(!canvas)return;
    const c=canvas.getContext('2d',{alpha:false});if(!c)return;
    const W=canvas.width,H=canvas.height,base=H*.92;
    const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#020916');sky.addColorStop(.5,'#0a1c36');sky.addColorStop(1,'#111f2b');c.fillStyle=sky;c.fillRect(0,0,W,H);
    c.save();c.shadowColor='rgba(179,211,245,.5)';c.shadowBlur=30;c.fillStyle='rgba(191,219,245,.78)';c.beginPath();c.arc(W*.78,H*.24,H*.12,0,TAU);c.fill();c.restore();
    c.fillStyle='#0b1a2c';c.beginPath();c.moveTo(0,H*.62);for(let x=0;x<=W;x+=4)c.lineTo(x,H*.43+Math.sin(x*.006)*18+Math.sin(x*.015)*9);c.lineTo(W,base);c.lineTo(0,base);c.closePath();c.fill();
    for(let i=0;i<18;i++){const x=i*63-20;tree(c,x,base+5,80+(i*37%90),.52);}
    c.fillStyle='#09121d';c.fillRect(0,base,W,H-base);
    for(let i=0;i<40;i++){const x=i*29+(i%3)*5;const y=base+10+(i*31%Math.max(1,H-base-12));c.fillStyle='rgba(112,148,170,.17)';c.fillRect(x,y,3+(i%4),1);}
    if(mode==='home'){demon(c,250,base,.90,.72);runner(c,730,base,.92);}
    else if(clear){demon(c,130,base,.30,.10);runner(c,735,base,1.0);}
    else {demon(c,300,base,.72,1);runner(c,735,base,.86);}
    const fog=c.createLinearGradient(0,base-45,0,base+12);fog.addColorStop(0,'rgba(119,155,184,0)');fog.addColorStop(1,'rgba(119,155,184,.15)');c.fillStyle=fog;c.fillRect(0,base-45,W,60);
    c.strokeStyle='rgba(157,193,221,.15)';c.lineWidth=1;c.beginPath();c.moveTo(0,base);c.lineTo(W,base);c.stroke();
  }
  const home=document.getElementById('homeSceneCanvas');
  const result=document.getElementById('resultSceneCanvas');
  if(home)draw(home,'home',false);
  if(result){
    let clear=false;
    try{const saved=JSON.parse(localStorage.getItem('monsterTypingGame_v2_lastResult')||'null');clear=!!saved?.clear;}catch(_){}
    draw(result,'result',clear);
  }
})();