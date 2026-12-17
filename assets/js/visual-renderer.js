'use strict';

/* Monster visual pass: all scenery and character art are procedural Canvas paths.
   This renders after the game logic's legacy frame so gameplay rules remain untouched. */
(() => {
  const canvas = document.getElementById('gameCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  const W = 960, H = 540, GROUND = 435, PLAYER_X = 665;
  const TILE = 2400, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mod = (n, m) => ((n % m) + m) % m;
  function noise(n,salt=0){
    let x=(Math.imul(n|0,374761393)+Math.imul(salt|0,668265263))|0;
    x=Math.imul(x^(x>>>13),1274126177);
    return ((x^(x>>>16))>>>0)/4294967295;
  }

  const THEMES = [
    { name:'forest', sky:['#071322','#122432','#1b2b2d'], far:'#0b1b26', mid:'#0b171c', near:'#071014', ground:['#26382f','#0a1418'], moon:'rgba(205,231,239,.68)', haze:'rgba(104,153,165,.10)', accent:'rgba(120,191,187,.28)' },
    { name:'grassland', sky:['#0a1424','#1b2b3a','#23313a'], far:'#172637', mid:'#101c24', near:'#0a151b', ground:['#334038','#10181c'], moon:'rgba(222,230,238,.73)', haze:'rgba(149,170,180,.10)', accent:'rgba(163,187,165,.24)' },
    { name:'cave', sky:['#050910','#101923','#151b21'], far:'#111923', mid:'#0b1119', near:'#070c12', ground:['#202b30','#080d12'], moon:'rgba(0,0,0,0)', haze:'rgba(111,140,160,.08)', accent:'rgba(126,157,176,.18)' },
    { name:'volcanic', sky:['#100b12','#24171d','#261c20'], far:'#21151a', mid:'#130f14', near:'#0b0b10', ground:['#302326','#0a0b10'], moon:'rgba(223,161,139,.42)', haze:'rgba(180,90,78,.10)', accent:'rgba(222,104,79,.22)' },
    { name:'shadow', sky:['#020307','#06090f','#090b12'], far:'#080b13', mid:'#05070d', near:'#020408', ground:['#11151b','#020307'], moon:'rgba(0,0,0,0)', haze:'rgba(94,115,148,.06)', accent:'rgba(102,132,174,.16)' }
  ];
  const stageQuery = Number(new URLSearchParams(location.search).get('visualStage') || new URLSearchParams(location.search).get('level') || 1);
  const stageNumber = Number.isFinite(stageQuery) ? Math.max(1,Math.min(12,Math.floor(stageQuery))) : 1;
  const THEME_BY_LEVEL = [0,1,2,3,4,0,1,2,3,4,3,4];
  const MONSTER_BY_LEVEL = ['demon','wolf','golem','dragon','shadow','demon','wolf','golem','dragon','shadow','dragon','demon'];
  const theme = THEMES[THEME_BY_LEVEL[stageNumber-1]];
  const monsterType = MONSTER_BY_LEVEL[stageNumber-1];
  const VISUAL_SETTINGS = { glowEffects:true, ambientEffects:true, screenShake:true };
  try { Object.assign(VISUAL_SETTINGS,JSON.parse(localStorage.getItem('monsterTypingSettings_v1')||'{}')); } catch (_) {}

  let animationTime = 0;
  let worldDistance = 0;
  let previousProgress = 0;
  let runnerVelocity = 0;
  let wasStumbling = false;
  let stumbleTime = 0;
  let recoveryTime = 0;
  let lastFrame = 0;
  let hasProgressSample = false;
  const WORLD_PIXELS_PER_METRE = 80;
  const STRIDE_DISTANCE = 1.2; // 8 poses per cycle; about 0.60s at a typical 2m/s.

  function seedRandom(seed) {
    let a = seed >>> 0;
    return () => {
      a += 0x6D2B79F5;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeField(seed, count, heightMin, heightMax) {
    const rand = seedRandom(seed);
    const items = [];
    for (let i = 0; i < count; i++) {
      const cell = TILE / count;
      items.push({
        x: (i + .16 + rand() * .68) * cell,
        height: heightMin + rand() * (heightMax - heightMin),
        width: .72 + rand() * .72,
        variant: Math.floor(rand() * 5),
        kind: rand()
      });
    }
    return items;
  }
  const farField = makeField(101, 17, 30, 72);
  const midField = makeField(202, 31, 78, 162);
  const nearField = makeField(303, 49, 38, 94);
  const groundField = makeField(404, 112, 3, 17);

  function withSilhouette(glow = 'rgba(130,174,205,.18)', draw) {
    ctx.save();
    ctx.fillStyle = '#010306';
    ctx.strokeStyle = 'rgba(139,177,207,.22)';
    ctx.lineWidth = 1.15;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.shadowColor = glow;
    ctx.shadowBlur = 5;
    draw();
    ctx.restore();
  }
  function fillPath() { ctx.fill(); ctx.stroke(); }

  // Anatomical, tapered cubic silhouette segment, not a straight-line limb.
  function taperedBezier(x1,y1,c1x,c1y,c2x,c2y,x2,y2,w1,w2) {
    const sdx = c1x - x1, sdy = c1y - y1;
    const edx = x2 - c2x, edy = y2 - c2y;
    const sl = Math.hypot(sdx,sdy) || 1, el = Math.hypot(edx,edy) || 1;
    const snx = -sdy/sl, sny = sdx/sl, enx = -edy/el, eny = edx/el;
    const a=w1/2, b=w2/2;
    ctx.beginPath();
    ctx.moveTo(x1+snx*a,y1+sny*a);
    ctx.bezierCurveTo(c1x+snx*a,c1y+sny*a,c2x+enx*b,c2y+eny*b,x2+enx*b,y2+eny*b);
    ctx.quadraticCurveTo(x2+enx*b*1.1,y2+eny*b*1.1,x2-enx*b,y2-eny*b);
    ctx.bezierCurveTo(c2x-enx*b,c2y-eny*b,c1x-snx*a,c1y-sny*a,x1-snx*a,y1-sny*a);
    ctx.closePath(); fillPath();
  }
  function drawTree(x, baseY, h, variant, scale, color) {
    ctx.save(); ctx.translate(x,baseY); ctx.scale(scale,1);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(-8,0); ctx.bezierCurveTo(-5,-h*.25,-15,-h*.62,-5,-h*.84);
    ctx.bezierCurveTo(0,-h*.95,8,-h*.93,10,-h*.78); ctx.bezierCurveTo(5,-h*.53,12,-h*.2,10,0); ctx.closePath(); ctx.fill();
    const s = variant * 3;
    ctx.beginPath(); ctx.moveTo(0,-h); ctx.bezierCurveTo(-22-s,-h*.83,-42-s,-h*.66,-29,-h*.47);
    ctx.bezierCurveTo(-47,-h*.43,-52+s,-h*.23,-27,-h*.19);
    ctx.bezierCurveTo(-34,-h*.02,26,-h*.02,31,-h*.2);
    ctx.bezierCurveTo(54,-h*.29,44,-h*.48,29,-h*.52);
    ctx.bezierCurveTo(48,-h*.72,22,-h*.88,0,-h); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2,-h*.72); ctx.bezierCurveTo(-24,-h*.78,-28,-h*.59,-13,-h*.48);
    ctx.bezierCurveTo(-24,-h*.34,-14,-h*.22,4,-h*.28);
    ctx.bezierCurveTo(25,-h*.32,31,-h*.53,2,-h*.72); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawRock(x, baseY, h, scale, color, variant=0) {
    ctx.save(); ctx.translate(x,baseY); ctx.scale(scale,1); ctx.fillStyle=color;
    ctx.beginPath(); ctx.moveTo(-h*.55,0); ctx.bezierCurveTo(-h*.7,-h*.28,-h*.42,-h*.74,-h*.08,-h*.88);
    ctx.bezierCurveTo(h*.02,-h*1.06,h*.28,-h*.73,h*.38,-h*.57);
    ctx.bezierCurveTo(h*.72,-h*.34,h*.62,-h*.1,h*.58,0); ctx.closePath(); ctx.fill();
    if (variant%2===0) { ctx.beginPath(); ctx.moveTo(-h*.25,-h*.14); ctx.quadraticCurveTo(0,-h*.47,h*.22,-h*.35); ctx.quadraticCurveTo(h*.04,-h*.1,-h*.25,-h*.14); ctx.fill(); }
    ctx.restore();
  }
  function drawGrass(x, y, height, scale, color) {
    ctx.save(); ctx.translate(x,y); ctx.scale(scale,1); ctx.fillStyle=color;
    ctx.beginPath(); ctx.moveTo(-2,0); ctx.bezierCurveTo(-15,-height*.35,-13,-height*.82,-3,-height);
    ctx.bezierCurveTo(-5,-height*.5,1,-height*.3,2,0); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(1,0); ctx.bezierCurveTo(5,-height*.55,16,-height*.83,15,-height*.98);
    ctx.bezierCurveTo(19,-height*.35,8,-height*.1,1,0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawFeatureField(field, scroll, y, color, layer) {
    const offset = mod(scroll, TILE);
    for (const item of field) {
      let x = item.x - offset;
      if (x < -240) x += TILE;
      else if (x > W+240) x -= TILE;
      if (x < -240 || x > W+240) continue;
      if (theme.name === 'cave') {
        if (layer === 'mid') drawRock(x,y-item.height*.22,item.height*.72,item.width,color,item.variant);
        else if (layer === 'near') drawRock(x, y, item.height, item.width, color, item.variant);
        else drawRock(x,y,item.height*.64,item.width*.8,color,item.variant);
      } else if (theme.name === 'volcanic') {
        drawRock(x,y,item.height,item.width,color,item.variant);
      } else if (theme.name === 'shadow') {
        if (item.kind>.52) drawTree(x,y,item.height*1.2,item.variant,item.width*.8,color);
        else drawRock(x,y,item.height*.9,item.width,color,item.variant);
      } else if (theme.name === 'grassland' && layer !== 'far') {
        drawGrass(x,y,item.height*.68,item.width,color);
      } else {
        drawTree(x,y,item.height,item.variant,item.width,color);
      }
    }
  }
  function drawBackground() {
    const sky=ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,'#030b1b');sky.addColorStop(.48,'#0b1c35');sky.addColorStop(1,'#152633');
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);

    // Stars and the moon belong to the slowest parallax layer (x0.1).
    for(let i=0;i<48;i++){
      const sx=mod(i*193.7-worldDistance*WORLD_PIXELS_PER_METRE*.1,1120)-80;
      const sy=28+mod(i*71.3,190);
      ctx.globalAlpha=.18+(i%4)*.09;ctx.fillStyle='#b9d7ed';
      ctx.beginPath();ctx.arc(sx,sy,i%7===0?1.5:.8,0,TAU);ctx.fill();
    }
    ctx.globalAlpha=1;
    const moonX=790-mod(worldDistance*WORLD_PIXELS_PER_METRE*.1,1800);
    for(const mx of [moonX,moonX-1800,moonX+1800]){
      ctx.save();ctx.shadowColor='rgba(179,213,244,.56)';ctx.shadowBlur=36;
      ctx.fillStyle='rgba(194,220,245,.82)';ctx.beginPath();ctx.arc(mx,98,39,0,TAU);ctx.fill();
      ctx.globalCompositeOperation='destination-out';ctx.beginPath();ctx.arc(mx+13,86,35,0,TAU);ctx.fill();
      ctx.restore();
    }

    const farScroll=worldDistance*WORLD_PIXELS_PER_METRE*.1;
    ctx.fillStyle='#0a1a2d';ctx.beginPath();ctx.moveTo(0,GROUND);
    for(let x=0;x<=W+4;x+=4){
      const wx=x+farScroll;
      const y=285+Math.sin(wx/350)*16+Math.sin(wx/143)*8+Math.sin(wx/71)*3;
      ctx.lineTo(x,y);
    }
    ctx.lineTo(W,GROUND);ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(28,50,78,.28)';
    for(let i=0;i<6;i++){
      const x=mod(i*221-farScroll*.75,1200)-120;
      ctx.beginPath();ctx.moveTo(x,300);ctx.lineTo(x+65,218+(i%3)*19);ctx.lineTo(x+142,300);ctx.closePath();ctx.fill();
    }

    // Distant forest x0.3, near trees and broken rock silhouettes x0.6.
    const midScroll=worldDistance*WORLD_PIXELS_PER_METRE*.3;
    const nearScroll=worldDistance*WORLD_PIXELS_PER_METRE*.6;
    drawFeatureField(farField,midScroll,350,'#0a1a28','far');
    drawFeatureField(midField,nearScroll,412,'#07121c','mid');
    drawFeatureField(nearField,nearScroll*1.02,GROUND+1,'#050c13','near');

    // Layered, slow mist gives depth without obscuring the characters.
    if(VISUAL_SETTINGS.ambientEffects) for(let band=0;band<3;band++){
      const mistX=mod(-worldDistance*WORLD_PIXELS_PER_METRE*(.12+band*.05)+band*370,1500)-260;
      const mist=ctx.createLinearGradient(0,260+band*42,0,355+band*42);
      mist.addColorStop(0,'rgba(95,133,166,0)');
      mist.addColorStop(.5,'rgba(105,148,178,'+(.035+band*.012)+')');
      mist.addColorStop(1,'rgba(95,133,166,0)');
      ctx.fillStyle=mist;ctx.fillRect(mistX,250+band*38,520,100);
    }

    // Ground x1.0: full-width surface, with non-repeating dirt, cracks, stones and tufts.
    const floor=ctx.createLinearGradient(0,GROUND,0,H);
    floor.addColorStop(0,'#182a2d');floor.addColorStop(.3,'#101b22');floor.addColorStop(1,'#050a11');
    ctx.fillStyle=floor;ctx.fillRect(0,GROUND,W,H-GROUND);
    ctx.fillStyle='rgba(132,165,171,.30)';ctx.fillRect(0,GROUND,W,2);
    const groundOffset=worldDistance*WORLD_PIXELS_PER_METRE;
    const spacing=38,first=Math.floor(groundOffset/spacing)-2;
    for(let tile=first;tile<first+Math.ceil(W/spacing)+5;tile++){
      const x=tile*spacing-groundOffset;
      const a=noise(tile,21),b=noise(tile,29),c=noise(tile,37);
      const y=GROUND+9+b*77;
      if(a>.26){
        ctx.fillStyle='rgba(82,107,112,'+(.08+c*.13)+')';
        ctx.beginPath();ctx.ellipse(x+spacing*.45,y,2+a*7,1+b*2,.08,0,TAU);ctx.fill();
      }
      if(a>.78){
        ctx.strokeStyle='rgba(4,8,13,.5)';ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(x+9,y-5);ctx.bezierCurveTo(x+14,y-2,x+18,y+1,x+24,y+2);ctx.stroke();
      }
      if(c>.76){
        ctx.strokeStyle='rgba(102,143,133,.28)';ctx.lineWidth=1.2;ctx.lineCap='round';
        ctx.beginPath();ctx.moveTo(x+13,GROUND+5);
        ctx.quadraticCurveTo(x+8,GROUND-2-b*5,x+5,GROUND-5-b*6);
        ctx.moveTo(x+13,GROUND+5);ctx.quadraticCurveTo(x+18,GROUND-2-a*6,x+21,GROUND-7-a*4);
        ctx.stroke();
      }
    }

    // Occasional soft foreground branches and blurred grass, moving slightly faster than the ground.
    const foreOffset=worldDistance*WORLD_PIXELS_PER_METRE*1.12;
    ctx.save();ctx.globalAlpha=.34;ctx.filter='blur(2px)';
    for(let tile=-1;tile<3;tile++){
      const base=tile*640-mod(foreOffset,640);
      const seed=Math.floor((foreOffset+tile*640)/640);
      if(noise(seed,73)>.34){
        ctx.fillStyle='#02070d';ctx.beginPath();ctx.moveTo(base+30,GROUND+70);
        ctx.bezierCurveTo(base+90,GROUND+25,base+120,GROUND-28,base+184,GROUND-46);
        ctx.bezierCurveTo(base+144,GROUND+8,base+110,GROUND+42,base+68,GROUND+92);ctx.closePath();ctx.fill();
      }
      if(noise(seed,79)>.2){
        ctx.fillStyle='#02070d';ctx.beginPath();ctx.moveTo(base+400,GROUND+50);
        ctx.bezierCurveTo(base+388,GROUND+5,base+406,GROUND-24,base+435,GROUND-64);
        ctx.bezierCurveTo(base+430,GROUND-12,base+426,GROUND+22,base+455,GROUND+70);ctx.closePath();ctx.fill();
      }
    }
    ctx.filter='none';ctx.restore();

    const haze=ctx.createLinearGradient(0,GROUND-95,0,GROUND+18);
    haze.addColorStop(0,'rgba(0,0,0,0)');haze.addColorStop(1,'rgba(113,151,165,.12)');
    ctx.fillStyle=haze;ctx.fillRect(0,GROUND-95,W,113);
  }

  function drawFoot(x,y,direction=1,scale=1) {
    ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
    ctx.beginPath(); ctx.moveTo(-6,-3); ctx.bezierCurveTo(-2,-9,5,-8,9,-4);
    ctx.bezierCurveTo(15,-2,22,-1,25,2); ctx.bezierCurveTo(19,7,7,7,-2,4);
    ctx.bezierCurveTo(-7,3,-9,0,-6,-3); ctx.closePath(); fillPath(); ctx.restore();
  }
  const RUN_FRAMES = Array.from({length:8},(_,i)=>{
    const p=i/8*TAU, sn=Math.sin(p), cs=Math.cos(p);
    const lift=Math.max(0,sn);
    return {
      fx:cs*42, fy:-lift*32,
      fkx:cs*19+8, fky:-34-lift*10,
      bx:-cs*39, by:-Math.max(0,-sn)*29,
      bkx:-cs*18-7, bky:-34-Math.max(0,-sn)*9,
      arm:sn*24, elbow:sn*11
    };
  });
  function sampleRunFrame(phase){
    const p=mod(phase,8),i=Math.floor(p),t=p-i;
    const t2=t*t,t3=t2*t;
    const keys=['fx','fy','fkx','fky','bx','by','bkx','bky','arm','elbow'],out={};
    const cat=(a,b,c,d)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);
    for(const key of keys)out[key]=cat(RUN_FRAMES[(i+7)%8][key],RUN_FRAMES[i][key],RUN_FRAMES[(i+1)%8][key],RUN_FRAMES[(i+2)%8][key]);
    return out;
  }
  function drawHuman(x,ground,phase,motion,fallProgress=0,boost=false,recoveryProgress=0){
    const active=clamp(motion,0,1);
    const pose=sampleRunFrame(phase);
    const lerp=(a,b,t)=>a+(b-a)*t;
    const fx=lerp(15,pose.fx,active),fy=lerp(0,pose.fy,active);
    const fkx=lerp(17,pose.fkx,active),fky=lerp(-31,pose.fky,active);
    const bx=lerp(-14,pose.bx,active),by=lerp(0,pose.by,active);
    const bkx=lerp(-12,pose.bkx,active),bky=lerp(-30,pose.bky,active);
    const arm=pose.arm*active,elbow=pose.elbow*active;
    const bob=active*(Math.abs(Math.sin(phase/8*TAU*2))*3.2)+(boost?active*2:0);
    const fall=smooth(0,.52,fallProgress);
    withSilhouette('rgba(174,211,235,.42)',()=>{
      ctx.strokeStyle='rgba(178,214,236,.52)';ctx.lineWidth=1.25;
      ctx.translate(x,ground+bob+fall*7);
      const downPose=fallProgress>0?fallProgress:(recoveryProgress>0?1-smooth(0,1,recoveryProgress):0);
      if(downPose>.025){
        ctx.save();ctx.translate(-downPose*12,downPose*10);ctx.rotate(downPose*.95);
        // Compact trip pose: head stays attached to the shoulders as the torso pitches down.
        taperedBezier(-17,-57,-33,-47,-42,-29,-49,-14,18,12);
        taperedBezier(13,-51,30,-38,40,-25,49,-17,13,8);
        ctx.beginPath();ctx.moveTo(-17,-70);
        ctx.bezierCurveTo(-14,-86,1,-94,16,-88);
        ctx.bezierCurveTo(25,-83,25,-70,17,-60);
        ctx.bezierCurveTo(7,-53,-9,-57,-17,-70);ctx.closePath();fillPath();
        taperedBezier(-8,-79,-1,-88,8,-91,16,-97,10,8);
        ctx.beginPath();ctx.moveTo(9,-108);
        ctx.bezierCurveTo(20,-113,28,-105,25,-94);
        ctx.bezierCurveTo(22,-84,12,-82,5,-89);
        ctx.bezierCurveTo(1,-96,3,-104,9,-108);ctx.closePath();fillPath();
        taperedBezier(8,-67,22,-77,32,-81,38,-94,9,6);
        taperedBezier(-17,-66,-29,-63,-39,-53,-51,-47,9,6);
        ctx.restore();
      } else {
        // The rear arm and rear leg are drawn first; both retain a separate rim edge.
        taperedBezier(-4,-77,-12,-63,bkx-5,bky-8,bx,by,17,12);
        drawFoot(bx,by,1,.82);
        taperedBezier(1,-91,-10+arm*.35,-78,-18+arm,-62,-21+arm*1.2,-49,9,6);
        taperedBezier(-21+arm*1.2,-49,-23+arm*1.25,-43,-24+arm*1.3,-39,-24+arm*1.3,-36,6,4);

        // Torso, pelvis, neck and skull form one continuous human profile.
        ctx.beginPath();ctx.moveTo(-13,-49);
        ctx.bezierCurveTo(-22,-59,-19,-75,-13,-88);
        ctx.bezierCurveTo(-9,-102,7,-111,20,-102);
        ctx.bezierCurveTo(30,-94,27,-81,20,-69);
        ctx.bezierCurveTo(16,-61,22,-52,24,-45);
        ctx.bezierCurveTo(11,-36,-5,-37,-16,-43);
        ctx.closePath();fillPath();
        // Chest-to-head neck is integrated, not a floating circle on a thin line.
        ctx.beginPath();ctx.moveTo(9,-102);
        ctx.bezierCurveTo(9,-111,12,-118,17,-123);
        ctx.lineTo(25,-120);ctx.bezierCurveTo(24,-111,27,-104,29,-99);
        ctx.closePath();fillPath();
        ctx.beginPath();ctx.moveTo(13,-135);
        ctx.bezierCurveTo(17,-146,31,-148,40,-139);
        ctx.bezierCurveTo(46,-133,44,-121,37,-116);
        ctx.bezierCurveTo(30,-111,18,-116,13,-124);
        ctx.bezierCurveTo(10,-128,11,-132,13,-135);ctx.closePath();fillPath();
        // Nose and jaw point in the direction of travel.
        ctx.beginPath();ctx.moveTo(40,-134);ctx.quadraticCurveTo(47,-130,49,-125);
        ctx.quadraticCurveTo(42,-123,37,-125);ctx.closePath();fillPath();

        // Near arm swings opposite the near leg and remains visible over the torso.
        taperedBezier(13,-91,24+arm*.35,-80,28+arm,-64,31+arm*1.25,-50,11,8);
        taperedBezier(31+arm*1.25,-50,34+arm*1.2,-45,37+arm*1.1,-40,38+arm,-36,7,4.5);
        ctx.beginPath();ctx.ellipse(39+arm,-35,4.2,5.4,.2,0,TAU);ctx.closePath();fillPath();

        taperedBezier(-1,-48,2,-43,fkx-6,fky-8,fkx,fky,18,13);
        taperedBezier(fkx,fky,fkx+9,-20,fx-5,fy-8,fx,fy,13,8);
        drawFoot(fx,fy,1,.88);
        // Subtle shoulder/back rim light separates overlapping limbs without adding clothing.
        ctx.strokeStyle='rgba(171,213,239,.28)';ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(-11,-86);ctx.bezierCurveTo(-2,-105,14,-113,26,-105);ctx.stroke();
      }
    });
  }
  function drawRunnerDust(x,ground,phase,motion){
    if(motion<.25)return;
    const t=mod(phase,8),nearGround=(t<1.1||t>4.9&&t<6.2);
    if(!nearGround)return;
    ctx.save();ctx.globalAlpha=.18*motion;ctx.fillStyle='#a7b8c2';
    for(let i=0;i<4;i++){
      const dx=mod(i*17+worldDistance*18,52),dy=3+((i*7)%9);
      ctx.beginPath();ctx.ellipse(x-17-dx,ground-dy,3+i*.8,1.5+i*.4,-.12,0,TAU);ctx.fill();
    }
    ctx.restore();
  }

  function drawEyes(points,intensity=0){
    const level=typeof intensity==='boolean'?(intensity?1:0):clamp(intensity,0,1);
    ctx.save();ctx.shadowColor='rgba(255,28,54,'+(.35+level*.65)+')';ctx.shadowBlur=VISUAL_SETTINGS.glowEffects?7+level*27:0;
    ctx.fillStyle=!VISUAL_SETTINGS.glowEffects?'#713441':level>.72?'#ffdae0':level>.35?'#ff8390':'#bd4458';
    for(const p of points){ctx.beginPath();ctx.ellipse(p[0],p[1],p[2]||4,p[3]||2.7,p[4]||0,0,TAU);ctx.fill();}
    ctx.restore();
  }

  function drawSlime(x,ground,time,danger) {
    const pulse=Math.sin(time*4.5), squash=1+pulse*.06, lift=Math.max(0,Math.sin(time*4.5+1.1))*5;
    withSilhouette(danger?'rgba(255,45,65,.52)':'rgba(120,195,202,.20)',()=>{
      ctx.translate(x,ground-lift);ctx.scale(1.04*squash,.98/squash);
      ctx.beginPath();ctx.moveTo(-48,3);
      ctx.bezierCurveTo(-56,-18,-39,-45,-13,-55);
      ctx.bezierCurveTo(4,-66,20,-58,34,-44);
      ctx.bezierCurveTo(52,-28,56,-5,48,5);
      ctx.bezierCurveTo(42,14,22,12,10,11);
      ctx.bezierCurveTo(-7,17,-34,15,-48,3);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(-44,2);ctx.bezierCurveTo(-35,17,-18,19,-5,12);
      ctx.bezierCurveTo(8,22,30,17,46,5);ctx.bezierCurveTo(33,30,-25,31,-44,2);ctx.closePath();ctx.fill();
      drawEyes([[-12,-22,4.5,3.2,-.1],[13,-22,4.5,3.2,.1]],danger);
    });
  }

  // A towering demon king replaces the soft opening slime.
  function drawDemonKing(x,ground,time,danger,scale=1,roaring=false,glowLevel=0.35){
    const cycle=mod(time,1.34)/1.34;
    const crouch=cycle<.14?1-smooth(0,.14,cycle):0;
    const leap=cycle>=.14&&cycle<.34?Math.sin((cycle-.14)/.20*Math.PI):0;
    const swipe=cycle>=.34&&cycle<.49?Math.sin((cycle-.34)/.15*Math.PI):0;
    const landing=cycle>=.49&&cycle<.62?Math.sin((cycle-.49)/.13*Math.PI):0;
    const stride=time*8.8;
    const wingBeat=Math.sin(time*5.4+leap*.8);
    const mantleLag=Math.sin(time*5.4-0.8)*.07;
    const tailLag=Math.sin(time*6.2-1.3)*13;
    const bob=Math.sin(stride)*3.6 + leap*31 - crouch*8 - landing*5 + (roaring?-5:0);
    const lean=.12+leap*.11+swipe*.08-landing*.03;
    ctx.save();
    const aura=ctx.createRadialGradient(x+40*scale,ground-155*scale,4,x+40*scale,ground-155*scale,205*scale);
    aura.addColorStop(0,'rgba(140,8,27,'+(VISUAL_SETTINGS.glowEffects?.10+glowLevel*.17:0)+')');
    aura.addColorStop(.5,'rgba(70,3,16,'+(VISUAL_SETTINGS.glowEffects?.06+glowLevel*.10:0)+')');
    aura.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=aura;ctx.fillRect(x-210*scale,ground-350*scale,480*scale,380*scale);
    ctx.restore();

    withSilhouette(danger?'rgba(255,20,43,.92)':'rgba(143,25,48,.58)',()=>{
      ctx.strokeStyle=danger?'rgba(255,55,77,.88)':'rgba(144,34,54,.66)';
      ctx.lineWidth=1.3;
      ctx.translate(x,ground-bob);
      ctx.scale(scale,scale);
      ctx.rotate(lean);

      // Far wing: a partly opened, tattered membrane trails behind the shoulder.
      ctx.save();ctx.translate(-23,-161);ctx.rotate(-.16+wingBeat*.22+leap*.28);
      ctx.beginPath();ctx.moveTo(5,4);
      ctx.bezierCurveTo(-30,-33,-68,-86,-126,-136);
      ctx.bezierCurveTo(-111,-100,-98,-78,-83,-61);
      ctx.bezierCurveTo(-117,-88,-143,-91,-167,-84);
      ctx.bezierCurveTo(-136,-67,-117,-42,-96,-22);
      ctx.bezierCurveTo(-129,-40,-156,-34,-183,-13);
      ctx.bezierCurveTo(-141,-4,-114,11,-85,20);
      ctx.bezierCurveTo(-122,19,-145,37,-159,61);
      ctx.bezierCurveTo(-109,57,-69,40,-25,21);
      ctx.closePath();fillPath();
      ctx.strokeStyle='rgba(190,45,67,.48)';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-84,-83,-126,-136);
      ctx.moveTo(0,0);ctx.quadraticCurveTo(-108,-35,-183,-13);
      ctx.moveTo(0,0);ctx.quadraticCurveTo(-95,13,-159,61);ctx.stroke();
      ctx.restore();

      // Torn mantle streams backward from the neck and shoulder, with delayed motion.
      ctx.save();ctx.translate(-16,-145);ctx.rotate(mantleLag);
      ctx.beginPath();ctx.moveTo(8,-3);
      ctx.bezierCurveTo(-39,-20,-75,-44,-126,-75);
      ctx.bezierCurveTo(-112,-45,-125,-15,-151,11);
      ctx.bezierCurveTo(-123,2,-106,15,-117,37);
      ctx.bezierCurveTo(-91,27,-74,43,-81,63);
      ctx.bezierCurveTo(-51,50,-29,37,-9,22);
      ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(-14,5);
      ctx.bezierCurveTo(-54,16,-79,44,-106,67);
      ctx.bezierCurveTo(-72,62,-56,78,-54,95);
      ctx.bezierCurveTo(-28,72,-7,53,9,30);ctx.closePath();fillPath();
      ctx.restore();

      // Long, flexible tail with a sharp arrowhead tip.
      ctx.save();ctx.rotate(mantleLag*.4);
      ctx.beginPath();ctx.moveTo(-23,-71);
      ctx.bezierCurveTo(-79,-61,-106,-20,-137,-32);
      ctx.bezierCurveTo(-157,-42,-150,-70,-130,-87);
      ctx.bezierCurveTo(-140,-62,-129,-48,-116,-54);
      ctx.bezierCurveTo(-86,-70,-90,-100,-56,-109);
      ctx.bezierCurveTo(-28,-116,-17,-94,-23,-71);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(-130,-83+tailLag*.18);
      ctx.bezierCurveTo(-153,-110,-151,-130,-137,-151);
      ctx.bezierCurveTo(-139,-122,-123,-114,-111,-131);
      ctx.bezierCurveTo(-110,-107,-118,-91,-130,-83);ctx.closePath();fillPath();
      ctx.restore();

      // Rear digitigrade leg bends backward; the hock and long heel read clearly in profile.
      const backSwing=Math.sin(stride+Math.PI)*27;
      const backLift=Math.max(0,Math.cos(stride+Math.PI))*15;
      taperedBezier(-16,-96,-35,-76,-42+backSwing*.35,-53,-51+backSwing,-24-backLift,34,19);
      taperedBezier(-51+backSwing,-24-backLift,-48+backSwing*.7,-14,-36+backSwing*.65,-5,-17+backSwing*.6,-2,19,11);
      drawFoot(-17+backSwing*.6,-2,1,1.0);

      // Main torso: a hunched, muscular side profile, not a front-facing symmetrical cutout.
      ctx.beginPath();ctx.moveTo(-27,-151);
      ctx.bezierCurveTo(-58,-152,-65,-132,-53,-112);
      ctx.bezierCurveTo(-47,-94,-27,-81,-7,-76);
      ctx.bezierCurveTo(14,-71,39,-83,48,-103);
      ctx.bezierCurveTo(59,-123,45,-150,22,-164);
      ctx.bezierCurveTo(2,-176,-14,-167,-27,-151);ctx.closePath();fillPath();
      // Raised back ridge and mane streamers.
      ctx.beginPath();ctx.moveTo(-40,-151);
      ctx.bezierCurveTo(-57,-176,-78,-194,-103,-198);
      ctx.bezierCurveTo(-83,-178,-74,-159,-58,-143);
      ctx.bezierCurveTo(-85,-155,-102,-151,-120,-137);
      ctx.bezierCurveTo(-91,-132,-66,-122,-46,-126);ctx.closePath();fillPath();
      for(let i=0;i<4;i++){
        const yy=-163+i*14;
        ctx.beginPath();ctx.moveTo(-37,yy);
        ctx.bezierCurveTo(-61,yy-7,-73,yy+4,-88,yy+19);
        ctx.bezierCurveTo(-62,yy+16,-46,yy+12,-29,yy+5);ctx.closePath();fillPath();
      }

      // Partially unfolded near wing: bone-like spars and a torn outer edge.
      ctx.save();ctx.translate(-11,-159);ctx.rotate(-.05+wingBeat*.34+leap*.35);
      ctx.beginPath();ctx.moveTo(0,0);
      ctx.bezierCurveTo(5,-39,25,-80,73,-120);
      ctx.bezierCurveTo(63,-91,57,-71,48,-53);
      ctx.bezierCurveTo(78,-79,106,-82,126,-73);
      ctx.bezierCurveTo(99,-55,84,-36,68,-19);
      ctx.bezierCurveTo(104,-35,127,-24,139,-4);
      ctx.bezierCurveTo(91,-5,63,8,34,25);
      ctx.bezierCurveTo(20,21,8,12,0,0);ctx.closePath();fillPath();
      ctx.strokeStyle='rgba(194,48,69,.45)';ctx.lineWidth=1.15;
      ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(37,-66,73,-120);
      ctx.moveTo(0,0);ctx.quadraticCurveTo(68,-45,126,-73);
      ctx.moveTo(0,0);ctx.quadraticCurveTo(65,-15,139,-4);ctx.stroke();
      ctx.restore();

      // Chest and shoulder rise toward the head, reinforcing the forward hunch.
      ctx.beginPath();ctx.moveTo(4,-158);
      ctx.bezierCurveTo(16,-181,42,-184,58,-165);
      ctx.bezierCurveTo(73,-151,73,-126,56,-112);
      ctx.bezierCurveTo(41,-104,23,-116,10,-130);
      ctx.closePath();fillPath();

      // Far arm hangs lower; the near arm thrusts forward and opens its hooked claws.
      const reach=swipe*34+(roaring?24:0);
      taperedBezier(24,-157,40,-146,44,-126,57,-111,21,14);
      taperedBezier(57,-111,67,-101,70,-92,76,-83,15,9);
      drawClaw(76,-83,0.72);
      taperedBezier(42,-166,58,-156,73+reach*.35,-145,90+reach,-150,24,15);
      taperedBezier(90+reach,-150,106+reach,-151,115+reach,-141,124+reach,-134,16,9);
      drawClaw(124+reach,-134,1.0+swipe*.2);

      // Reverse-jointed front leg drives forward while the rear leg recovers.
      const frontSwing=Math.sin(stride)*29;
      const frontLift=Math.max(0,Math.cos(stride))*17;
      taperedBezier(9,-91,26,-75,34+frontSwing*.38,-50,48+frontSwing,-26-frontLift,37,22);
      taperedBezier(48+frontSwing,-26-frontLift,52+frontSwing*.55,-15,45+frontSwing*.45,-5,66+frontSwing*.42,-2,22,13);
      drawFoot(66+frontSwing*.42,-2,1,1.05);

      // Neck flows directly into the skull and muzzle; only one eye dominates the profile.
      taperedBezier(35,-169,48,-190,64,-196,75,-205,27,18);
      ctx.beginPath();ctx.moveTo(55,-199);
      ctx.bezierCurveTo(57,-224,77,-245,101,-245);
      ctx.bezierCurveTo(121,-244,134,-228,131,-208);
      ctx.bezierCurveTo(129,-192,140,-181,151,-174);
      ctx.bezierCurveTo(136,-164,112,-164,97,-176);
      ctx.bezierCurveTo(79,-176,64,-182,55,-199);ctx.closePath();fillPath();
      // Snout and lower jaw project toward the right; no mirrored frontal face.
      ctx.beginPath();ctx.moveTo(112,-210);
      ctx.bezierCurveTo(132,-220,158,-215,171,-204);
      ctx.bezierCurveTo(160,-194,142,-190,123,-194);
      ctx.bezierCurveTo(117,-198,112,-203,112,-210);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(124,-187);
      ctx.bezierCurveTo(141,-188,158,-183,164,-175);
      ctx.bezierCurveTo(144,-169,126,-174,113,-181);ctx.closePath();fillPath();

      // Swept-back crown horns and a mane of sharply curved spines.
      ctx.beginPath();ctx.moveTo(70,-233);
      ctx.bezierCurveTo(51,-250,32,-271,35,-302);
      ctx.bezierCurveTo(53,-282,68,-273,78,-251);
      ctx.bezierCurveTo(73,-280,83,-310,103,-325);
      ctx.bezierCurveTo(98,-291,109,-266,117,-244);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(94,-239);
      ctx.bezierCurveTo(111,-268,136,-282,160,-278);
      ctx.bezierCurveTo(137,-258,133,-238,117,-222);
      ctx.bezierCurveTo(141,-238,159,-239,181,-229);
      ctx.bezierCurveTo(155,-211,133,-207,112,-208);ctx.closePath();fillPath();
      for(let i=0;i<5;i++){
        const sx=62+i*13,sy=-239-i*2;
        ctx.beginPath();ctx.moveTo(sx,sy);
        ctx.bezierCurveTo(sx-7,sy-23-i*2,sx-2,sy-37-i*2,sx+12,sy-48-i*2);
        ctx.bezierCurveTo(sx+6,sy-24,sx+11,sy-12,sx+18,sy-4);ctx.closePath();fillPath();
      }
      drawEyes([[119,-218,6.5,3.8,.04]],glowLevel);
      // Teeth are only a restrained silhouette edge, never graphic.
      ctx.strokeStyle='rgba(246,220,220,.38)';ctx.lineWidth=1.1;
      ctx.beginPath();ctx.moveTo(137,-183);ctx.lineTo(141,-177);ctx.lineTo(145,-183);ctx.stroke();
      if(roaring){
        ctx.save();ctx.shadowColor='#ff203e';ctx.shadowBlur=20;ctx.fillStyle='rgba(255,44,65,.7)';
        ctx.beginPath();ctx.ellipse(153,-187,12,6,.06,0,TAU);ctx.fill();ctx.restore();
      }
    });

    // Landing shock and dust particles make contact with the ground readable.
    if(landing>.05){
      ctx.save();ctx.globalAlpha=landing*.45;ctx.strokeStyle='rgba(171,188,197,.5)';ctx.lineWidth=1.7;
      ctx.beginPath();ctx.moveTo(x-74*scale,ground-1);ctx.lineTo(x-105*scale,ground+7);
      ctx.moveTo(x+15*scale,ground);ctx.lineTo(x+55*scale,ground+6);
      ctx.moveTo(x+55*scale,ground+4);ctx.lineTo(x+72*scale,ground+13);ctx.stroke();
      for(let i=0;i<6;i++){
        const dx=(i-2.5)*15*scale,dy=(i%3)*4;
        ctx.fillStyle='rgba(171,188,197,.45)';ctx.beginPath();ctx.arc(x+dx,ground-8-dy,2+i%2,0,TAU);ctx.fill();
      }
      ctx.restore();
    }
    // A few ember particles trail from the torn mantle.
    if(VISUAL_SETTINGS.ambientEffects){
    ctx.save();
    for(let i=0;i<7;i++){
      const drift=mod(time*25+i*37,140);
      ctx.globalAlpha=(1-drift/140)*(.15+glowLevel*.3);
      ctx.fillStyle=i%2?'#ff5267':'#a3263c';ctx.shadowColor='#ff304d';ctx.shadowBlur=8;
      ctx.beginPath();ctx.ellipse(x-60*scale+mod(i*51+time*17,150)*scale,ground-30*scale-drift*scale,1.4,2.6,.2,0,TAU);ctx.fill();
    }
    ctx.restore();
    }
  }
  function drawClaw(x,y,scale=1){
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    ctx.beginPath();ctx.moveTo(-7,-6);
    ctx.bezierCurveTo(1,-17,15,-13,17,-3);
    ctx.bezierCurveTo(19,7,8,12,0,5);ctx.closePath();fillPath();
    for(let i=0;i<4;i++){
      const sx=7+i*2.2,sy=2+Math.abs(i-1.5)*2;
      taperedBezier(sx,sy,sx+8,sy+3,sx+13,sy+12,sx+18,sy+15,7,1.8);
    }
    ctx.restore();
  }

  function drawDemonRoar(x,ground,time,scale=1,glowLevel=1){
    // Front-facing roar is reserved exclusively for the caught/capture state.
    const flare=.85+.15*Math.sin(time*12);
    ctx.save();
    const aura=ctx.createRadialGradient(x,ground-170*scale,4,x,ground-170*scale,250*scale);
    aura.addColorStop(0,'rgba(176,4,31,.32)');aura.addColorStop(.55,'rgba(84,0,18,.18)');aura.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=aura;ctx.fillRect(x-260*scale,ground-380*scale,520*scale,400*scale);ctx.restore();
    withSilhouette('rgba(255,20,45,.98)',()=>{
      ctx.strokeStyle='rgba(255,55,75,.9)';ctx.lineWidth=1.5;
      ctx.translate(x,ground);ctx.scale(scale,scale);
      // Both wings open only for the roar, forming a broad crown-like outline.
      for(const side of [-1,1]){
        ctx.save();ctx.scale(side,1);ctx.rotate(-.04+Math.sin(time*8)*.025);
        ctx.beginPath();ctx.moveTo(16,-154);
        ctx.bezierCurveTo(54,-189,86,-239,144,-277);
        ctx.bezierCurveTo(133,-241,120,-214,101,-191);
        ctx.bezierCurveTo(150,-222,190,-210,215,-184);
        ctx.bezierCurveTo(169,-177,139,-155,116,-128);
        ctx.bezierCurveTo(163,-144,190,-122,198,-94);
        ctx.bezierCurveTo(135,-102,82,-107,28,-92);
        ctx.closePath();fillPath();
        ctx.strokeStyle='rgba(201,39,62,.55)';ctx.lineWidth=1.2;
        ctx.beginPath();ctx.moveTo(16,-154);ctx.quadraticCurveTo(88,-210,144,-277);
        ctx.moveTo(16,-154);ctx.quadraticCurveTo(111,-185,215,-184);
        ctx.moveTo(16,-154);ctx.quadraticCurveTo(105,-128,198,-94);ctx.stroke();
        ctx.restore();
      }
      // Mantle, chest, abdomen and planted legs.
      ctx.beginPath();ctx.moveTo(-35,-134);
      ctx.bezierCurveTo(-72,-118,-70,-88,-48,-72);
      ctx.bezierCurveTo(-29,-56,29,-56,48,-72);
      ctx.bezierCurveTo(70,-88,72,-118,35,-134);
      ctx.bezierCurveTo(19,-148,-19,-148,-35,-134);ctx.closePath();fillPath();
      taperedBezier(-19,-75,-38,-50,-42,-22,-53,-3,30,20);
      taperedBezier(19,-75,38,-50,42,-22,53,-3,30,20);
      drawFoot(-53,-2,1,1.2);drawFoot(53,-2,1,1.2);
      // Raised shoulders and forearms frame the roaring head.
      for(const side of [-1,1]){
        taperedBezier(side*38,-142,side*62,-161,side*83,-178,side*103,-190,28,16);
        taperedBezier(side*103,-190,side*119,-193,side*133,-180,side*145,-169,16,9);
        drawClaw(side*145,-169,1.15);
      }
      // Front-facing skull and broad jaw; only this state has paired glowing eyes.
      ctx.beginPath();ctx.moveTo(-49,-211);
      ctx.bezierCurveTo(-52,-248,-28,-273,0,-275);
      ctx.bezierCurveTo(28,-273,52,-248,49,-211);
      ctx.bezierCurveTo(45,-185,25,-169,0,-167);
      ctx.bezierCurveTo(-25,-169,-45,-185,-49,-211);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(-29,-188);
      ctx.bezierCurveTo(-17,-174,17,-174,29,-188);
      ctx.bezierCurveTo(24,-165,13,-154,0,-154);
      ctx.bezierCurveTo(-13,-154,-24,-165,-29,-188);ctx.closePath();fillPath();
      // Crown horns spread outward and curve upward.
      ctx.beginPath();ctx.moveTo(-30,-248);
      ctx.bezierCurveTo(-66,-258,-86,-287,-75,-318);
      ctx.bezierCurveTo(-54,-293,-36,-282,-20,-262);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(30,-248);
      ctx.bezierCurveTo(66,-258,86,-287,75,-318);
      ctx.bezierCurveTo(54,-293,36,-282,20,-262);ctx.closePath();fillPath();
      drawEyes([[-19,-223,7,4,0],[19,-223,7,4,0]],glowLevel*flare);
      ctx.save();ctx.shadowColor='#ff1e3d';ctx.shadowBlur=24;ctx.fillStyle='rgba(255,35,58,.8)';
      ctx.beginPath();ctx.ellipse(0,-184,12,7,0,0,TAU);ctx.fill();ctx.restore();
    });
  }

  function drawWolf(x,ground,time,danger) {
    const gait=time*11.2;
    withSilhouette(danger?'rgba(255,45,65,.55)':'rgba(151,190,220,.22)',()=>{
      ctx.translate(x,ground);
      ctx.beginPath();ctx.moveTo(-53,-54);ctx.bezierCurveTo(-83,-69,-97,-89,-112,-83);
      ctx.bezierCurveTo(-101,-75,-94,-61,-78,-55);ctx.bezierCurveTo(-69,-48,-65,-44,-53,-54);ctx.closePath();fillPath();
      for(const [hx,off] of [[-42,Math.PI],[31,0]]){
        const p=gait+off, fx=hx+Math.cos(p)*18, fy=-Math.max(0,Math.sin(p))*27;
        const kx=hx+(fx-hx)*.48+(hx<0?-12:10), ky=-24-Math.max(0,Math.sin(p)) * 9;
        taperedBezier(hx,-52,hx-4,-39,kx-5,ky-4,kx,ky,16,11);
        taperedBezier(kx,ky,kx+8,-16,fx-2,fy-8,fx,fy,11,7);
        drawFoot(fx,fy,1,.55);
      }
      ctx.beginPath();ctx.moveTo(-76,-53);ctx.bezierCurveTo(-73,-77,-48,-86,-22,-81);
      ctx.bezierCurveTo(2,-78,22,-73,42,-58);ctx.bezierCurveTo(52,-47,34,-38,14,-39);
      ctx.bezierCurveTo(-12,-33,-52,-36,-76,-53);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(16,-72);ctx.bezierCurveTo(25,-90,36,-102,53,-100);
      ctx.bezierCurveTo(67,-100,78,-91,83,-83);ctx.bezierCurveTo(93,-79,105,-80,112,-75);
      ctx.bezierCurveTo(101,-66,87,-64,72,-69);ctx.bezierCurveTo(59,-53,39,-48,24,-51);
      ctx.bezierCurveTo(17,-57,13,-64,16,-72);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(48,-95);ctx.bezierCurveTo(45,-111,54,-121,63,-113);
      ctx.bezierCurveTo(68,-105,64,-98,60,-91);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(69,-96);ctx.bezierCurveTo(73,-111,85,-113,87,-101);
      ctx.bezierCurveTo(86,-94,79,-89,75,-86);ctx.closePath();fillPath();
      drawEyes([[83,-88,4.2,2.4,.05]],danger);
      for(const [hx,off] of [[-35,0],[38,Math.PI]]){
        const p=gait+off+.35, fx=hx+Math.cos(p)*20, fy=-Math.max(0,Math.sin(p))*29;
        const kx=hx+(fx-hx)*.5+(hx<0?-10:13), ky=-24-Math.max(0,Math.sin(p))*8;
        taperedBezier(hx,-52,hx-4,-38,kx-5,ky-5,kx,ky,18,12);
        taperedBezier(kx,ky,kx+10,-16,fx-2,fy-7,fx,fy,12,8);
        drawFoot(fx,fy,1,.58);
      }
    });
  }
  function drawGolem(x,ground,time,danger) {
    const weight=Math.sin(time*3.4)*2.5;
    withSilhouette(danger?'rgba(255,45,65,.56)':'rgba(147,170,194,.19)',()=>{
      ctx.translate(x,ground+weight);
      taperedBezier(-40,-58,-52,-42,-54,-22,-58,-3,34,24);
      taperedBezier(39,-60,52,-43,56,-23,60,-2,34,25);
      drawFoot(-59,-1,1,1.3);drawFoot(61,-1,1,1.3);
      ctx.beginPath();ctx.moveTo(-60,-58);ctx.bezierCurveTo(-75,-86,-48,-112,-20,-108);
      ctx.bezierCurveTo(-4,-126,30,-113,44,-96);ctx.bezierCurveTo(70,-91,77,-62,57,-48);
      ctx.bezierCurveTo(54,-29,22,-28,3,-35);ctx.bezierCurveTo(-22,-26,-59,-34,-60,-58);ctx.closePath();fillPath();
      taperedBezier(-42,-86,-68,-76,-74,-49,-60,-34,29,25);
      taperedBezier(41,-88,65,-77,72,-51,59,-35,29,25);
      ctx.beginPath();ctx.moveTo(-74,-38);ctx.bezierCurveTo(-88,-27,-84,-10,-67,-7);
      ctx.bezierCurveTo(-53,-7,-48,-23,-57,-34);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(74,-39);ctx.bezierCurveTo(88,-27,83,-10,66,-7);
      ctx.bezierCurveTo(52,-8,48,-23,57,-35);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(-24,-103);ctx.bezierCurveTo(-32,-123,-21,-145,0,-148);
      ctx.bezierCurveTo(23,-151,39,-131,30,-106);ctx.bezierCurveTo(17,-96,-10,-95,-24,-103);ctx.closePath();fillPath();
      drawEyes([[-10,-122,5,3,0],[12,-122,5,3,0]],danger);
    });
  }
  function drawDragon(x,ground,time,danger) {
    const flap=Math.sin(time*5.2)*.62;
    withSilhouette(danger?'rgba(255,45,65,.58)':'rgba(157,173,209,.22)',()=>{
      ctx.translate(x,ground-2);
      ctx.beginPath();ctx.moveTo(-28,-45);ctx.bezierCurveTo(-56,-39,-76,-25,-100,-29);
      ctx.bezierCurveTo(-120,-32,-129,-45,-142,-47);ctx.bezierCurveTo(-131,-27,-113,-12,-89,-10);
      ctx.bezierCurveTo(-60,-6,-39,-20,-16,-21);ctx.closePath();fillPath();
      for(const side of [-1,1]){
        ctx.save();ctx.translate(-12,-73);ctx.scale(1,side);ctx.rotate(flap);
        ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-22,-29,-49,-72,-73,-106);
        ctx.bezierCurveTo(-61,-97,-45,-88,-37,-80);
        ctx.bezierCurveTo(-48,-103,-42,-117,-31,-122);
        ctx.bezierCurveTo(-23,-105,-16,-91,-9,-78);
        ctx.bezierCurveTo(-12,-101,0,-114,12,-115);
        ctx.bezierCurveTo(13,-92,16,-65,12,-42);
        ctx.bezierCurveTo(25,-62,42,-70,54,-63);
        ctx.bezierCurveTo(42,-37,23,-14,4,-2);ctx.closePath();fillPath();
        ctx.restore();
      }
      ctx.beginPath();ctx.moveTo(-42,-43);ctx.bezierCurveTo(-24,-65,6,-69,31,-53);
      ctx.bezierCurveTo(49,-40,40,-17,19,-13);ctx.bezierCurveTo(-5,-4,-38,-15,-42,-43);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(20,-54);ctx.bezierCurveTo(36,-77,35,-100,47,-119);
      ctx.bezierCurveTo(58,-136,78,-139,90,-127);ctx.bezierCurveTo(100,-119,106,-116,120,-114);
      ctx.bezierCurveTo(108,-104,95,-104,81,-108);ctx.bezierCurveTo(69,-92,66,-68,53,-48);
      ctx.bezierCurveTo(43,-37,29,-38,20,-54);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(60,-129);ctx.bezierCurveTo(57,-149,70,-157,79,-141);
      ctx.bezierCurveTo(80,-133,73,-128,70,-123);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(83,-129);ctx.bezierCurveTo(91,-147,101,-145,100,-130);
      ctx.bezierCurveTo(98,-124,91,-122,87,-120);ctx.closePath();fillPath();
      drawEyes([[103,-121,4.3,2.5,.05]],danger);
      for(const [hx,off] of [[-24,Math.PI],[25,0]]){
        const p=time*7+off, fx=hx+Math.cos(p)*11, fy=-Math.max(0,Math.sin(p))*14;
        taperedBezier(hx,-36,hx-9,-22,fx-9,-12,fx,fy,14,8);drawFoot(fx,fy,1,.5);
      }
    });
  }
  function drawShadow(x,ground,time,danger) {
    const surge=Math.sin(time*3.1)*5;
    withSilhouette(danger?'rgba(255,37,65,.65)':'rgba(117,145,183,.24)',()=>{
      ctx.translate(x,ground+surge);
      ctx.beginPath();ctx.moveTo(-56,-8);ctx.bezierCurveTo(-83,-24,-91,-58,-76,-83);
      ctx.bezierCurveTo(-72,-58,-55,-52,-48,-77);ctx.bezierCurveTo(-43,-108,-25,-129,-6,-124);
      ctx.bezierCurveTo(-20,-99,-10,-88,2,-111);ctx.bezierCurveTo(17,-145,40,-139,48,-115);
      ctx.bezierCurveTo(56,-91,71,-99,82,-119);ctx.bezierCurveTo(88,-87,78,-69,62,-56);
      ctx.bezierCurveTo(83,-50,92,-28,79,-10);ctx.bezierCurveTo(52,3,28,-10,13,-2);
      ctx.bezierCurveTo(-12,8,-35,5,-56,-8);ctx.closePath();fillPath();
      taperedBezier(-33,-76,-60,-69,-69,-39,-93,-31,24,9);
      taperedBezier(40,-77,63,-70,71,-45,92,-34,23,8);
      ctx.beginPath();ctx.moveTo(-90,-31);ctx.bezierCurveTo(-105,-29,-108,-17,-100,-12);
      ctx.bezierCurveTo(-93,-20,-87,-20,-84,-10);ctx.bezierCurveTo(-78,-21,-80,-29,-90,-31);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(91,-33);ctx.bezierCurveTo(105,-31,109,-18,100,-12);
      ctx.bezierCurveTo(94,-20,87,-20,83,-10);ctx.bezierCurveTo(78,-22,81,-30,91,-33);ctx.closePath();fillPath();
      drawEyes([[-9,-89,5,3,-.08],[20,-91,5,3,.08]],danger);
    });
  }
  function drawMonster(type,x,ground,time,danger,scale=1,roaring=false,glowLevel=.35){
    if(type==='demon'){if(roaring)drawDemonRoar(x,ground,animationTime,scale,glowLevel);else drawDemonKing(x,ground,time,danger,scale,false,glowLevel);}
    else if(type==='wolf'){ctx.save();ctx.translate(x,ground);ctx.scale(scale,scale);drawWolf(0,0,time,danger);ctx.restore();}
    else if(type==='golem'){ctx.save();ctx.translate(x,ground);ctx.scale(scale,scale);drawGolem(0,0,time,danger);ctx.restore();}
    else if(type==='dragon'){ctx.save();ctx.translate(x,ground);ctx.scale(scale,scale);drawDragon(0,0,time,danger);ctx.restore();}
    else if(type==='shadow'){ctx.save();ctx.translate(x,ground);ctx.scale(scale,scale);drawShadow(0,0,time,danger);ctx.restore();}
    else {ctx.save();ctx.translate(x,ground);ctx.scale(scale,scale);drawSlime(0,0,time,danger);ctx.restore();}
  }

  function drawSpeedLines(combo,running,stumbling,motion){
    if(combo<10||!running||stumbling||motion<.12)return;
    ctx.save();ctx.strokeStyle='rgba(159,222,239,'+Math.min(.42,.10+combo/150)+')';ctx.lineWidth=1.5;
    const phase=mod(worldDistance*WORLD_PIXELS_PER_METRE,168);
    for(let i=0;i<8;i++){
      const y=GROUND-25-i*18,x=PLAYER_X-115-mod(phase+i*23,182);
      ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x-18,y-1,x-33,y+1,x-55,y);ctx.stroke();
    }
    ctx.restore();
  }
  function readNumber(id,fallback=0){
    const el=document.getElementById(id);if(!el)return fallback;
    const match=el.textContent.replace(/,/g,'').match(/-?\d+(?:\.\d+)?/);
    return match?Number(match[0]):fallback;
  }
  function isVisible(id){const el=document.getElementById(id);return !!el&&!el.hidden;}
  function drawThreatAtmosphere(gap,time){
    const strength=clamp((19-gap)/19,0,1);
    if(strength<=0)return;
    const pulse=.72+.28*Math.sin(time*5.2);
    const edge=ctx.createRadialGradient(W/2,H/2,110,W/2,H/2,650);
    edge.addColorStop(.38,'rgba(72,0,12,0)');
    edge.addColorStop(1,'rgba(142,0,23,'+(strength*.44*pulse)+')');
    ctx.fillStyle=edge;ctx.fillRect(0,0,W,H);
    if(gap<8){
      ctx.save();ctx.globalAlpha=strength*.34*pulse;ctx.strokeStyle='#c41d39';ctx.lineWidth=2.2;
      for(let i=0;i<5;i++){
        const px=24+i*223+Math.sin(time*2+i)*12;
        ctx.beginPath();ctx.moveTo(px,0);ctx.bezierCurveTo(px+22,92,px-29,148,px+8,224);ctx.stroke();
      }
      ctx.restore();
    }
  }
  function drawDistantDemonEyes(gap,time,glow){
    const x=65+Math.max(0,24-gap)*5.7;
    const y=GROUND-165-Math.sin(time*1.7)*3;
    const alpha=.38+glow*.6;
    ctx.save();ctx.globalAlpha=alpha;ctx.shadowColor='#ff203e';ctx.shadowBlur=8+glow*22;
    ctx.fillStyle=glow>.7?'#ffdce0':'#ff5b70';
    ctx.beginPath();ctx.ellipse(x+4,y,4+glow*1.4,2.2,0,0,TAU);ctx.fill();
    ctx.beginPath();ctx.ellipse(x+17,y-2,4+glow*1.4,2.2,0,0,TAU);ctx.fill();
    ctx.restore();
  }
  function render(timestamp){
    const dt=lastFrame?Math.min(.05,Math.max(0,(timestamp-lastFrame)/1000)):0;
    lastFrame=timestamp;
    const topVisible=isVisible('topHud');
    const countdown=isVisible('countdownScreen');
    const paused=isVisible('pauseScreen')||isVisible('imeScreen')||document.hidden;
    const caught=isVisible('caughtScreen');
    const running=topVisible&&!countdown&&!paused&&!caught;
    const stumbling=running&&(document.getElementById('promptNote')?.textContent||'').startsWith('転倒中');
    const progress=readNumber('goalLabel',0);
    const gap=readNumber('gapLabel',25);
    const combo=readNumber('comboValue',0);
    if(stumbling&&!wasStumbling){stumbleTime=0;recoveryTime=0;}
    if(stumbling)stumbleTime+=dt;
    else{
      stumbleTime=0;
      if(wasStumbling)recoveryTime=.001;
      else if(recoveryTime>0)recoveryTime+=dt;
      if(recoveryTime>.34)recoveryTime=0;
    }
    wasStumbling=stumbling;

    if(topVisible&&!paused&&!countdown&&!caught&&!stumbling){
      const delta=hasProgressSample?Math.max(0,progress-previousProgress):0;
      if(progress+0.001<previousProgress){
        worldDistance=0;runnerVelocity=0;
      } else if(delta>0){
        worldDistance+=delta;
        runnerVelocity+=(clamp(delta/Math.max(dt,.016),0,5.2)-runnerVelocity)*Math.min(1,dt*12);
      }else{
        runnerVelocity+=(0-runnerVelocity)*Math.min(1,dt*9);
      }
      previousProgress=progress;hasProgressSample=true;
      animationTime+=dt;
    }else if(!topVisible&&!paused&&!countdown){
      // Showcase motion on the title page; pause/countdown screens remain still.
      animationTime+=dt*.42;
      runnerVelocity=0;
      previousProgress=progress;hasProgressSample=true;
    }else{
      runnerVelocity=0;previousProgress=progress;hasProgressSample=true;
    }

    const displayGap=caught?0:gap;
    const proximity=clamp((24-displayGap)/22,0,1);
    const reveal=smooth(0,1,proximity);
    const demonScale=.22+.92*reveal;
    const demonX=82+reveal*360;
    const glowLevel=VISUAL_SETTINGS.glowEffects?clamp(.12+proximity*.88+(caught?.3:0),0,1):0.04;
    const motion=stumbling?0:smooth(.08,.95,runnerVelocity);
    const boost=combo>=20&&running&&!stumbling;

    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);
    if(VISUAL_SETTINGS.screenShake&&stumbling&&stumbleTime<.24){const j=(.24-stumbleTime)*13;ctx.translate(Math.sin(animationTime*72)*j,Math.cos(animationTime*61)*j*.35);}
    drawBackground();
    if(VISUAL_SETTINGS.glowEffects)drawThreatAtmosphere(displayGap,animationTime);

    if(displayGap>23.2&&!caught){
      drawDistantDemonEyes(displayGap,animationTime,glowLevel);
    }else{
      drawMonster(monsterType,demonX,GROUND-2,animationTime,displayGap<=16,demonScale,caught||caught,glowLevel);
    }

    const runnerPhase=topVisible?mod(worldDistance/STRIDE_DISTANCE,1)*8:mod(animationTime/.60,1)*8;
    const fallProgress=stumbling?clamp(stumbleTime/.5,0,1):0;
    drawRunnerDust(PLAYER_X,GROUND+3,runnerPhase,motion);
    const recoveryProgress=recoveryTime>0?clamp(recoveryTime/.34,0,1):0;
    drawHuman(PLAYER_X,GROUND+3,runnerPhase,topVisible?motion:1,fallProgress,boost,recoveryProgress);
    drawSpeedLines(combo,running,stumbling,motion);

    // Contact shadow and a faint cool rim light keep the runner grounded and readable.
    const shadow=ctx.createRadialGradient(PLAYER_X,GROUND+6,2,PLAYER_X,GROUND+6,66);
    shadow.addColorStop(0,'rgba(92,142,165,.30)');shadow.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=shadow;ctx.fillRect(PLAYER_X-75,GROUND-6,150,45);
    if(caught){
      ctx.save();ctx.globalAlpha=.34+.12*Math.sin(animationTime*9);
      ctx.fillStyle='#a60020';ctx.fillRect(0,0,W,H);ctx.restore();
      // Closing claw silhouettes sweep in at the capture beat.
      withSilhouette('rgba(255,24,48,.95)',()=>{
        ctx.translate(PLAYER_X+14,GROUND-120);
        ctx.rotate(-.25+Math.sin(animationTime*7)*.05);
        drawClaw(-2,-35,2.1);
      });
    }
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
})();