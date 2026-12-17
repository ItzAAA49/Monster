(() => {
  'use strict';
  const TAU=Math.PI*2;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function silhouette(ctx,draw,edge='rgba(160,196,226,.28)'){
    ctx.save();ctx.fillStyle='#01040a';ctx.strokeStyle=edge;ctx.lineWidth=1.4;ctx.lineJoin='round';ctx.lineCap='round';ctx.shadowColor='rgba(110,150,195,.18)';ctx.shadowBlur=6;draw();ctx.restore();
  }
  function demon(ctx,x,base,scale,glow){
    silhouette(ctx,()=>{
      ctx.save();ctx.translate(x,base);ctx.scale(scale,scale);
      ctx.beginPath();ctx.moveTo(-22,-145);ctx.bezierCurveTo(-58,-195,-104,-234,-164,-247);ctx.bezierCurveTo(-139,-216,-130,-192,-114,-170);ctx.bezierCurveTo(-160,-192,-193,-173,-217,-148);ctx.bezierCurveTo(-170,-143,-138,-123,-101,-102);ctx.bezierCurveTo(-148,-108,-174,-88,-186,-63);ctx.bezierCurveTo(-133,-67,-90,-76,-43,-87);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(-28,-110);ctx.bezierCurveTo(-94,-118,-134,-78,-169,-47);ctx.bezierCurveTo(-137,-50,-120,-31,-130,-10);ctx.bezierCurveTo(-92,-23,-63,-36,-16,-56);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(-25,-66);ctx.bezierCurveTo(-100,-43,-128,-3,-160,-25);ctx.bezierCurveTo(-177,-41,-158,-66,-139,-77);ctx.bezierCurveTo(-151,-50,-128,-43,-111,-57);ctx.bezierCurveTo(-76,-88,-48,-97,-25,-66);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(-23,-83);ctx.bezierCurveTo(-55,-61,-63,-31,-76,-9);ctx.bezierCurveTo(-52,2,-30,4,-15,-2);ctx.bezierCurveTo(-18,-23,-3,-41,7,-53);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(12,-82);ctx.bezierCurveTo(35,-59,42,-33,66,-15);ctx.bezierCurveTo(82,-8,97,-4,110,-8);ctx.bezierCurveTo(94,-31,82,-48,65,-64);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(-40,-157);ctx.bezierCurveTo(-63,-151,-65,-120,-45,-100);ctx.bezierCurveTo(-22,-76,16,-75,42,-98);ctx.bezierCurveTo(62,-119,50,-158,22,-176);ctx.bezierCurveTo(-4,-187,-27,-174,-40,-157);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(24,-159);ctx.bezierCurveTo(52,-150,71,-137,93,-126);ctx.bezierCurveTo(112,-121,125,-125,145,-131);ctx.bezierCurveTo(130,-113,115,-106,94,-108);ctx.bezierCurveTo(71,-103,47,-117,31,-127);ctx.closePath();ctx.fill();ctx.stroke();
      for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(127,-126+i*4);ctx.quadraticCurveTo(151,-135+i*7,162,-154+i*8);ctx.quadraticCurveTo(155,-128+i*7,139,-112+i*5);ctx.closePath();ctx.fill();ctx.stroke();}
      ctx.beginPath();ctx.moveTo(42,-192);ctx.bezierCurveTo(55,-222,87,-235,111,-215);ctx.bezierCurveTo(128,-201,129,-180,145,-168);ctx.bezierCurveTo(127,-153,101,-160,84,-173);ctx.bezierCurveTo(61,-170,44,-176,42,-192);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(110,-197);ctx.bezierCurveTo(135,-208,160,-199,176,-185);ctx.bezierCurveTo(155,-176,134,-177,117,-181);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(60,-218);ctx.bezierCurveTo(34,-240,19,-267,28,-294);ctx.bezierCurveTo(48,-271,64,-253,77,-228);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(83,-221);ctx.bezierCurveTo(103,-251,132,-269,159,-262);ctx.bezierCurveTo(135,-241,126,-222,106,-207);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.strokeStyle='rgba(175,39,58,.7)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-12,-146);ctx.quadraticCurveTo(-90,-202,-164,-247);ctx.moveTo(40,-156);ctx.quadraticCurveTo(105,-192,159,-262);ctx.stroke();
      ctx.restore();
    },glow>.7?'rgba(255,45,67,.72)':'rgba(135,39,61,.45)');
    ctx.save();ctx.shadowColor='#ff2647';ctx.shadowBlur=8+glow*20;ctx.fillStyle=glow>.65?'#ffd9e0':'#ff536c';ctx.globalAlpha=.55+glow*.45;
    ctx.beginPath();ctx.ellipse(x+110*scale,base-202*scale,4*scale,2.7*scale,.05,0,TAU);ctx.fill();ctx.restore();
  }
  function runner(ctx,x,base,scale=1){
    silhouette(ctx,()=>{
      ctx.save();ctx.translate(x,base);ctx.scale(scale,scale);
      ctx.beginPath();ctx.moveTo(-5,-78);ctx.bezierCurveTo(-20,-65,-24,-49,-38,-38);ctx.lineTo(-31,-33);ctx.bezierCurveTo(-9,-39,0,-57,8,-68);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(-5,-44);ctx.bezierCurveTo(-21,-31,-27,-18,-42,-4);ctx.lineTo(-32,0);ctx.bezierCurveTo(-8,-4,2,-18,14,-33);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(-10,-91);ctx.bezierCurveTo(-19,-78,-13,-59,1,-47);ctx.bezierCurveTo(12,-40,25,-47,31,-60);ctx.bezierCurveTo(27,-77,18,-92,7,-98);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(8,-94);ctx.lineTo(19,-111);ctx.lineTo(28,-105);ctx.lineTo(22,-90);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(14,-128);ctx.bezierCurveTo(21,-143,39,-144,47,-131);ctx.bezierCurveTo(52,-120,44,-109,32,-108);ctx.bezierCurveTo(19,-109,11,-117,14,-128);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(13,-89);ctx.bezierCurveTo(28,-82,42,-73,49,-59);ctx.lineTo(43,-54);ctx.bezierCurveTo(26,-61,14,-69,5,-78);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(7,-48);ctx.bezierCurveTo(21,-36,31,-24,37,-10);ctx.lineTo(55,-2);ctx.lineTo(45,2);ctx.lineTo(25,-2);ctx.bezierCurveTo(12,-14,2,-25,-8,-35);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.restore();
    },'rgba(176,214,240,.34)');
  }
  function tree(ctx,x,y,h,alpha){
    ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='#030914';
    ctx.beginPath();ctx.moveTo(x-4,y);ctx.lineTo(x-10,y-h*.4);ctx.lineTo(x-24,y-h*.48);ctx.lineTo(x-12,y-h*.53);ctx.lineTo(x-20,y-h*.76);ctx.lineTo(x-6,y-h*.69);ctx.lineTo(x,y-h);ctx.lineTo(x+8,y-h*.68);ctx.lineTo(x+24,y-h*.78);ctx.lineTo(x+14,y-h*.5);ctx.lineTo(x+25,y-h*.43);ctx.lineTo(x+7,y-h*.35);ctx.lineTo(x+5,y);ctx.closePath();ctx.fill();ctx.restore();
  }
  function draw(canvas,mode,clear){
    if(!canvas)return;
    const c=canvas.getContext('2d',{alpha:false});if(!c)return;
    const W=canvas.width,H=canvas.height,base=H*.86;
    const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#020916');sky.addColorStop(.5,'#0a1c36');sky.addColorStop(1,'#111f2b');c.fillStyle=sky;c.fillRect(0,0,W,H);
    c.save();c.shadowColor='rgba(179,211,245,.5)';c.shadowBlur=30;c.fillStyle='rgba(191,219,245,.78)';c.beginPath();c.arc(W*.78,H*.24,H*.12,0,TAU);c.fill();c.restore();
    c.fillStyle='#0b1a2c';c.beginPath();c.moveTo(0,H*.62);for(let x=0;x<=W;x+=4)c.lineTo(x,H*.43+Math.sin(x*.006)*18+Math.sin(x*.015)*9);c.lineTo(W,base);c.lineTo(0,base);c.closePath();c.fill();
    for(let i=0;i<18;i++){const x=i*63-20;tree(c,x,base+5,80+(i*37%90),.52);}
    c.fillStyle='#09121d';c.fillRect(0,base,W,H-base);
    for(let i=0;i<40;i++){const x=i*29+(i%3)*5;const y=base+10+(i*31%Math.max(1,H-base-12));c.fillStyle='rgba(112,148,170,.17)';c.fillRect(x,y,3+(i%4),1);}
    if(mode==='home'){demon(c,250,base,.58,.65);runner(c,730,base,.92);}
    else if(clear){demon(c,130,base,.30,.10);runner(c,735,base,1.0);}
    else {demon(c,300,base,.78,1);runner(c,735,base,.86);}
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