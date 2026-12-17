(() => {
'use strict';
const TAU=Math.PI*2,INK='#010309',RIM='rgba(171,214,239,.66)';
let glowOn=true;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function limb(ctx,a,b,w0,w1,edge,curve=0){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
 const c1={x:a.x+dx*.32+nx*curve,y:a.y+dy*.32+ny*curve},c2={x:a.x+dx*.72+nx*curve,y:a.y+dy*.72+ny*curve};
 const r0=w0*.5,r1=w1*.5;ctx.beginPath();ctx.moveTo(a.x+nx*r0,a.y+ny*r0);
 ctx.bezierCurveTo(c1.x+nx*r0,c1.y+ny*r0,c2.x+nx*r1,c2.y+ny*r1,b.x+nx*r1,b.y+ny*r1);
 ctx.quadraticCurveTo(b.x+nx*r1*.9,b.y+ny*r1*.9,b.x-nx*r1,b.y-ny*r1);
 ctx.bezierCurveTo(c2.x-nx*r1,c2.y-ny*r1,c1.x-nx*r0,c1.y-ny*r0,a.x-nx*r0,a.y-ny*r0);
 ctx.closePath();ctx.fillStyle=INK;ctx.fill();if(edge){ctx.strokeStyle=edge;ctx.lineWidth=1.1;ctx.stroke();}
}
function joint(ctx,x,y,rx,ry,edge){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fillStyle=INK;ctx.fill();if(edge){ctx.strokeStyle=edge;ctx.lineWidth=.9;ctx.stroke();}}
function contour(ctx,points,color,width=1){
 ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++){const p=points[i];if(p.length===4)ctx.quadraticCurveTo(p[0],p[1],p[2],p[3]);else ctx.lineTo(p[0],p[1]);}
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
}
function runnerFoot(ctx,x,y,angle,scale=1){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);ctx.beginPath();ctx.moveTo(-12,-4);
 ctx.bezierCurveTo(-10,-12,-1,-13,6,-8);ctx.bezierCurveTo(14,-5,24,-3,28,1);ctx.bezierCurveTo(25,6,15,8,7,7);ctx.bezierCurveTo(-2,7,-10,5,-12,-4);ctx.closePath();
 ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle='rgba(171,214,239,.36)';ctx.lineWidth=1;ctx.stroke();ctx.restore();
}
function runnerHand(ctx,x,y,angle,front=true){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.beginPath();ctx.moveTo(-4,-6);ctx.bezierCurveTo(2,-11,8,-7,9,-2);
 ctx.bezierCurveTo(10,3,7,7,2,8);ctx.bezierCurveTo(-3,7,-6,2,-4,-6);ctx.closePath();ctx.fillStyle=INK;ctx.fill();
 ctx.strokeStyle=front?RIM:'rgba(145,184,212,.25)';ctx.lineWidth=.8;ctx.stroke();
 for(let i=0;i<4;i++){const yy=-3+i*2.3;ctx.beginPath();ctx.moveTo(5,yy);ctx.quadraticCurveTo(11,yy+2,12,yy+6);ctx.strokeStyle=INK;ctx.lineWidth=3;ctx.lineCap='round';ctx.stroke();}
 ctx.restore();
}
function drawRunnerLeg(ctx,hip,knee,ankle,front,angle){
 const edge=front?RIM:'rgba(140,179,207,.26)';limb(ctx,hip,knee,front?19:16,front?13:11,edge,front?2:-2);
 joint(ctx,knee.x,knee.y,6.7,6.5,edge);limb(ctx,knee,ankle,front?13:10,front?7:6,edge,front?-2:2);runnerFoot(ctx,ankle.x,ankle.y,angle,front?1:.94);
}
function drawRunnerArm(ctx,shoulder,elbow,wrist,front){
 const edge=front?RIM:'rgba(140,179,207,.25)';limb(ctx,shoulder,elbow,front?13:10,front?9:7.5,edge,front?2:-2);
 joint(ctx,elbow.x,elbow.y,4.8,4.5,edge);limb(ctx,elbow,wrist,front?9:7.5,front?5.5:4.8,edge,front?-2:2);
 runnerHand(ctx,wrist.x,wrist.y,Math.atan2(wrist.y-elbow.y,wrist.x-elbow.x),front);
}
function drawRunner(ctx,x,ground,phase=0,motion=1,fall=0,boost=false,recover=0,scale=1){
 const down=fall>0?clamp(fall,0,1):(recover>0?1-smooth(0,1,recover):0),run=clamp(motion,0,1)*(1-down*.92),t=phase/8*TAU;
 const bob=run*(1+Math.max(0,Math.cos(t*2))*2)+(boost?2*run:0);ctx.save();ctx.translate(x,ground+bob+down*15);ctx.scale(scale,scale);ctx.rotate(-.12-(boost?.08:0)+down*.85);
 const pose=(p,side)=>{const s=Math.sin(p),lift=Math.max(0,Math.cos(p)),hip={x:side?9:-8,y:-63};return{hip,knee:{x:hip.x+s*24+(s>0?5:-7),y:-33-lift*12},ankle:{x:hip.x+9+s*42,y:-lift*31},angle:-lift*.48+(s<-.4?.12:0)};};
 const rear=pose(t+Math.PI,0),front=pose(t,1);drawRunnerLeg(ctx,rear.hip,rear.knee,rear.ankle,false,rear.angle);
 const rs=Math.sin(t+Math.PI)*18;drawRunnerArm(ctx,{x:-8,y:-101},{x:-20+rs*.62,y:-80},{x:-30+rs,y:-63},false);
 ctx.beginPath();ctx.moveTo(-16,-63);ctx.bezierCurveTo(-27,-73,-24,-89,-19,-101);ctx.bezierCurveTo(-16,-115,-5,-122,9,-120);
 ctx.bezierCurveTo(24,-118,32,-107,30,-94);ctx.bezierCurveTo(28,-82,22,-71,25,-63);ctx.bezierCurveTo(17,-54,2,-52,-9,-57);
 ctx.bezierCurveTo(-12,-58,-15,-60,-16,-63);ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle='rgba(171,214,239,.5)';ctx.lineWidth=1.35;ctx.stroke();
 contour(ctx,[[-17,-101],[-7,-113,6,-116],[20,-109]],'rgba(184,220,242,.32)',1.2);contour(ctx,[[-12,-80],[-1,-72,11,-74],[21,-83]],'rgba(160,197,223,.22)',1);
 limb(ctx,{x:8,y:-111},{x:25,y:-129},15,10,'rgba(171,214,239,.38)',-2);
 ctx.save();ctx.translate(32,-138);ctx.scale(.72,.72);ctx.translate(-32,138);
ctx.beginPath();ctx.moveTo(13,-143);ctx.bezierCurveTo(16,-155,29,-160,40,-153);ctx.bezierCurveTo(49,-147,51,-137,48,-130);ctx.lineTo(57,-125);
 ctx.quadraticCurveTo(50,-119,41,-122);ctx.bezierCurveTo(32,-116,21,-121,16,-129);ctx.bezierCurveTo(11,-134,10,-139,13,-143);ctx.closePath();
 ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle=RIM;ctx.lineWidth=1.2;ctx.stroke();
 ctx.beginPath();ctx.moveTo(15,-140);ctx.bezierCurveTo(7,-148,9,-156,17,-163);ctx.bezierCurveTo(19,-155,24,-156,27,-165);
 ctx.bezierCurveTo(32,-157,38,-160,43,-164);ctx.bezierCurveTo(50,-156,48,-149,43,-145);ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle='rgba(171,214,239,.38)';ctx.lineWidth=.9;ctx.stroke();
 contour(ctx,[[44,-145],[53,-141,57,-135],[51,-132,46,-134],[42,-128]],'rgba(190,223,244,.5)',1.1);
 ctx.beginPath();ctx.ellipse(29,-140,2.5,4,.1,0,TAU);ctx.strokeStyle='rgba(165,203,229,.4)';ctx.lineWidth=.8;ctx.stroke();ctx.restore();
 drawRunnerLeg(ctx,front.hip,front.knee,front.ankle,true,front.angle);
 const as=Math.sin(t+Math.PI)*20;drawRunnerArm(ctx,{x:17,y:-104},{x:27+as*.62,y:-83+Math.max(0,Math.cos(t+Math.PI))*4},{x:39+as*1.05,y:-65+Math.max(0,Math.cos(t+Math.PI))*8},true);
 contour(ctx,[[7,-106],[19,-111,29,-104],[34,-94]],'rgba(178,220,244,.24)',1.2);ctx.restore();
}
function demonFoot(ctx,x,y,angle=0,scale=1){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);ctx.beginPath();ctx.moveTo(-14,-5);
 ctx.bezierCurveTo(-7,-14,6,-12,14,-6);ctx.bezierCurveTo(24,-2,31,1,32,5);ctx.bezierCurveTo(22,10,8,9,-4,5);ctx.bezierCurveTo(-12,3,-17,0,-14,-5);ctx.closePath();
 ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle='rgba(194,48,68,.65)';ctx.lineWidth=1.1;ctx.stroke();
 for(let i=0;i<3;i++){const xx=18+i*4;ctx.beginPath();ctx.moveTo(xx,3);ctx.quadraticCurveTo(xx+9,8,xx+13,15);ctx.quadraticCurveTo(xx+5,13,xx,3);ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.stroke();}
 ctx.restore();
}
function clawHand(ctx,x,y,angle=0,scale=1){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);ctx.beginPath();ctx.moveTo(-10,-10);
 ctx.bezierCurveTo(-1,-22,15,-20,20,-8);ctx.bezierCurveTo(25,5,13,13,2,10);ctx.bezierCurveTo(-8,8,-14,1,-10,-10);ctx.closePath();
 ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle='rgba(193,48,68,.68)';ctx.lineWidth=1.2;ctx.stroke();
 for(let i=0;i<4;i++){const xx=12+i*2.2,yy=-4+i*5;ctx.beginPath();ctx.moveTo(xx,yy);ctx.bezierCurveTo(xx+8,yy+2,xx+12,yy+12,xx+8,yy+23);ctx.quadraticCurveTo(xx+2,yy+14,xx,yy);ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.stroke();}
 ctx.restore();
}
function demonEye(ctx,x,y,glow){ctx.save();ctx.shadowColor='#ff193c';ctx.shadowBlur=glowOn?8+glow*28:0;ctx.fillStyle=glowOn?(glow>.72?'#ffe2e6':'#ff3e5a'):'#5c1727';ctx.beginPath();ctx.ellipse(x,y,6.5,3.4,-.13,0,TAU);ctx.fill();ctx.restore();}
function wing(ctx,x,y,beat,near,leap){
 ctx.save();ctx.translate(x,y);ctx.rotate((near?.04:-.1)+beat*(near?.1:.07)+leap*.1);ctx.beginPath();ctx.moveTo(0,0);
 ctx.bezierCurveTo(-45,-54,-91,-128,-165,-185);ctx.bezierCurveTo(-147,-145,-132,-120,-111,-96);
 ctx.bezierCurveTo(-164,-137,-218,-144,-254,-128);ctx.bezierCurveTo(-212,-102,-177,-73,-141,-43);
 ctx.bezierCurveTo(-195,-65,-236,-51,-267,-19);ctx.bezierCurveTo(-213,-9,-175,7,-132,30);
 ctx.bezierCurveTo(-178,28,-214,50,-232,79);ctx.bezierCurveTo(-158,72,-102,48,-42,28);ctx.bezierCurveTo(-19,16,-6,9,0,0);ctx.closePath();
 ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle=near?'rgba(190,42,61,.72)':'rgba(135,30,48,.45)';ctx.lineWidth=1.5;ctx.stroke();
 ctx.strokeStyle=near?'rgba(205,55,76,.62)':'rgba(153,42,60,.42)';ctx.lineWidth=1.2;ctx.beginPath();
 ctx.moveTo(0,0);ctx.quadraticCurveTo(-103,-95,-165,-185);ctx.moveTo(0,0);ctx.quadraticCurveTo(-144,-103,-254,-128);
 ctx.moveTo(0,0);ctx.quadraticCurveTo(-153,-39,-267,-19);ctx.moveTo(0,0);ctx.quadraticCurveTo(-116,23,-232,79);ctx.stroke();ctx.restore();
}
function mantle(ctx,time,leap){
 ctx.save();ctx.translate(-24,-216);ctx.rotate(Math.sin(time*5.4-.8)*.1+leap*.12);ctx.beginPath();ctx.moveTo(22,-5);
 ctx.bezierCurveTo(-48,-37,-106,-70,-177,-104);ctx.bezierCurveTo(-159,-70,-163,-40,-201,-10);ctx.bezierCurveTo(-169,-16,-151,1,-163,25);
 ctx.bezierCurveTo(-132,10,-111,28,-123,54);ctx.bezierCurveTo(-85,36,-54,22,-26,10);ctx.closePath();
 ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle='rgba(165,34,52,.66)';ctx.lineWidth=1.4;ctx.stroke();
 ctx.beginPath();ctx.moveTo(-12,3);ctx.bezierCurveTo(-71,22,-102,55,-142,89);ctx.bezierCurveTo(-99,76,-76,91,-73,114);ctx.bezierCurveTo(-40,85,-12,56,20,26);ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.stroke();ctx.restore();
}
function tail(ctx,time,leap){
 const w=Math.sin(time*6.1-1.1)*17+leap*15;ctx.save();ctx.beginPath();ctx.moveTo(-26,-121);
 ctx.bezierCurveTo(-101,-106,-143,-47-w*.1,-190,-76-w*.18);ctx.bezierCurveTo(-221,-95-w*.2,-214,-137-w*.2,-182,-160-w*.15);
 ctx.bezierCurveTo(-195,-127-w*.1,-181,-110-w*.1,-161,-118-w*.1);ctx.bezierCurveTo(-116,-142-w*.1,-101,-199,-52,-204);ctx.bezierCurveTo(-13,-208,1,-165,-26,-121);ctx.closePath();
 ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle='rgba(175,38,57,.68)';ctx.lineWidth=1.4;ctx.stroke();ctx.beginPath();ctx.moveTo(-185,-157-w*.15);
 ctx.bezierCurveTo(-214,-187-w*.1,-213,-211-w*.1,-195,-240-w*.1);ctx.bezierCurveTo(-194,-210-w*.1,-173,-199-w*.1,-159,-218-w*.1);
 ctx.bezierCurveTo(-156,-191-w*.1,-167,-171-w*.1,-185,-157-w*.15);ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.stroke();ctx.restore();
}
function demonLeg(ctx,hip,phase,front,air){
 const s=Math.sin(phase),lift=Math.max(0,Math.cos(phase)),knee={x:hip.x+s*35+(front?7:-9),y:-70-lift*17-air*.22};
 const hock={x:hip.x+s*52+(front?18:-22),y:-30-lift*26-air*.5},ankle={x:hock.x+(front?16:-13),y:-8-lift*30-air*.35};
 const edge=front?'rgba(194,47,66,.7)':'rgba(139,35,51,.42)';
 limb(ctx,hip,knee,front?39:35,front?27:24,edge,front?4:-4);joint(ctx,knee.x,knee.y,12,11,edge);
 limb(ctx,knee,hock,front?25:22,front?16:14,edge,front?-3:3);joint(ctx,hock.x,hock.y,7,7,edge);
 limb(ctx,hock,ankle,14,8,edge,front?2:-2);demonFoot(ctx,ankle.x,ankle.y,front?-.12-lift*.24:.12-lift*.18,front?1:.92);
}
function drawDemon(ctx,x,ground,time,danger=false,scale=1,glow=.6){
 const c=(time%1.24)/1.24,crouch=c<.14?1-smooth(0,.14,c):0,leap=c>=.14&&c<.32?Math.sin((c-.14)/.18*Math.PI):0;
 const swipe=c>=.32&&c<.46?Math.sin((c-.32)/.14*Math.PI):0,landing=c>=.46&&c<.58?Math.sin((c-.46)/.12*Math.PI):0;
 const stride=time*8.7,air=leap*28,beat=Math.sin(time*5.1-.65),bodyY=ground-air+crouch*10+landing*5+Math.sin(stride)*2.8,reach=swipe*54+leap*14;
 ctx.save();const aura=ctx.createRadialGradient(x+65*scale,bodyY-190*scale,8,x+65*scale,bodyY-190*scale,190*scale);
 aura.addColorStop(0,glowOn?'rgba(154,5,27,'+(.08+glow*.16)+')':'rgba(0,0,0,0)');aura.addColorStop(.55,'rgba(55,2,14,.06)');aura.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=aura;ctx.fillRect(x-285*scale,bodyY-430*scale,590*scale,450*scale);ctx.restore();
 ctx.save();ctx.translate(x,bodyY);ctx.scale(scale,scale);ctx.rotate(.105+leap*.07-swipe*.025);
 wing(ctx,-18,-225,beat,false,leap);mantle(ctx,time,leap);tail(ctx,time,leap);demonLeg(ctx,{x:-8,y:-119},stride+Math.PI,false,air);demonLeg(ctx,{x:42,y:-124},stride,true,air);

 ctx.beginPath();ctx.moveTo(-41,-220);ctx.bezierCurveTo(-72,-210,-75,-178,-55,-152);ctx.bezierCurveTo(-43,-132,-20,-116,5,-111);
 ctx.bezierCurveTo(31,-105,65,-120,79,-148);ctx.bezierCurveTo(95,-178,83,-211,54,-233);ctx.bezierCurveTo(22,-252,-16,-246,-41,-220);
 ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle='rgba(178,44,63,.75)';ctx.lineWidth=1.7;ctx.stroke();
 contour(ctx,[[-37,-197],[-18,-187,-2,-184],[19,-190]],'rgba(180,48,66,.54)',1.5);
 contour(ctx,[[-28,-170],[-10,-162,7,-165],[25,-174]],'rgba(177,45,64,.48)',1.3);
 contour(ctx,[[-12,-143],[7,-137,26,-143],[41,-155]],'rgba(175,45,62,.42)',1.15);
 ctx.beginPath();ctx.moveTo(-47,-217);ctx.bezierCurveTo(-76,-244,-100,-253,-136,-250);ctx.bezierCurveTo(-107,-232,-91,-210,-68,-196);
 ctx.bezierCurveTo(-100,-208,-127,-196,-145,-177);ctx.bezierCurveTo(-108,-177,-81,-171,-54,-182);ctx.closePath();
 ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle='rgba(171,38,57,.68)';ctx.stroke();
 for(let i=0;i<5;i++){const sy=-231+i*17;ctx.beginPath();ctx.moveTo(-42,sy);ctx.bezierCurveTo(-64,sy-16,-82,sy-16,-103,sy-6);ctx.bezierCurveTo(-78,sy-2,-62,sy+7,-39,sy+10);ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.stroke();}
 ctx.beginPath();ctx.moveTo(10,-226);ctx.bezierCurveTo(20,-257,54,-265,76,-246);ctx.bezierCurveTo(95,-229,94,-198,74,-181);ctx.bezierCurveTo(54,-170,26,-187,10,-205);
 ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle='rgba(183,47,64,.7)';ctx.stroke();wing(ctx,-5,-231,beat,true,leap);

 const rs={x:-28,y:-214},re={x:-67,y:-173+Math.sin(stride+Math.PI)*8},rw={x:-87,y:-136+Math.sin(stride+Math.PI)*12};
 limb(ctx,rs,re,28,20,'rgba(148,35,52,.5)',-2);joint(ctx,re.x,re.y,10,10,'rgba(148,35,52,.5)');limb(ctx,re,rw,18,11,'rgba(152,37,54,.5)',2);clawHand(ctx,rw.x,rw.y,.28,.9);
 const fs={x:54,y:-221},fe={x:93+reach*.22,y:-192-swipe*9},fw={x:131+reach,y:-171-swipe*20};
 limb(ctx,fs,fe,34,24,'rgba(205,48,68,.78)',3);joint(ctx,fe.x,fe.y,12,12,'rgba(205,48,68,.7)');
 limb(ctx,fe,fw,21,12,'rgba(208,48,68,.82)',-2);clawHand(ctx,fw.x,fw.y,-.2-swipe*.16,1.1);
 limb(ctx,{x:51,y:-225},{x:104,y:-275},34,24,'rgba(186,43,61,.78)',-3);
 ctx.beginPath();ctx.moveTo(82,-279);ctx.bezierCurveTo(80,-307,104,-333,134,-333);ctx.bezierCurveTo(159,-333,175,-309,170,-285);
 ctx.bezierCurveTo(167,-268,179,-253,194,-245);ctx.bezierCurveTo(178,-232,155,-232,137,-245);ctx.bezierCurveTo(115,-241,94,-253,82,-279);
 ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle='rgba(203,52,70,.82)';ctx.lineWidth=1.7;ctx.stroke();
 ctx.beginPath();ctx.moveTo(144,-298);ctx.bezierCurveTo(170,-311,201,-306,221,-287);ctx.bezierCurveTo(202,-275,182,-269,157,-273);ctx.bezierCurveTo(149,-280,144,-288,144,-298);
 ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.stroke();
 ctx.beginPath();ctx.moveTo(155,-268);ctx.bezierCurveTo(177,-273,201,-266,210,-251);ctx.bezierCurveTo(189,-242,166,-246,147,-257);ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.stroke();
 ctx.beginPath();ctx.moveTo(96,-321);ctx.bezierCurveTo(60,-340,33,-369,39,-405);ctx.bezierCurveTo(62,-379,83,-360,112,-340);
 ctx.bezierCurveTo(96,-372,105,-405,131,-425);ctx.bezierCurveTo(126,-389,138,-360,150,-336);ctx.closePath();
 ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle='rgba(205,48,66,.82)';ctx.lineWidth=1.6;ctx.stroke();
 ctx.beginPath();ctx.moveTo(131,-322);ctx.bezierCurveTo(153,-351,184,-368,215,-360);ctx.bezierCurveTo(190,-339,178,-321,158,-304);
 ctx.bezierCurveTo(188,-320,215,-316,238,-299);ctx.bezierCurveTo(207,-281,180,-278,151,-286);ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.stroke();
 for(let i=0;i<5;i++){const hx=91-i*11,hy=-322+i*8;ctx.beginPath();ctx.moveTo(hx,hy);ctx.bezierCurveTo(hx-13,hy-22,hx-12,hy-43,hx+2,hy-58);ctx.bezierCurveTo(hx+1,hy-34,hx+9,hy-19,hx+19,hy-10);ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.stroke();}
 demonEye(ctx,154,-299,glow);contour(ctx,[[0,-219],[38,-228,68,-217],[83,-197]],'rgba(211,59,76,.42)',1.1);contour(ctx,[[35,-177],[52,-166,66,-169],[73,-181]],'rgba(194,49,67,.4)',1);
 ctx.restore();
 if(landing>.05||c<.14){ctx.save();ctx.globalAlpha=(landing>.05?landing:.35)*.42;ctx.fillStyle='rgba(163,179,192,.44)';
 for(let i=0;i<8;i++){const dx=(i-3.5)*17,dy=(i%3)*5;ctx.beginPath();ctx.ellipse(x+dx*scale,ground-8*scale-dy*scale,3+i%3,1.5+i%2,-.12,0,TAU);ctx.fill();}ctx.restore();}
 if(glowOn){ctx.save();ctx.globalAlpha=.32+.25*glow;ctx.shadowColor='#ff2a4b';ctx.shadowBlur=9;ctx.fillStyle='#d52c48';
 for(let i=0;i<5;i++){const yy=ground-90-i*47-(time*18%24);ctx.beginPath();ctx.arc(x-75*scale+i*18*scale,yy,1.2+i%2,0,TAU);ctx.fill();}ctx.restore();}
}
function drawDemonRoar(ctx,x,ground,time,scale=1,glow=1){
 const pulse=.82+.18*Math.sin(time*11);ctx.save();const aura=ctx.createRadialGradient(x,ground-190*scale,4,x,ground-190*scale,260*scale);
 aura.addColorStop(0,'rgba(145,3,27,.28)');aura.addColorStop(.55,'rgba(65,0,12,.13)');aura.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=aura;ctx.fillRect(x-290*scale,ground-430*scale,580*scale,440*scale);ctx.restore();
 ctx.save();ctx.translate(x,ground);ctx.scale(scale,scale);
 for(const side of [-1,1]){ctx.save();ctx.scale(side,1);ctx.beginPath();ctx.moveTo(17,-224);ctx.bezierCurveTo(54,-277,91,-329,165,-365);ctx.bezierCurveTo(143,-323,132,-291,103,-258);
 ctx.bezierCurveTo(157,-285,212,-270,247,-233);ctx.bezierCurveTo(180,-227,132,-203,72,-180);ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle='rgba(206,49,69,.7)';ctx.lineWidth=1.6;ctx.stroke();
 ctx.beginPath();ctx.moveTo(18,-224);ctx.quadraticCurveTo(99,-309,165,-365);ctx.moveTo(18,-224);ctx.quadraticCurveTo(126,-255,247,-233);ctx.stroke();ctx.restore();}
 ctx.beginPath();ctx.moveTo(-62,-237);ctx.bezierCurveTo(-91,-211,-82,-163,-52,-140);ctx.bezierCurveTo(-34,-123,34,-123,52,-140);
 ctx.bezierCurveTo(82,-163,91,-211,62,-237);ctx.bezierCurveTo(33,-263,-33,-263,-62,-237);ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle='rgba(198,44,64,.72)';ctx.lineWidth=1.6;ctx.stroke();
 limb(ctx,{x:-29,y:-143},{x:-64,y:-7},41,22,'rgba(194,47,66,.72)',-3);limb(ctx,{x:29,y:-143},{x:64,y:-7},41,22,'rgba(194,47,66,.72)',3);
 demonFoot(ctx,-67,-6,-.08,1.15);demonFoot(ctx,67,-6,.08,1.15);
 for(const side of [-1,1]){limb(ctx,{x:side*45,y:-225},{x:side*145,y:-287},36,25,'rgba(204,48,68,.84)',side*12);limb(ctx,{x:side*145,y:-287},{x:side*194,y:-251},25,14,'rgba(204,48,68,.84)',side*-5);clawHand(ctx,side*194,-251,side*-.35,1.35);}
 ctx.beginPath();ctx.moveTo(-67,-305);ctx.bezierCurveTo(-70,-357,-34,-385,0,-386);ctx.bezierCurveTo(34,-385,70,-357,67,-305);
 ctx.bezierCurveTo(62,-270,31,-250,0,-250);ctx.bezierCurveTo(-31,-250,-62,-270,-67,-305);ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle='rgba(212,56,75,.84)';ctx.lineWidth=1.7;ctx.stroke();
 ctx.beginPath();ctx.moveTo(-38,-289);ctx.bezierCurveTo(-23,-265,23,-265,38,-289);ctx.bezierCurveTo(30,-249,14,-235,0,-235);ctx.bezierCurveTo(-14,-235,-30,-249,-38,-289);ctx.closePath();ctx.fill();
 for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(side*42,-352);ctx.bezierCurveTo(side*89,-370,side*111,-411,side*92,-448);ctx.bezierCurveTo(side*66,-415,side*41,-393,side*20,-370);ctx.closePath();ctx.fillStyle=INK;ctx.fill();ctx.stroke();}
 ctx.save();ctx.shadowColor='#ff193b';ctx.shadowBlur=glowOn?27*pulse:0;ctx.fillStyle=glowOn?'#ffe1e5':'#651a2a';ctx.beginPath();ctx.ellipse(-27,-320,10,5,-.07,0,TAU);ctx.fill();ctx.beginPath();ctx.ellipse(27,-320,10,5,.07,0,TAU);ctx.fill();ctx.restore();ctx.restore();
}
window.MonsterCharacterArt=Object.freeze({drawRunner,drawDemon,drawDemonRoar,setGlow(v){glowOn=!!v;}});
})();