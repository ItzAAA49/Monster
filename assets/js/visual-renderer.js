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

  const THEMES = [
    { name:'forest', sky:['#071322','#122432','#1b2b2d'], far:'#0b1b26', mid:'#0b171c', near:'#071014', ground:['#26382f','#0a1418'], moon:'rgba(205,231,239,.68)', haze:'rgba(104,153,165,.10)', accent:'rgba(120,191,187,.28)' },
    { name:'grassland', sky:['#0a1424','#1b2b3a','#23313a'], far:'#172637', mid:'#101c24', near:'#0a151b', ground:['#334038','#10181c'], moon:'rgba(222,230,238,.73)', haze:'rgba(149,170,180,.10)', accent:'rgba(163,187,165,.24)' },
    { name:'cave', sky:['#050910','#101923','#151b21'], far:'#111923', mid:'#0b1119', near:'#070c12', ground:['#202b30','#080d12'], moon:'rgba(0,0,0,0)', haze:'rgba(111,140,160,.08)', accent:'rgba(126,157,176,.18)' },
    { name:'volcanic', sky:['#100b12','#24171d','#261c20'], far:'#21151a', mid:'#130f14', near:'#0b0b10', ground:['#302326','#0a0b10'], moon:'rgba(223,161,139,.42)', haze:'rgba(180,90,78,.10)', accent:'rgba(222,104,79,.22)' },
    { name:'shadow', sky:['#020307','#06090f','#090b12'], far:'#080b13', mid:'#05070d', near:'#020408', ground:['#11151b','#020307'], moon:'rgba(0,0,0,0)', haze:'rgba(94,115,148,.06)', accent:'rgba(102,132,174,.16)' }
  ];
  const stageQuery = Number(new URLSearchParams(location.search).get('visualStage') || 1);
  const stageIndex = clamp((Number.isFinite(stageQuery) ? stageQuery : 1) - 1, 0, 4);
  const theme = THEMES[stageIndex];
  const MONSTERS = ['demon','wolf','golem','dragon','shadow'];
  const monsterType = MONSTERS[stageIndex];

  let animationTime = 0;
  let worldDistance = 0;
  let backgroundVelocity = 0;
  let previousProgress = 0;
  let wasStumbling = false;
  let stumbleTime = 0;
  let lastFrame = 0;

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
    const sky = ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,theme.sky[0]); sky.addColorStop(.54,theme.sky[1]); sky.addColorStop(1,theme.sky[2]);
    ctx.fillStyle=sky; ctx.fillRect(0,0,W,H);

    const farScroll = worldDistance * 80 * .14;
    if (theme.moon !== 'rgba(0,0,0,0)') {
      const moonX = 790 - mod(farScroll*.13, TILE);
      for (const x of [moonX, moonX-TILE, moonX+TILE]) {
        ctx.save(); ctx.shadowColor=theme.moon; ctx.shadowBlur=30; ctx.fillStyle=theme.moon;
        ctx.beginPath(); ctx.arc(x,100,31,0,TAU); ctx.fill(); ctx.restore();
      }
    }
    ctx.fillStyle=theme.far; ctx.beginPath(); ctx.moveTo(0,GROUND);
    for(let x=0;x<=W+4;x+=4){
      const wx=x+farScroll;
      const y=302+Math.sin(wx/TILE*TAU)*18+Math.sin(wx/TILE*TAU*3+.8)*9+Math.sin(wx/TILE*TAU*7+1.4)*4;
      ctx.lineTo(x,y);
    }
    ctx.lineTo(W,GROUND); ctx.closePath(); ctx.fill();
    drawFeatureField(farField,farScroll,329,theme.far,'far');
    const midScroll=worldDistance*80*.38;
    drawFeatureField(midField,midScroll,405,theme.mid,'mid');
    const nearScroll=worldDistance*80*.72;
    drawFeatureField(nearField,nearScroll,GROUND+1,theme.near,'near');

    const floor=ctx.createLinearGradient(0,GROUND,0,H);
    floor.addColorStop(0,theme.ground[0]); floor.addColorStop(1,theme.ground[1]);
    ctx.fillStyle=floor; ctx.fillRect(0,GROUND,W,H-GROUND);
    ctx.strokeStyle=theme.accent; ctx.lineWidth=2; ctx.beginPath();
    ctx.moveTo(0,GROUND+1); ctx.lineTo(W,GROUND+1); ctx.stroke();
    const groundScroll=worldDistance*80;
    const groundOffset=mod(groundScroll,TILE);
    for(const item of groundField){
      let x=item.x-groundOffset; if(x<-20)x+=TILE; else if(x>W+20)x-=TILE;
      if(x<-20||x>W+20) continue;
      if(item.kind>.64) drawGrass(x,GROUND+item.height*.8,4+item.height*.75,item.width*.7,'rgba(129,159,143,.30)');
      else {
        ctx.fillStyle='rgba(115,142,139,.20)'; ctx.beginPath();
        ctx.moveTo(x,GROUND+8); ctx.bezierCurveTo(x+3,GROUND+5,x+11,GROUND+6,x+14,GROUND+9);
        ctx.bezierCurveTo(x+10,GROUND+12,x+3,GROUND+12,x,GROUND+8); ctx.fill();
      }
    }
    const haze=ctx.createLinearGradient(0,GROUND-90,0,GROUND+12);
    haze.addColorStop(0,'rgba(0,0,0,0)'); haze.addColorStop(1,theme.haze);
    ctx.fillStyle=haze; ctx.fillRect(0,GROUND-90,W,102);
  }

  function drawFoot(x,y,direction=1,scale=1) {
    ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
    ctx.beginPath(); ctx.moveTo(-6,-3); ctx.bezierCurveTo(-2,-9,5,-8,9,-4);
    ctx.bezierCurveTo(15,-2,22,-1,25,2); ctx.bezierCurveTo(19,7,7,7,-2,4);
    ctx.bezierCurveTo(-7,3,-9,0,-6,-3); ctx.closePath(); fillPath(); ctx.restore();
  }
  function drawHuman(x,ground,time,fallProgress=0,boost=false) {
    const fall=smooth(0,.55,fallProgress)*(1-smooth(.68,1,fallProgress));
    const phase=time/0.62*TAU;
    const bob=Math.abs(Math.sin(phase*2))*(boost?4.8:3.2);
    withSilhouette('rgba(151,190,220,.22)',()=>{
      ctx.translate(x,ground+bob+fall*10);
      ctx.save(); ctx.rotate(.11+fall*.95);
      const hipY=-72;
      for(const side of [-1,1]){
        const swing=Math.sin(phase+(side===-1?0:Math.PI)+Math.PI)* (boost?34:29);
        const shoulderX=side*10, shoulderY=-124;
        const elbowX=shoulderX + swing*.48 + side*4 + fall*13;
        const elbowY=-100 + Math.max(0,Math.cos(phase+(side===-1?0:Math.PI)))*5 - fall*8;
        const wristX=shoulderX + swing + side*10 + fall*25;
        const wristY=-74 + Math.max(0,Math.sin(phase+(side===-1?0:Math.PI)))*5 - fall*12;
        taperedBezier(shoulderX,shoulderY,shoulderX+swing*.18,shoulderY+9,elbowX-3,elbowY-8,elbowX,elbowY,15,12);
        taperedBezier(elbowX,elbowY,elbowX+swing*.35,elbowY+7,wristX-3,wristY-8,wristX,wristY,12,8);
        ctx.beginPath(); ctx.moveTo(wristX-3,wristY-3); ctx.bezierCurveTo(wristX+2,wristY-8,wristX+8,wristY-5,wristX+8,wristY); ctx.bezierCurveTo(wristX+10,wristY+5,wristX+2,wristY+7,wristX-3,wristY+3); ctx.closePath(); fillPath();
      }
      for(const side of [-1,1]){
        const p=phase+(side===-1?0:Math.PI);
        const stride=Math.cos(p)*48;
        const lift=Math.max(0,Math.sin(p))*43 + Math.max(0,Math.sin(p+(side===-1?0:Math.PI)+.55))*5;
        const ankleX=stride + side*3;
        const ankleY=-lift;
        const kneeX=side*3 + stride*.43 + (stride>0?-13:15) + fall*8;
        const kneeY=-40 - lift*.20 + fall*3;
        const hipX=side*5, thisHipY=hipY;
        taperedBezier(hipX,thisHipY,hipX+stride*.12- side*3,-48,kneeX-7,kneeY-8,kneeX,kneeY,19,14);
        taperedBezier(kneeX,kneeY,kneeX+stride*.24+8,-25-lift*.18,ankleX-4,ankleY-8,ankleX,ankleY,14,9);
        drawFoot(ankleX,ankleY,1,.76);
      }
      ctx.beginPath(); ctx.moveTo(-14,-68);
      ctx.bezierCurveTo(-26,-82,-20,-106,-13,-121);
      ctx.bezierCurveTo(-9,-133,7,-139,20,-129);
      ctx.bezierCurveTo(31,-120,28,-103,20,-87);
      ctx.bezierCurveTo(15,-76,21,-65,15,-57);
      ctx.bezierCurveTo(5,-50,-13,-52,-20,-59);
      ctx.bezierCurveTo(-22,-62,-19,-66,-14,-68);
      ctx.closePath(); fillPath();
      taperedBezier(7,-128,11,-138,16,-140,21,-147,13,10);
      ctx.beginPath(); ctx.moveTo(18,-151);
      ctx.bezierCurveTo(18,-158,23,-163,30,-162);
      ctx.bezierCurveTo(37,-161,40,-155,38,-148);
      ctx.bezierCurveTo(36,-142,30,-139,24,-142);
      ctx.bezierCurveTo(20,-144,18,-147,18,-151);
      ctx.closePath(); fillPath();
      ctx.restore();
    });
  }

  function drawEyes(points,danger=false) {
    ctx.save(); ctx.shadowColor=danger?'rgba(255,42,61,.98)':'rgba(255,76,95,.86)'; ctx.shadowBlur=danger?23:14;
    ctx.fillStyle=danger?'#ffb0b4':'#ff7186';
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
  function drawDemonKing(x,ground,time,danger) {
    const breath=Math.sin(time*2.25)*2.3;
    const cloak=Math.sin(time*2.05)*.045;
    ctx.save();
    const aura=ctx.createRadialGradient(x+4,ground-132,8,x+4,ground-132,178);
    aura.addColorStop(0,danger?'rgba(150,8,25,.3)':'rgba(66,5,17,.2)');
    aura.addColorStop(.45,danger?'rgba(91,3,17,.16)':'rgba(38,3,13,.12)');
    aura.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=aura;ctx.fillRect(x-190,ground-310,390,340);
    ctx.restore();

    withSilhouette(danger?'rgba(255,20,45,.88)':'rgba(116,20,39,.48)',()=>{
      ctx.translate(x,ground+breath);
      ctx.scale(1.16,1.13);

      // Torn royal mantle, with an animated ragged hem.
      ctx.save();ctx.translate(-14,-108);ctx.rotate(cloak);
      ctx.beginPath();ctx.moveTo(-20,-46);
      ctx.bezierCurveTo(-67,-61,-98,-88,-130,-112);
      ctx.bezierCurveTo(-117,-78,-132,-50,-151,-24);
      ctx.bezierCurveTo(-128,-29,-116,-18,-121,2);
      ctx.bezierCurveTo(-105,-8,-91,0,-96,22);
      ctx.bezierCurveTo(-71,12,-59,31,-62,49);
      ctx.bezierCurveTo(-35,37,-21,28,-10,13);
      ctx.bezierCurveTo(4,-8,8,-28,-20,-46);ctx.closePath();fillPath();
      ctx.restore();

      // Barbed tail curling behind the legs.
      ctx.beginPath();ctx.moveTo(-28,-57);
      ctx.bezierCurveTo(-73,-48,-96,-22,-110,-35);
      ctx.bezierCurveTo(-125,-51,-111,-76,-91,-82);
      ctx.bezierCurveTo(-107,-61,-99,-48,-88,-50);
      ctx.bezierCurveTo(-69,-55,-66,-88,-42,-91);
      ctx.bezierCurveTo(-22,-94,-14,-76,-28,-57);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(-91,-80);
      ctx.bezierCurveTo(-104,-102,-99,-119,-87,-132);
      ctx.bezierCurveTo(-90,-111,-78,-106,-70,-119);
      ctx.bezierCurveTo(-69,-99,-78,-87,-91,-80);ctx.closePath();fillPath();

      // Heavy digitigrade legs and hooked feet.
      taperedBezier(-22,-78,-37,-56,-39,-25,-51,-5,29,20);
      taperedBezier(19,-78,33,-54,39,-26,46,-5,29,20);
      for(const side of [-1,1]){
        const fx=side*55;
        ctx.beginPath();ctx.moveTo(fx-14,-9);
        ctx.bezierCurveTo(fx-8,-20,fx+9,-18,fx+14,-7);
        ctx.bezierCurveTo(fx+10,5,fx-9,9,fx-17,2);ctx.closePath();fillPath();
        for(let claw=0;claw<3;claw++){
          const cx=fx+(claw-1)*8;
          ctx.beginPath();ctx.moveTo(cx-3,1);
          ctx.quadraticCurveTo(cx+2,5,cx+5,1);
          ctx.quadraticCurveTo(cx+8,10,cx+1,14);
          ctx.quadraticCurveTo(cx-2,8,cx-3,1);ctx.closePath();fillPath();
        }
      }

      // Broad armor-like shoulders, massive chest and narrow waist.
      ctx.beginPath();ctx.moveTo(-22,-145);
      ctx.bezierCurveTo(-45,-151,-57,-137,-60,-119);
      ctx.bezierCurveTo(-64,-101,-48,-85,-36,-78);
      ctx.bezierCurveTo(-22,-67,21,-67,37,-79);
      ctx.bezierCurveTo(54,-91,66,-111,57,-132);
      ctx.bezierCurveTo(49,-150,30,-153,15,-145);
      ctx.bezierCurveTo(5,-140,-8,-140,-22,-145);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(-39,-137);
      ctx.bezierCurveTo(-61,-159,-91,-158,-104,-139);
      ctx.bezierCurveTo(-89,-142,-79,-132,-73,-116);
      ctx.bezierCurveTo(-64,-104,-47,-106,-35,-119);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(35,-138);
      ctx.bezierCurveTo(56,-160,85,-155,99,-135);
      ctx.bezierCurveTo(82,-140,75,-128,70,-111);
      ctx.bezierCurveTo(59,-102,43,-108,31,-120);ctx.closePath();fillPath();

      // Shoulder horns and long clawed arms.
      for(const side of [-1,1]){
        ctx.save();ctx.translate(side*61,-132);ctx.scale(side,1);
        ctx.beginPath();ctx.moveTo(-2,0);
        ctx.bezierCurveTo(5,-18,15,-35,31,-45);
        ctx.bezierCurveTo(26,-23,24,-8,13,8);ctx.closePath();fillPath();
        ctx.beginPath();ctx.moveTo(4,-3);
        ctx.bezierCurveTo(21,-19,34,-20,45,-18);
        ctx.bezierCurveTo(31,-8,20,1,8,8);ctx.closePath();fillPath();
        ctx.restore();

        const sx=side*48;
        taperedBezier(sx,-132,sx+side*10,-112,sx+side*19,-91,sx+side*21,-77,25,18);
        taperedBezier(sx+side*21,-77,sx+side*24,-59,sx+side*31,-46,sx+side*35,-35,18,11);
        const hx=sx+side*35,hy=-35;
        ctx.beginPath();ctx.moveTo(hx-8,hy-5);
        ctx.bezierCurveTo(hx+1,hy-14,hx+12,hy-7,hx+11,hy+3);
        ctx.bezierCurveTo(hx+8,hy+13,hx-4,hy+12,hx-9,hy+5);ctx.closePath();fillPath();
        for(let finger=0;finger<4;finger++){
          const fx=hx+side*(finger*4-5),fy=hy+3+Math.abs(finger-1.5)*2;
          taperedBezier(fx,fy,fx+side*3,fy+8,fx+side*7,fy+15,fx+side*10,fy+19,7,1.8);
        }
      }

      // Neck and angular skull.
      taperedBezier(-3,-157,-1,-147,1,-142,8,-137,25,19);
      ctx.beginPath();ctx.moveTo(-15,-184);
      ctx.bezierCurveTo(-19,-201,-8,-219,12,-221);
      ctx.bezierCurveTo(34,-222,49,-207,48,-189);
      ctx.bezierCurveTo(47,-177,56,-166,49,-157);
      ctx.bezierCurveTo(38,-145,11,-147,-2,-157);
      ctx.bezierCurveTo(-12,-163,-18,-173,-15,-184);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(20,-163);
      ctx.bezierCurveTo(35,-168,52,-165,62,-157);
      ctx.bezierCurveTo(51,-149,35,-148,22,-153);ctx.closePath();fillPath();

      // Crown of enormous swept horns and smaller crown barbs.
      ctx.beginPath();ctx.moveTo(-9,-207);
      ctx.bezierCurveTo(-29,-220,-46,-240,-40,-263);
      ctx.bezierCurveTo(-29,-250,-17,-243,-13,-226);
      ctx.bezierCurveTo(-17,-250,-9,-268,5,-278);
      ctx.bezierCurveTo(1,-254,6,-232,11,-216);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(26,-211);
      ctx.bezierCurveTo(42,-232,57,-246,76,-246);
      ctx.bezierCurveTo(61,-231,57,-213,43,-199);
      ctx.bezierCurveTo(61,-211,79,-215,96,-208);
      ctx.bezierCurveTo(75,-194,58,-187,42,-183);ctx.closePath();fillPath();
      ctx.beginPath();ctx.moveTo(1,-218);
      ctx.bezierCurveTo(-2,-239,9,-256,22,-266);
      ctx.bezierCurveTo(17,-244,24,-230,29,-215);ctx.closePath();fillPath();
      for(const side of [-1,1]){
        ctx.save();ctx.translate(side*26,-207);ctx.scale(side,1);
        ctx.beginPath();ctx.moveTo(0,0);
        ctx.bezierCurveTo(6,-13,17,-20,29,-20);
        ctx.bezierCurveTo(19,-9,13,0,4,8);ctx.closePath();fillPath();
        ctx.restore();
      }
      drawEyes([[19,-190,5.3,3.1,.08],[38,-190,5.3,3.1,.08]],danger);
      ctx.save();ctx.shadowColor=danger?'rgba(255,15,40,.9)':'rgba(164,23,45,.55)';
      ctx.shadowBlur=danger?17:8;ctx.fillStyle=danger?'rgba(255,72,87,.9)':'rgba(154,32,52,.7)';
      ctx.beginPath();ctx.ellipse(7,-111,3.1,6,.2,0,TAU);ctx.fill();ctx.restore();
    });

    // Red embers drift around the king, never covering the silhouette.
    ctx.save();
    for(let i=0;i<9;i++){
      const drift=mod(time*22+i*43,155);
      const ex=x-92+mod(i*71+time*13,184);
      const ey=ground-30-drift;
      ctx.globalAlpha=(1-drift/155)*(danger ? .8 : .38);
      ctx.fillStyle=i%3===0?'#ff5361':'#9f1a31';
      ctx.shadowColor='#ff243f';ctx.shadowBlur=9;
      ctx.beginPath();ctx.ellipse(ex,ey,1.3+(i%3)*.45,2.5+(i%2),.25,0,TAU);ctx.fill();
    }
    ctx.restore();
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
  function drawMonster(type,x,ground,time,danger) {
    if(type==='demon') drawDemonKing(x,ground,time,danger);
    else if(type==='wolf') drawWolf(x,ground,time,danger);
    else if(type==='golem') drawGolem(x,ground,time,danger);
    else if(type==='dragon') drawDragon(x,ground,time,danger);
    else if(type==='shadow') drawShadow(x,ground,time,danger);
    else drawSlime(x,ground,time,danger);
  }

  function drawSpeedLines(combo,running,stumbling) {
    if(combo<10||!running||stumbling)return;
    ctx.save();ctx.strokeStyle='rgba(148,225,221,'+Math.min(.32,.08+combo/180)+')';ctx.lineWidth=1.6;
    const phase=mod(worldDistance*80,170);
    for(let i=0;i<7;i++){
      const y=GROUND-25-i*18, x=PLAYER_X-115-mod(phase+i*27,175);
      ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x-18,y-1,x-31,y+1,x-51,y);ctx.stroke();
    }
    ctx.restore();
  }
  function readNumber(id, fallback=0) {
    const el=document.getElementById(id); if(!el)return fallback;
    const match=el.textContent.replace(/,/g,'').match(/-?\d+(?:\.\d+)?/);
    return match?Number(match[0]):fallback;
  }
  function isVisible(id){const el=document.getElementById(id);return !!el&&!el.hidden;}

  function drawThreatAtmosphere(gap,time) {
    if(gap>=20)return;
    const strength=clamp((20-gap)/20,0,1);
    const pulse=.72+.28*Math.sin(time*5.2);
    const edge=ctx.createRadialGradient(W/2,H/2,120,W/2,H/2,620);
    edge.addColorStop(.42,'rgba(70,0,10,0)');
    edge.addColorStop(1,'rgba(112,0,18,'+(strength*.34*pulse)+')');
    ctx.fillStyle=edge;ctx.fillRect(0,0,W,H);
    if(gap<9){
      ctx.save();ctx.globalAlpha=strength*.26*pulse;ctx.strokeStyle='#a9152c';ctx.lineWidth=2;
      for(let i=0;i<4;i++){
        const px=35+i*247+Math.sin(time*2+i)*10;
        ctx.beginPath();ctx.moveTo(px,0);ctx.bezierCurveTo(px+22,92,px-29,148,px+8,224);ctx.stroke();
      }
      ctx.restore();
    }
  }

  function render(timestamp) {
    const dt=lastFrame?Math.min(.05,Math.max(0,(timestamp-lastFrame)/1000)):0;
    lastFrame=timestamp;
    const topVisible=isVisible('topHud');
    const running=topVisible&&!isVisible('countdownScreen')&&!isVisible('pauseScreen')&&!isVisible('imeScreen')&&!isVisible('caughtScreen')&&!document.hidden;
    const stumbleNote=(document.getElementById('promptNote')?.textContent||'').startsWith('転倒中');
    const stumbling=running&&stumbleNote;
    const progress=readNumber('goalLabel',0);
    const gap=readNumber('gapLabel',25);
    const combo=readNumber('comboValue',0);
    if(stumbling&&!wasStumbling)stumbleTime=0;
    if(stumbling)stumbleTime+=dt;
    if(!stumbling)stumbleTime=0;
    wasStumbling=stumbling;

    if(running){
      animationTime+=dt;
      if(stumbling){backgroundVelocity=0;previousProgress=progress;}
      else {
        const delta=Math.max(0,progress-previousProgress);
        const target=clamp(delta/Math.max(dt,.016),0,3.6);
        backgroundVelocity+=(target-backgroundVelocity)*Math.min(1,dt*(target>backgroundVelocity?5.2:8.5));
        worldDistance+=backgroundVelocity*dt;
        previousProgress=progress;
      }
    } else {
      backgroundVelocity=0; previousProgress=progress;
      if(!topVisible&&!document.hidden)animationTime+=dt*.22;
    }

    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,W,H);
    drawBackground();
    drawThreatAtmosphere(gap,animationTime);
    const monsterX=PLAYER_X-clamp(gap,0,40)/40*(PLAYER_X-42);
    drawMonster(monsterType,monsterX,GROUND-4,animationTime,gap<=15);
    const fallProgress=stumbling?clamp(stumbleTime/.5,0,1):0;
    const boost=combo>=20&&(document.getElementById('promptNote')?.textContent||'').includes('BOOST');
    drawHuman(PLAYER_X,GROUND+3,animationTime,fallProgress,boost);
    drawSpeedLines(combo,running,stumbling);

    const glow=ctx.createRadialGradient(PLAYER_X,GROUND+6,2,PLAYER_X,GROUND+6,62);
    glow.addColorStop(0,theme.accent);glow.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=glow;ctx.fillRect(PLAYER_X-70,GROUND-4,140,35);
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
})();