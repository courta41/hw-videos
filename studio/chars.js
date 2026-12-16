// Stylised fan-art character figures for the recap stage (costume cues only, no official logos).
// hero(c,id,x,footY,scale,lt,opt) draws a full-body figure; new scene kinds patch K.
const CH = {
  ironman:  {name:'IRON MAN', suit:'#b0121d', panel:'#d9a521', arms:'#b0121d', legs:'#b0121d', gloves:'#d9a521', boots:'#d9a521', head:'faceplate', emblem:'reactor'},
  cap:      {name:'STEVE', suit:'#213c8c', legs:'#213c8c', arms:'#213c8c', gloves:'#a81622', boots:'#a81622', stripes:true, head:'helmet', helm:'#213c8c', helmWings:true, emblem:'star', shield:true},
  oldsteve: {name:'STEVE', suit:'#5a4a3a', legs:'#3a3a40', arms:'#5a4a3a', head:'hair', hair:'#d8d8d8', skin:'#e8c4a8'},
  sam:      {name:'SAM', suit:'#2547b5', panel:'#eef1f7', legs:'#2547b5', arms:'#eef1f7', gloves:'#a81622', boots:'#a81622', head:'goggles', hair:'#1c1410', skin:'#7a5232', emblem:'star', wings:true, shield:true},
  thanos:   {name:'THANOS', suit:'#2d3f8f', panel:'#c9a227', arms:'#7b5aa8', legs:'#2d3f8f', boots:'#c9a227', skin:'#7b5aa8', head:'bald', bulk:1.35, gauntlet:'right'},
  loki:     {name:'LOKI', suit:'#1d6b3a', panel:'#1b1b1b', arms:'#1b1b1b', legs:'#1b1b1b', boots:'#1b1b1b', trim:'#d6aa2c', cape:'#1d6b3a', head:'horns', hair:'#0f0f0f'},
  strange:  {name:'DR STRANGE', suit:'#1d3d7c', arms:'#1d3d7c', legs:'#1f1f2a', boots:'#5a3a20', belt:'#6b4423', cape:'#b3121c', collar:true, head:'hair', hair:'#2a2420', beard:true, emblem:'eye'},
  bucky:    {name:'BUCKY', suit:'#1c1d22', arms:'#1c1d22', legs:'#1c1d22', head:'hair', hair:'#2a2018', long:true, metalArm:'left'},
  deadpool: {name:'DEADPOOL', suit:'#a5101b', arms:'#a5101b', legs:'#a5101b', panel2:'#111', head:'mask', mask:'#a5101b', eyes:'dp', swords:true},
  wolverine:{name:'WOLVERINE', suit:'#f2c21b', side:'#1d3f8f', arms:'#f2c21b', gloves:'#1d3f8f', legs:'#1d3f8f', boots:'#1d3f8f', head:'cowl', claws:true, bulk:1.1},
  yelena:   {name:'YELENA', suit:'#23272d', panel:'#4a5040', arms:'#23272d', legs:'#23272d', head:'hair', hair:'#e6cf8a'},
  redguard: {name:'RED GUARDIAN', suit:'#b3121c', arms:'#b3121c', legs:'#b3121c', boots:'#d9a521', belt:'#d9a521', head:'helmet', helm:'#b3121c', emblem:'redstar', bulk:1.3},
  ghost:    {name:'GHOST', suit:'#cfd5dc', arms:'#cfd5dc', legs:'#cfd5dc', lines:'#59606a', head:'mask', mask:'#cfd5dc', eyes:'goggle', flicker:true},
  walker:   {name:'JOHN WALKER', suit:'#1d2945', stripes:true, arms:'#1d2945', legs:'#1d2945', head:'helmet', helm:'#1d2945', emblem:'star', shield:'dark'},
  bob:      {name:'BOB', suit:'#e0b13a', arms:'#1f3a8a', legs:'#1f3a8a', boots:'#e0b13a', cape:'#1f3a8a', head:'hair', hair:'#e6cf8a', emblem:'sun'},
  reed:     {name:'REED', suit:'#2f6fd6', arms:'#2f6fd6', legs:'#2f6fd6', belt:'#111', gloves:'#111', boots:'#111', head:'hair', hair:'#3a3028', temples:true, emblem:'four', stretch:true},
  sue:      {name:'SUE', suit:'#2f6fd6', arms:'#2f6fd6', legs:'#2f6fd6', belt:'#111', gloves:'#111', boots:'#111', head:'hair', hair:'#e6cf8a', long:true, emblem:'four', field:true},
  ben:      {name:'BEN', suit:'#d9772b', arms:'#d9772b', legs:'#2f6fd6', panel:'#2f6fd6', skin:'#d9772b', head:'rock', rock:true, bulk:1.5},
  johnny:   {name:'JOHNNY', suit:'#2f6fd6', arms:'#2f6fd6', legs:'#2f6fd6', belt:'#111', gloves:'#111', boots:'#111', head:'hair', hair:'#e6cf8a', emblem:'four', flame:true},
  doom:     {name:'DOCTOR DOOM', suit:'#5b6168', arms:'#5b6168', legs:'#5b6168', panel:'#2f5a35', cape:'#1f5a2e', hood:true, head:'doom', belt:'#c9a227'},
};
function lim(c,x1,y1,x2,y2,w,col){c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
function star(c,x,y,r,col){c.fillStyle=col;c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.42:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}c.closePath();c.fill()}
function shieldDraw(c,x,y,r,dark){const cols=dark?['#7a1018','#c9ccd4','#7a1018','#1d2945']:['#b3121c','#eef1f7','#b3121c','#213c8c'];
  cols.forEach((col,i)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r*(1-i*.22),0,7);c.fill()});star(c,x,y,r*.3,'#eef1f7');
  c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=3;c.beginPath();c.arc(x,y,r-2,Math.PI*1.1,Math.PI*1.6);c.stroke()}
function shade(c,col,x0,x1){const g=c.createLinearGradient(x0,0,x1,0);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,.35)');return g}

function hero(c,id,x,y,s,lt,opt={}){
  const C=CH[id];if(!C)return;const b=C.bulk||1;const pose=opt.pose||C.pose||'idle';
  const bob=Math.sin(lt*2.2+x*.01)*5;c.save();c.translate(x,y);c.scale(s,s);c.translate(0,bob*(opt.still?0:1));
  if(opt.alpha!=null)c.globalAlpha=opt.alpha;if(C.flicker)c.globalAlpha*=.75+.25*Math.sin(lt*9);
  const sw=78*b,hw=50*b,HY=-432,sky=C.skin||'#e3b591';
  // auras behind
  if(C.flame){for(let i=0;i<14;i++){const a=i/14*6.28;const fl=1+.25*Math.sin(lt*12+i*1.7);glowCircle(c,Math.cos(a)*70,-230+Math.sin(a)*190,110*fl,i%2?'#ff7a1a':'#ffd23f',.55)}}
  if(C.field){c.strokeStyle='rgba(140,220,255,.55)';c.lineWidth=5;c.fillStyle='rgba(140,220,255,.08)';c.beginPath();c.ellipse(0,-240,170,300,0,0,7);c.fill();c.stroke()}
  if(C.wings){const f=Math.sin(lt*2.5)*.06;['l','r'].forEach(sd=>{const d=sd==='l'?-1:1;c.save();c.translate(d*40,-340);c.rotate(d*(.25+f));
    for(let k=0;k<6;k++){c.fillStyle=k%2?'#c9ced8':'#eef1f7';c.beginPath();c.moveTo(0,0);c.lineTo(d*(160+k*12),-60-k*28);c.lineTo(d*(150+k*10),-30-k*22);c.closePath();c.fill()}
    c.fillStyle='#a81622';c.beginPath();c.moveTo(0,0);c.lineTo(d*230,-200);c.lineTo(d*200,-150);c.closePath();c.fill();c.restore()})}
  if(C.cape){const sy=Math.sin(lt*1.6)*14;c.fillStyle=C.cape;c.beginPath();c.moveTo(-sw+6,-372);c.lineTo(sw-6,-372);c.lineTo(sw+46,-18+sy);c.quadraticCurveTo(0,10,-sw-46,-18-sy);c.closePath();c.fill();
    if(C.collar){c.fillStyle=C.cape;c.beginPath();c.moveTo(-58,-372);c.lineTo(-74,-455);c.lineTo(-26,-392);c.closePath();c.moveTo(58,-372);c.lineTo(74,-455);c.lineTo(26,-392);c.closePath();c.fill()}}
  if(C.hood){c.fillStyle='#173f22';c.beginPath();c.moveTo(-sw-20,-372);c.lineTo(sw+20,-372);c.lineTo(sw+70,0);c.lineTo(-sw-70,0);c.closePath();c.fill()}
  if(C.swords){lim(c,-70,-120,60,-470,10,'#c9ccd4');lim(c,70,-120,-60,-470,10,'#c9ccd4');lim(c,48,-440,70,-480,14,'#111');lim(c,-48,-440,-70,-480,14,'#111')}
  // legs
  const lc=C.legs||C.suit;[-1,1].forEach(d=>{lim(c,d*hw*.55,-205,d*hw*.62,-28,44*b,lc);if(C.boots)lim(c,d*hw*.62,-80,d*hw*.66,-18,48*b,C.boots);
    if(C.rock)for(let k=0;k<4;k++){c.strokeStyle='rgba(60,25,5,.5)';c.lineWidth=3;c.beginPath();c.moveTo(d*hw*.4,-190+k*40);c.lineTo(d*hw*.8,-175+k*40);c.stroke()}});
  // torso
  c.fillStyle=shade(c,C.suit,-sw,sw);c.beginPath();c.moveTo(-sw,-372);c.lineTo(sw,-372);c.lineTo(hw,-205);c.lineTo(-hw,-205);c.closePath();c.fill();
  if(C.side){c.fillStyle=C.side;[-1,1].forEach(d=>{c.beginPath();c.moveTo(d*sw,-372);c.lineTo(d*(sw-30),-372);c.lineTo(d*(hw-18),-205);c.lineTo(d*hw,-205);c.closePath();c.fill()})}
  if(C.panel){c.fillStyle=C.panel;c.beginPath();c.moveTo(-sw*.55,-300);c.lineTo(sw*.55,-300);c.lineTo(hw*.75,-210);c.lineTo(-hw*.75,-210);c.closePath();c.fill()}
  if(C.panel2){c.fillStyle=C.panel2;c.fillRect(-sw*.9,-372,30,170);c.fillRect(sw*.9-30,-372,30,170)}
  if(C.stripes){for(let k=0;k<5;k++){c.fillStyle=k%2?'#eef1f7':'#b3121c';c.fillRect(-hw*.9+k*hw*.36,-292,hw*.36,82)}}
  if(C.lines){c.strokeStyle=C.lines;c.lineWidth=3;for(let k=0;k<4;k++){c.beginPath();c.moveTo(-sw*.8,-360+k*40);c.lineTo(sw*.8,-350+k*40);c.stroke()}}
  if(C.rock){c.strokeStyle='rgba(60,25,5,.55)';c.lineWidth=4;for(let k=0;k<7;k++){c.beginPath();c.moveTo(-sw+k*sw*.3,-372);c.lineTo(-sw+k*sw*.3+20,-300);c.lineTo(-sw+k*sw*.3-10,-230);c.stroke()}}
  if(C.trim){c.strokeStyle=C.trim;c.lineWidth=7;c.beginPath();c.moveTo(-sw,-372);c.lineTo(0,-300);c.lineTo(sw,-372);c.stroke()}
  if(C.belt){c.fillStyle=C.belt;c.fillRect(-hw-4,-222,hw*2+8,20)}
  // emblem
  const ey=-325;
  if(C.emblem==='star')star(c,0,ey,30,'#eef1f7');
  if(C.emblem==='redstar')star(c,0,ey,34,'#eef1f7');
  if(C.emblem==='reactor'){glowCircle(c,0,ey+5,70,'#7fe6ff',.9+.1*Math.sin(lt*5));c.fillStyle='#e6fbff';c.beginPath();c.arc(0,ey+5,18,0,7);c.fill()}
  if(C.emblem==='four'){c.fillStyle='#eef1f7';c.beginPath();c.arc(0,ey,26,0,7);c.fill();c.font='900 34px "Inter Display"';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#2f6fd6';c.fillText('4',0,ey+2)}
  if(C.emblem==='eye'){c.fillStyle='#d6aa2c';c.beginPath();c.arc(0,ey-10,18,0,7);c.fill();c.fillStyle='#2b8a3e';c.beginPath();c.arc(0,ey-10,8,0,7);c.fill()}
  if(C.emblem==='sun'){c.strokeStyle='#1f3a8a';c.lineWidth=5;c.beginPath();c.arc(0,ey,22,0,7);c.stroke();for(let k=0;k<8;k++){const a=k/8*6.28;lim(c,Math.cos(a)*28,ey+Math.sin(a)*28,Math.cos(a)*40,ey+Math.sin(a)*40,5,'#1f3a8a')}}
  // arms
  const ac=C.arms||C.suit;
  const L=[-sw+10,-355],R=[sw-10,-355];
  let lh=[-sw-26,-205],rh=[sw+26,-205];
  if(pose==='raise'||pose==='snap')rh=[sw+40,-560+Math.sin(lt*3)*6];
  if(pose==='hold')rh=[sw-30,-270];
  if(pose==='holdBoth'){rh=[40,-270];lh=[-40,-270]}
  if(C.stretch&&pose!=='raise')rh=[sw+160+Math.sin(lt*2)*40,-260];
  [[L,lh,'l'],[R,rh,'r']].forEach(([a,h,sd])=>{const metal=C.metalArm==='left'&&sd==='l';const col=metal?'#aeb4bd':ac;lim(c,a[0],a[1],h[0],h[1],34*b,col);
    if(metal){c.strokeStyle='#e5e9ef';c.lineWidth=3;for(let k=1;k<4;k++){const t=k/4;c.beginPath();c.arc(a[0]+(h[0]-a[0])*t,a[1]+(h[1]-a[1])*t,14,0,7);c.stroke()}}
    if(C.gloves&&!metal)lim(c,a[0]+(h[0]-a[0])*.72,a[1]+(h[1]-a[1])*.72,h[0],h[1],38*b,C.gloves);
    if(C.gauntlet&&sd==='r'){lim(c,a[0]+(h[0]-a[0])*.6,a[1]+(h[1]-a[1])*.6,h[0],h[1],46*b,'#d9a521');
      ['#ff4d5e','#ffc94a','#3ee6ff','#a86bff','#3dff8a','#ff8a3d'].forEach((g,i)=>{glowCircle(c,h[0]-18+i*7,h[1]-6+(i%2)*12,16,g,.9);c.fillStyle=g;c.beginPath();c.arc(h[0]-18+i*7,h[1]-6+(i%2)*12,6,0,7);c.fill()})}
    if(C.claws){for(let k=-1;k<=1;k++)lim(c,h[0]+k*9,h[1]+10,h[0]+k*12+(sd==='l'?-10:10),h[1]+95,6,'#dfe3ea')}});
  if(C.shield){const sx=pose==='hold'?rh[0]+10:lh[0]-10,sy=pose==='hold'?rh[1]:lh[1]-30;shieldDraw(c,sx,sy,78,C.shield==='dark')}
  if(opt.holdMask){const h=rh;c.fillStyle='#b8bec6';c.beginPath();c.ellipse(h[0]+20,h[1]-20,38,48,0,0,7);c.fill();c.fillStyle='#16181c';c.fillRect(h[0]+2,h[1]-34,14,8);c.fillRect(h[0]+26,h[1]-34,14,8);c.fillRect(h[0]+10,h[1],22,5)}
  // head
  lim(c,0,-380,0,-400,30*b,C.head==='doom'?'#5b6168':sky);
  const hx=0,hy=HY,hr=46;
  const skinHead=()=>{c.fillStyle=sky;c.beginPath();c.arc(hx,hy,hr,0,7);c.fill()};
  switch(C.head){
    case 'faceplate':c.fillStyle='#b0121d';c.beginPath();c.arc(hx,hy,hr+4,0,7);c.fill();c.fillStyle='#d9a521';c.beginPath();c.moveTo(-32,-462);c.lineTo(32,-462);c.lineTo(28,-400);c.lineTo(0,-390);c.lineTo(-28,-400);c.closePath();c.fill();
      c.fillStyle='#e6fbff';c.shadowColor='#7fe6ff';c.shadowBlur=14;c.fillRect(-26,-446,20,6);c.fillRect(6,-446,20,6);c.shadowBlur=0;break;
    case 'helmet':skinHead();c.fillStyle=C.helm;c.beginPath();c.arc(hx,hy,hr+3,Math.PI*1.0,Math.PI*2.0);c.lineTo(hr+3,hy+8);c.lineTo(-hr-3,hy+8);c.closePath();c.fill();
      c.fillStyle='#fff';c.fillRect(-24,hy-8,16,7);c.fillRect(8,hy-8,16,7);if(C.helmWings){c.fillStyle='#eef1f7';[-1,1].forEach(d=>{c.beginPath();c.moveTo(d*40,hy-4);c.lineTo(d*66,hy-30);c.lineTo(d*60,hy-6);c.lineTo(d*66,hy+10);c.closePath();c.fill()})}break;
    case 'mask':c.fillStyle=C.mask;c.beginPath();c.arc(hx,hy,hr+3,0,7);c.fill();
      if(C.eyes==='dp'){c.fillStyle='#111';[-1,1].forEach(d=>{c.beginPath();c.ellipse(d*20,hy-4,20,24,d*.3,0,7);c.fill()});c.fillStyle='#fff';[-1,1].forEach(d=>{c.beginPath();c.ellipse(d*20,hy-4,8,5,d*.3,0,7);c.fill()})}
      else{c.fillStyle='#2a2f36';c.fillRect(-36,hy-14,72,20);c.fillStyle='#9fe7ff';c.fillRect(-28,hy-10,20,10);c.fillRect(8,hy-10,20,10)}break;
    case 'cowl':skinHead();c.fillStyle='#f2c21b';c.beginPath();c.arc(hx,hy,hr+3,Math.PI*.95,Math.PI*2.05);c.lineTo(hr,hy+4);c.lineTo(-hr,hy+4);c.closePath();c.fill();
      c.fillStyle='#111';[-1,1].forEach(d=>{c.beginPath();c.moveTo(d*14,hy-20);c.lineTo(d*58,hy-92);c.lineTo(d*44,hy-12);c.closePath();c.fill()});c.fillStyle='#fff';c.fillRect(-26,hy-8,16,6);c.fillRect(10,hy-8,16,6);break;
    case 'horns':skinHead();c.fillStyle=C.hair;c.fillRect(-hr,hy-10,14,70);c.fillRect(hr-14,hy-10,14,70);c.fillStyle='#d6aa2c';c.beginPath();c.arc(hx,hy,hr+3,Math.PI,Math.PI*2);c.fill();
      c.strokeStyle='#d6aa2c';c.lineWidth=12;c.lineCap='round';[-1,1].forEach(d=>{c.beginPath();c.moveTo(d*20,hy-38);c.bezierCurveTo(d*30,hy-110,d*80,hy-120,d*96,hy-150);c.stroke()});
      c.fillStyle='#222';c.fillRect(-22,hy-2,12,6);c.fillRect(10,hy-2,12,6);break;
    case 'goggles':skinHead();c.fillStyle=C.hair;c.beginPath();c.arc(hx,hy,hr+2,Math.PI*1.05,Math.PI*1.95);c.fill();c.fillStyle='#a81622';c.fillRect(-hr,hy-16,hr*2,22);c.fillStyle='#ff8a8a';c.fillRect(-30,hy-12,22,14);c.fillRect(8,hy-12,22,14);break;
    case 'bald':skinHead();c.strokeStyle='rgba(40,20,60,.6)';c.lineWidth=4;for(let k=0;k<4;k++){c.beginPath();c.moveTo(-14+k*9,hy+20);c.lineTo(-12+k*9,hy+44);c.stroke()}c.fillStyle='#222';c.fillRect(-24,hy-8,14,6);c.fillRect(10,hy-8,14,6);break;
    case 'rock':skinHead();c.fillStyle='rgba(80,35,10,.6)';c.fillRect(-40,hy-18,80,12);c.strokeStyle='rgba(60,25,5,.5)';c.lineWidth=3;for(let k=0;k<5;k++){c.beginPath();c.moveTo(-40+k*20,hy-40);c.lineTo(-30+k*20,hy+30);c.stroke()}c.fillStyle='#bfe3ff';c.fillRect(-24,hy-4,10,6);c.fillRect(14,hy-4,10,6);break;
    case 'doom':c.fillStyle='#b8bec6';c.beginPath();c.ellipse(hx,hy,hr,hr+8,0,0,7);c.fill();c.fillStyle='#16181c';c.fillRect(-28,hy-12,20,8);c.fillRect(8,hy-12,20,8);c.fillRect(-16,hy+22,32,6);
      c.fillStyle='#173f22';c.beginPath();c.moveTo(-hr-18,hy+40);c.quadraticCurveTo(-hr-24,hy-hr-30,0,hy-hr-34);c.quadraticCurveTo(hr+24,hy-hr-30,hr+18,hy+40);c.lineTo(hr+4,hy+40);c.quadraticCurveTo(hr+4,hy-hr-8,0,hy-hr-10);c.quadraticCurveTo(-hr-4,hy-hr-8,-hr-4,hy+40);c.closePath();c.fill();
      glowCircle(c,-18,hy-8,18,'#3dff8a',.6);glowCircle(c,18,hy-8,18,'#3dff8a',.6);break;
    default:skinHead();c.fillStyle=C.hair||'#222';c.beginPath();c.arc(hx,hy,hr+3,Math.PI*1.02,Math.PI*1.98);c.fill();if(C.long){c.fillRect(-hr-3,hy-6,16,74);c.fillRect(hr-13,hy-6,16,74)}
      if(C.temples){c.fillStyle='#d8d8d8';c.fillRect(-hr-2,hy-10,8,26);c.fillRect(hr-6,hy-10,8,26)}if(C.beard){c.fillStyle=C.hair;c.fillRect(-10,hy+24,20,20)}
      c.fillStyle='#222';c.fillRect(-24,hy-4,12,6);c.fillRect(12,hy-4,12,6);
  }
  c.restore();
  if(opt.label!==false){c.font=`800 ${Math.round(20+16*Math.min(1,s))}px "JetBrains Mono"`;c.textAlign='center';c.textBaseline='middle';c.fillStyle=opt.labelCol||'rgba(255,255,255,.85)';c.fillText(opt.name||C.name,x,y+34*Math.max(.8,s))}
}
function baby(c,x,y,s,lt){c.save();c.translate(x,y);c.scale(s,s);glowCircle(c,0,-60,140,'#ffd8a8',.35);c.fillStyle='#e9eef6';c.beginPath();c.ellipse(0,-40,70,48,0,0,7);c.fill();c.fillStyle='#e3b591';c.beginPath();c.arc(0,-100,36,0,7);c.fill();c.fillStyle='#222';c.fillRect(-14,-104,8,4);c.fillRect(6,-104,8,4);c.restore();
  c.font='800 32px "JetBrains Mono"';c.textAlign='center';c.fillStyle='rgba(255,255,255,.85)';c.fillText('FRANKLIN',x,y+30)}
function galactus(c,x,y,s,lt){c.save();c.translate(x,y);c.scale(s,s);glowCircle(c,0,0,700,'#a86bff',.5);
  c.fillStyle='#3a2a6e';c.beginPath();c.moveTo(-420,420);c.lineTo(-300,100);c.lineTo(300,100);c.lineTo(420,420);c.closePath();c.fill();// shoulders
  c.fillStyle='#5b3fa8';c.beginPath();c.moveTo(-170,140);c.lineTo(-200,-120);c.lineTo(-330,-380);c.lineTo(-250,-390);c.lineTo(-120,-210);c.lineTo(120,-210);c.lineTo(250,-390);c.lineTo(330,-380);c.lineTo(200,-120);c.lineTo(170,140);c.closePath();c.fill();// helmet prongs
  c.fillStyle='#8a6fd6';c.fillRect(-26,-210,52,170);c.fillStyle='#1a1030';c.beginPath();c.ellipse(0,0,120,150,0,0,7);c.fill();// face shadow
  const e=.7+.3*Math.sin(lt*3);c.fillStyle=rgba('#ff4d5e',e);c.beginPath();c.ellipse(-48,-10,30,10,0,0,7);c.ellipse(48,-10,30,10,0,0,7);c.fill();glowCircle(c,-48,-10,50,'#ff4d5e',e*.6);glowCircle(c,48,-10,50,'#ff4d5e',e*.6);
  c.fillStyle='#d9c2ff';c.font='900 64px "Inter Display"';c.textAlign='center';c.restore()}

// ---------- scene kinds using characters ----------
function castRow(c,ids,lt,acc,opt={}){const n=ids.length;if(n>4&&!opt.row){const h=Math.ceil(n/2);castRow(c,ids.slice(0,h),lt,acc,{...opt,row:1,y:VY+30,s:.62});castRow(c,ids.slice(h),lt,acc,{...opt,row:1,y:VY+390,s:.62,delay:.3});return}
  const s=opt.s||Math.min(1.1,2.8/n);const span=Math.min(900,n*260*s+40);const y=opt.y||VY+330;
  ids.forEach((id,i)=>{const x=n===1?CX:CX-span/2+span*(i+.5)/n;const p=back((lt-.1-(opt.delay||0)-i*.14)/.5);if(p<=0)return;
    c.save();c.globalAlpha*=clamp(p);c.translate(x,y);c.scale(.6+.4*p,.6+.4*p);c.translate(-x,-y);
    glowCircle(c,x,y-230*s,260*s,acc,.28);hero(c,id,x,y,s,lt,{pose:(opt.poses||{})[id],holdMask:opt.holdMask&&id===opt.holdMask});c.restore()})}
K.cast=(c,sc,lt,acc)=>{
  if(sc.chip){const p=ease((lt-.05)/.4);c.save();c.globalAlpha*=p;c.font='800 40px "JetBrains Mono"';const w=c.measureText(sc.chip).width+56;rr(c,CX-w/2,625,w,70,35);c.fillStyle=rgba(acc,.18);c.fill();c.strokeStyle=acc;c.lineWidth=3;c.stroke();txt(c,sc.chip,CX,662,'800 40px "JetBrains Mono"','#fff');c.restore()}
  if(sc.vs){c.save();c.translate(-250,0);castRow(c,[sc.cast[0]],lt,'#4aa8ff',{y:VY+360,s:1});c.restore();c.save();c.translate(250,0);castRow(c,[sc.cast[1]],lt,'#ff4d5e',{y:VY+360,s:1});c.restore();
    const v=back((lt-.6)/.4);c.save();c.translate(CX,VY-250);c.scale(v,v);txt(c,'VS',0,0,'900 130px "Inter Display"',acc);c.restore();return}
  castRow(c,sc.cast,lt,acc,{poses:sc.poses,holdMask:sc.holdMask,y:sc.y?VY+sc.y:undefined});
  if(sc.baby)baby(c,CX+330,VY+330,1,lt);
};
K.dust=(c,sc,lt,acc)=>{const ids=sc.cast||['ironman','strange','cap','bucky','loki','sam'];const gone=sc.reverse?1-clamp((lt-.2)/1.6):clamp((lt-.3)/1.8);const R=rng(3);const n=ids.length,s=.62;
  ids.forEach((id,i)=>{const x=110+i*(860/(n-1)),y=VY+330;const half=i%2===1;
    hero(c,id,x,y,s,lt,{alpha:half?1-gone:1,label:half&&gone>.5?false:true});
    if(half&&gone>0){const col=CH[id].suit;for(let k=0;k<110;k++){const px=x+(R()-.5)*120,py=y-R()*300,sp=.5+R();const p=clamp(gone*1.4-R()*.4);c.fillStyle=rgba(k%3?col:'#cfd6ff',(1-p)*.9);c.fillRect(px+p*280*sp,py-p*170*sp+Math.sin(k+lt*3)*6*p,6,6)}}});
  if(sc.big)txt(c,sc.big,CX,VY-180,'900 150px "Inter Display"',acc)};
const _gems=K.gems;K.gems=(c,sc,lt,acc)=>{if(sc.who){hero(c,sc.who,CX,VY+380,1.05,lt,{pose:'snap'});
  const h=[CX+(CH[sc.who].bulk||1)*78*1.05+40*1.05,VY+380-560*1.05];const snap=clamp((lt-(sc.at??99))/.25);if(snap>0)glowCircle(c,h[0],h[1],900*snap,'#ffffff',1-snap*.5);
  glowCircle(c,h[0],h[1],140,'#ffc94a',.5+.2*Math.sin(lt*6));if(sc.big)txt(c,sc.big,CX,VY-200,'900 120px "Inter Display"','#fff');return}_gems(c,sc,lt,acc)};
K.pass=(c,sc,lt,acc)=>{const p=eio((lt-.5)/1.3);const s=1.0;hero(c,sc.from||'oldsteve',290,VY+360,s,lt,{name:sc.a});const sam=CH[sc.to||'sam'];const keep=sam.shield;sam.shield=false;hero(c,sc.to||'sam',790,VY+360,s,lt,{name:sc.b,labelCol:acc});sam.shield=keep;
  const x=290+70+(790-70-290-70)*p,y=VY+150-Math.sin(p*3.14)*260;c.save();c.translate(x,y);c.rotate(p*12);shieldDraw(c,0,0,80);c.restore();glowCircle(c,x,y,160,acc,.35)};
K.throne=(c,sc,lt,acc)=>{const p=ease(lt/1.4);const cols=['#3dff8a','#a86bff','#3ee6ff','#ffc94a'];
  for(let i=0;i<16;i++){const an=i/16*6.28+.2;const r0=560;c.strokeStyle=rgba(cols[i%4],.8);c.lineWidth=6;c.shadowColor=cols[i%4];c.shadowBlur=18;c.beginPath();const x0=CX+Math.cos(an)*r0,y0=VY+Math.sin(an)*r0;c.moveTo(x0,y0);c.quadraticCurveTo(CX+Math.cos(an+.6)*260,VY+Math.sin(an+.6)*260,x0+(CX-x0)*p,y0+(VY-160-y0)*p);c.stroke()}
  c.shadowBlur=0;glowCircle(c,CX,VY-120,300,acc,.5+.3*Math.sin(lt*3));c.fillStyle='#d6aa2c';rr(c,CX-150,VY+60,300,280,30);c.fill();hero(c,'loki',CX,VY+330,.95,lt,{pose:'raise'})};
K.devourer=(c,sc,lt,acc)=>{const a=ease(lt/1.2);c.save();c.globalAlpha*=a;galactus(c,CX,VY-120,.95+.05*a,lt);c.restore();const sh=Math.sin(lt*40)*4*a;planet(c,CX+sh,VY+330,105,'#4aa8ff',lt,null)};
K.doom=(c,sc,lt,acc)=>{const R=rng(2);for(let i=0;i<90;i++){const x=R()*W,y=VY+520-((lt*120*(.5+R())+R()*900)%900);c.fillStyle=rgba(acc,.5*R());c.fillRect(x,y,4,4)}
  glowCircle(c,CX,VY-40,420,acc,.45+.15*Math.sin(lt*3));
  if(sc.hidden){hood(c,CX,VY+40,1.25*ease(lt/.8),acc,lt);const h=[CX+170,VY+110];c.fillStyle='#b8bec6';c.beginPath();c.ellipse(h[0],h[1],46,58,0,0,7);c.fill();c.fillStyle='#16181c';c.fillRect(h[0]-26,h[1]-16,18,9);c.fillRect(h[0]+8,h[1]-16,18,9);c.fillRect(h[0]-14,h[1]+20,28,6);glowCircle(c,h[0],h[1],90,acc,.4)}
  else hero(c,'doom',CX,VY+330,1.15*ease(lt/.8)+.001,lt,{label:false});
  if(sc.big){const p=ease((lt-.4)/.5);txt(c,sc.big,CX,VY+400+(1-p)*40,'900 120px "Inter Display"',rgba('#ffffff',p))}};
