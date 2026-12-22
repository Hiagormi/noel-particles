const $=id=>document.getElementById(id);
const stage=$('stage'),dust=$('dust'),light=$('light'),ctx=light.getContext('2d');
const music=$('music'),viewer=$('viewer'),panel=$('panel');
const state={clock:0,unit:1,angle:-1.152,zoom:1,lean:0,snow:1,ribbon:true,scatter:0,cursor:{x:0,y:0,power:0}};
Object.assign(state,{from:0,to:0,morph:1,yaw:0,followX:0,followY:0,finaleAt:Infinity});
let timer,scale=1,dpr=1,targetZoom=1,targetLean=0,spin=0,spread=false,hover=0;
let render;
try { render=makeParticles(dust); }
catch (error) {
  $('toast').textContent=error.message;
  $('toast').hidden=false;
  throw error;
}
function resize(){
  const w=innerWidth,h=innerHeight;
  dpr=Math.min(2.5,devicePixelRatio,Math.sqrt(4350000/(w*h)));
  const inset=w<=610 ? 150 : Math.max(0,133-h*.102);
  scale=Math.min((h-inset)/1080,w/830);
  state.unit=scale*dpr;
  for(const el of [dust,light]){
    el.width=Math.round(w*dpr);
    el.height=Math.round(h*dpr);
  }
}
resize();
window.addEventListener('resize',resize);
function tip(message,ms=3200){
  clearTimeout(timer);
  $('toast').textContent=message;
  $('toast').hidden=false;
  timer=setTimeout(()=>$('toast').hidden=true,ms);
}
const tabs=Array.from(document.querySelectorAll('.scene'));
let running=true,nextAt=cues[0],morphStart=0,queued=null;
function showRunning(on){
  running=on;
  const el=$('play');
  el.setAttribute('aria-pressed',String(on));
  el.setAttribute('aria-label',on?'暂停换景':'连续播放');
  el.title=on?'停留在当前场景':'继续自动换景';
  el.querySelector('span').textContent=on?'停留':'连播';
  el.querySelector('path').setAttribute('d',on?'M8 5v14m8-14v14':'M6 4l13 8-13 8Z');
}
function selectScene(id,automatic=false){
  if(!automatic){
    showRunning(false);
    state.finaleAt=Infinity;
    if(state.clock<8.6)skipIntro();
  }
  setSpread(false,false);
  if(state.morph<1){queued=id;return;}
  if(id===state.to)return;
  state.from=state.to;
  state.to=id;
  state.morph=0;
  state.yaw=0;
  spin=targetLean=0;
  morphStart=automatic?nextAt:state.clock;
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===id)));
  if(automatic && id===0){
    state.finaleAt=morphStart;
    showRunning(false);
  }
}
function updateShow(){
  if(running && state.clock>=nextAt && state.morph===1){
    selectScene((state.to+1)%scenes.length,true);
    nextAt+=5.4;
  }
  if(state.morph<1){
    state.morph=clamp((state.clock-morphStart)/1.65);
    if(state.morph===1){
      state.from=state.to;
      if(queued!==null){
        const id=queued;
        queued=null;
        selectScene(id);
      }
    }
  }
}
tabs.forEach((tab,i)=>{
  tab.style.setProperty('--hue',colors[i]);
  tab.onclick=()=>selectScene(i);
});
$('play').onclick=()=>{
  showRunning(!running);
  if(running){
    queued=null;
    state.finaleAt=Infinity;
    setSpread(false,false);
    nextAt=state.clock<8.6?cues[0]:state.clock+2.1;
  }
};
function ignite(x,y){
  if(state.clock<5.85)skipIntro();
  burstAt(x,y,state.clock+.32,Math.floor(Math.random()*5));
}
$('fire').onclick=()=>{
  const dx=Math.min(470,innerWidth/(scale*state.zoom)*.26);
  ignite(-dx,330);
  burstAt(dx,265,state.clock+.65,3);
  burstAt(0,325,state.clock+1.04,4);
};
function setSpread(open,manual=true){
  if(state.clock<5.85)skipIntro();
  if(manual){showRunning(false);queued=null;}
  spread=open;
  $('explode').querySelector('span').textContent=open?'聚合':'散开';
}
function setPanel(show){
  panel.hidden=!show;
  $('options').setAttribute('aria-expanded',String(show));
}
$('options').onclick=()=>setPanel(panel.hidden);
document.addEventListener('pointerdown',e=>{
  if(!panel.contains(e.target)&&!$('options').contains(e.target))setPanel(false);
});
$('reset').onclick=()=>{
  targetZoom=1;targetLean=0;spin=0;state.angle=state.yaw=0;
  setPanel(false);
};
$('explode').onclick=()=>setSpread(!spread);
$('snow').onchange=e=>state.snow=Number(e.target.checked);
$('ribbon').onchange=e=>state.ribbon=e.target.checked;
$('full').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{tip('当前浏览器不支持全屏');}
};
let idleTimer;
function wake(){
  document.documentElement.classList.remove('idle');
  clearTimeout(idleTimer);
  if(document.fullscreenElement) idleTimer=setTimeout(()=>{
    if(panel.hidden)document.documentElement.classList.add('idle');
  },2300);
}
document.addEventListener('fullscreenchange',()=>{
  const text=document.fullscreenElement?'退出全屏':'全屏';
  $('full').title=text;
  $('full').setAttribute('aria-label',text);
  $('full').querySelector('span').textContent=text;
  wake();
});
window.addEventListener('pointermove',wake);
window.addEventListener('pointerdown',wake);

function skipIntro(){
  state.clock=8.6;
  state.angle=0;
}
let soundEnabled=false;
function soundMode(on){
  $('sound').setAttribute('aria-pressed',String(on));
  $('sound').querySelector('span').textContent=on?'关闭音乐':music.ended?'重播音乐':'开启音乐';
  $('sound').title=on?'关闭音乐':'带音乐重播';
  $('wave').setAttribute('d',on?'M15 8q4 4 0 8M18 5q7 7 0 14':'m16 10 5 5m-5 0 5-5');
}
function replay(){
  targetZoom=1;targetLean=0;spin=0;state.angle=-1.152;
  state.scatter=0;state.zoom=1;state.lean=0;state.clock=0;
  spread=false;
  state.from=state.to=state.yaw=state.followX=state.followY=0;
  state.morph=1;state.finaleAt=Infinity;
  queued=null;nextAt=cues[0];
  fireworks.length=trail.length=0;
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===0)));
  showRunning(true);
  $('explode').querySelector('span').textContent='散开';
  music.currentTime=0;
  if(soundEnabled){
    soundMode(true);
    music.play().catch(error=>{
      if(error.name==='AbortError')return;
      soundEnabled=false;
      soundMode(false);
      tip(error.name==='NotAllowedError'?'浏览器阻止了播放，请允许此页播放声音后再点开启音乐':'音乐播放失败，请先解压整个项目，用 Edge 或 Chrome 打开',5500);
    });
  }
}
$('again').onclick=replay;
$('sound').onclick=()=>{
  if(!music.paused){soundEnabled=false;music.pause();soundMode(false);return;}
  soundEnabled=true;
  replay();
};
music.onended=()=>soundMode(false);

const pointers=new Map();
let drag,pinchGap,hold;
function gap(){
  const [a,b]=pointers.values();
  return Math.hypot(a.x-b.x,a.y-b.y);
}
function point(x,y,draw=false){
  state.cursor.x=(x-innerWidth*.5)/(scale*state.zoom);
  state.cursor.y=540+(y-innerHeight*.5)/(scale*state.zoom);
  hover=1;
  if(draw && state.clock>=5.85)traceAt(state.cursor.x,state.cursor.y,state.clock);
}
stage.addEventListener('pointerdown',e=>{
  if(e.target.closest('button'))return;
  stage.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  clearTimeout(hold);
  if(pointers.size===1){
    drag={x:e.clientX,y:e.clientY,moved:false};
    spin=0;
    hold=setTimeout(()=>{
      if(drag.moved)return;
      drag.moved=true;
      point(drag.x,drag.y);
      ignite(state.cursor.x,state.cursor.y);
    },480);
  }else{
    pinchGap=gap();
    drag.moved=true;
  }
});
stage.addEventListener('pointermove',e=>{
  point(e.clientX,e.clientY,pointers.size<2);
  const last=pointers.get(e.pointerId);
  if(!last)return;
  const dx=e.clientX-last.x,dy=e.clientY-last.y;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2){
    const current=gap();
    if(pinchGap)targetZoom=clamp(targetZoom*current/pinchGap,.64,1.85);
    pinchGap=current;
    return;
  }
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true;
  if(!drag.moved)return;
  if(state.clock<5.85)skipIntro();
  const step=dx/(270*scale);
  state.angle+=step;
  state.yaw+=step;
  spin=clamp(step*25,-2.8,2.8);
  targetLean=clamp(targetLean+dy/(1000*scale),-.18,.19);
});
stage.addEventListener('pointerup',e=>{
  clearTimeout(hold);
  if(!pointers.delete(e.pointerId))return;
  if(!pointers.size && !drag.moved){
    if(state.clock<5.85)skipIntro();
    else setSpread(!spread);
  }
});
stage.addEventListener('pointercancel',e=>{clearTimeout(hold);pointers.delete(e.pointerId);});
stage.addEventListener('wheel',e=>{
  e.preventDefault();
  targetZoom=clamp(targetZoom*Math.exp(-.001*e.deltaY),.64,1.85);
},{passive:false});

const photos=[];
let selected;
function showPhoto(item){
  selected=item;
  $('picture').replaceChildren(item.img.cloneNode());
  viewer.showModal();
}
$('add').onclick=()=>$('picker').click();
$('picker').onchange=async e=>{
  const files=Array.from(e.target.files);
  e.target.value='';
  for(const file of files){
    const img=new Image();
    img.src=URL.createObjectURL(file);
    img.alt=file.name;
    try{await img.decode();}
    catch{URL.revokeObjectURL(img.src);tip('这张照片无法读取，请换一张试试');continue;}
    const button=document.createElement('button');
    button.className='photo';
    const item={img,button};
    button.append(img);
    button.onclick=()=>showPhoto(item);
    photos.push(item);
    $('photos').append(button);
    if(state.clock<6)skipIntro();
  }
};
$('close').onclick=()=>viewer.close();
viewer.onclick=e=>{if(e.target===viewer)viewer.close();};
$('remove').onclick=()=>{
  viewer.close();
  URL.revokeObjectURL(selected.img.src);
  selected.button.remove();
  photos.splice(photos.indexOf(selected),1);
};
viewer.onclose=()=>$('picture').replaceChildren();
function placePhotos(){
  const {angle,clock,zoom,lean}=state;
  const offTree=state.to===0?(state.from===0?0:1-state.morph):state.from===0?state.morph:1;
  const k=Math.max(state.scatter,offTree);
  const width=Math.min(innerWidth*.4,scale*zoom*565);
  photos.forEach(({button},i)=>{
    const f=(i*.382+.37)%1, depth=.29+.66*f;
    const a=angle+1.12+i*2.4;
    const z=Math.sin(a),r=329*depth;
    const orbit=TAU*i/photos.length+angle*.57;
    const x=(1-k)*Math.cos(a)*r*scale*zoom+k*width*Math.cos(orbit);
    const y=(1-k)*(170+635*depth+z*r*(.14+lean)-540)+k*(284*Math.sin(orbit)-12);
    const w=clamp((84+74*k)*scale*zoom,44,190)*(1+z*.15);
    const alpha=ease(5.4,6.34,clock)*(.73+.27*z*(1-k)+.27*k);
    button.style.cssText='width:'+w+'px;z-index:'+Math.round(100+z*90)+';opacity:'+alpha+
      ';transform:translate(-50%,-50%) translate('+x+'px,'+y*scale*zoom+'px) rotate('+Math.cos(a)*6+'deg)';
    button.hidden=alpha<.02;
  });
}

let handOn=false,palmX;
function stopHands(error){
  handOn=false;
  handControl.stop();
  palmX=undefined;
  $('status').hidden=true;
  $('hand').setAttribute('aria-pressed','false');
  if(error)tip(error.message,4800);
}
const handControl=createHandControl({
  video:$('camera'),
  onStatus(status){
    palmX=undefined;
    $('status').textContent={
      loading:'正在加载本地手势模型',
      searching:'请将整只手放入左侧画面',
      tracking:'已识别 · 比 V 换景 · 食指画光'
    }[status];
  },
  onMove(x,y,pose){
    if(palmX!==undefined && !viewer.open && pose!=='point'){
      state.angle+=(x-palmX)*4.7;
      state.yaw+=(x-palmX)*2.6;
    }
    palmX=pose==='point'?undefined:x;
    if(!viewer.open)point(x*innerWidth,y*innerHeight,pose==='point');
  },
  onAction(action){
    $('status').textContent={open:'已张掌 · 粒子散开',fist:'已握拳 · 粒子聚合',pinch:'已捏合',next:'比 V · 换景',point:'食指画圈 · 绽放心形烟花'}[action];
    if(action==='point')return;
    if(action==='next'){
      if(!viewer.open)selectScene((state.to+1)%scenes.length);
      return;
    }
    if(action==='pinch'){
      if(viewer.open){viewer.close();return;}
      if(!photos.length){ignite(state.cursor.x,state.cursor.y);return;}
      const nearest=photos.reduce((a,b)=>Number(a.button.style.zIndex)>Number(b.button.style.zIndex)?a:b);
      showPhoto(nearest);
    }else if(!viewer.open)setSpread(action==='open');
  },
  onError:stopHands
});
$('hand').onclick=async()=>{
  if(handOn){stopHands();return;}
  handOn=true;
  $('status').hidden=false;
  $('status').textContent='正在启动摄像头';
  $('hand').setAttribute('aria-pressed','true');
  try{await handControl.start();}
  catch(error){stopHands(error);}
};
document.addEventListener('keydown',e=>{
  if(viewer.open)return;
  if(e.key==='Escape')setPanel(false);
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();
    selectScene((state.to+(e.key==='ArrowRight'?1:scenes.length-1))%scenes.length);
  }
  if(e.code==='Space' && e.target===document.body){
    e.preventDefault();
    setSpread(!spread);
  }
});
let lastFrame=performance.now();
function tick(now){
  const delta=Math.max(0,(now-lastFrame)/1000);
  lastFrame=now;
  const dt=Math.min(.065,delta);
  // 跳过片头后，音频定位或重缓冲不能把树带回开场。
  state.clock=music.paused || state.clock>=8.6 ? state.clock+delta : Math.max(state.clock,music.currentTime);
  updateShow();
  if(!pointers.size && !viewer.open && palmX===undefined){
    if($('auto').checked)state.angle+=.128*delta;
    state.angle+=spin*dt;
    state.yaw+=spin*dt;
  }
  spin*=Math.exp(-4*dt);
  state.zoom+=(targetZoom-state.zoom)*(1-Math.exp(-11*dt));
  state.lean+=(targetLean-state.lean)*(1-Math.exp(-9*dt));
  state.scatter+=clamp((spread?1:0)-state.scatter,-dt*1.14,dt*1.14);
  state.cursor.power+=(hover-state.cursor.power)*(1-Math.exp(-13*dt));
  const drift=state.cursor.power*(state.to===3?.33:.12);
  state.followX+=(clamp(state.cursor.x*drift,-125,125)-state.followX)*(1-Math.exp(-4*dt));
  state.followY+=(clamp((state.cursor.y-540)*drift,-64,64)-state.followY)*(1-Math.exp(-4*dt));
  hover*=Math.exp(-3*dt);
  const s=state.unit*state.zoom;
  render(state);
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,light.width,light.height);
  ctx.setTransform(s,0,0,s,light.width/2,light.height/2-540*s);
  paintShow(ctx,state);
  if(photos.length)placePhotos();
  requestAnimationFrame(tick);
}
let handsInterrupted=false;
document.addEventListener('visibilitychange',()=>{
  lastFrame=performance.now();
  if(document.hidden && handOn){
    handsInterrupted=true;
    stopHands();
  }else if(!document.hidden && handsInterrupted){
    handsInterrupted=false;
    tip('离开页面时摄像头已关闭，点“手势”可重新开启');
  }
});
requestAnimationFrame(tick);
