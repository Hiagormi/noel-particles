const TAU = 2*Math.PI;
const clamp = (x,a=0,b=1)=>Math.min(b,Math.max(a,x));
function ease(a,b,x){
  const k=clamp((x-a)/(b-a));
  return k*k*(3-2*k);
}
function halo(c,x,y,w,h,alpha,color='118,207,255'){
  c.save();
  c.translate(x,y);
  c.scale(w,h);
  const glow=c.createRadialGradient(0,0,0,0,0,1);
  glow.addColorStop(0,'rgba('+color+','+alpha+')');
  glow.addColorStop(.37,'rgba('+color+','+alpha*.47+')');
  glow.addColorStop(1,'rgba('+color+',0)');
  c.fillStyle=glow;
  c.fillRect(-1,-1,2,2);
  c.restore();
}
function glitter(c,x,y,d,p=1){
  c.save();
  c.translate(x,y);
  c.scale(d,d);
  c.fillStyle='rgba(221,249,255,'+p+')';
  c.beginPath();
  c.moveTo(1,0);
  for(let i=0;i<4;i++){
    c.quadraticCurveTo(.07,.035,0,i%2?1:1.42);
    c.rotate(Math.PI/2);
  }
  c.fill();
  c.restore();
}
// A frost crystal with six cut-glass ribs. The glow is drawn separately from the facets.
function snowflake(c,x,y,size,t){
  const impact=1-ease(4.76,5.45,t);
  const flash=ease(4.64,4.8,t)*impact;
  const shimmer=.92+.08*Math.cos(t*3);
  c.save();
  c.translate(x,y);
  c.scale(size/60,size/60);
  halo(c,0,0,160,165,.14*shimmer+flash*.55,'105,175,255');
  halo(c,0,0,72,72,.29*shimmer);
  const yaw=1-.64*ease(4.78,4.45,t)*(.5+.5*Math.cos(t*9+1.2));
  c.scale(yaw,1);
  c.rotate(t<4.78?(t-4.78)*2.44:Math.sin((t-4.78)*.45)*.28+(t-4.78)*.045);
  c.lineJoin='round';
  c.lineCap='round';
  const rib=new Path2D();
  rib.moveTo(0,0); rib.lineTo(0,-60);
  for(let d=14;d<=52;d+=7.6){
    const k=(58-d)*.31+1.9;
    for(const side of [-1,1]){
      rib.moveTo(0,-d);rib.lineTo(side*k,-d-k*.95);
      if(d<41){
        rib.moveTo(side*k*.67,-d-k*.64);rib.lineTo(side*k*.73,-d-k*1.13);
      }
    }
  }
  for(let j=0;j<6;j++){
    c.strokeStyle='rgba(115,221,255,.23)';
    c.lineWidth=5;
    c.stroke(rib);
    c.strokeStyle='rgba(243,255,255,.97)';
    c.lineWidth=1.73;
    c.stroke(rib);
    c.fillStyle='#defaff';
    c.beginPath();
    c.moveTo(0,-61); c.lineTo(-3,-32); c.lineTo(0,-10); c.lineTo(3,-32);c.closePath();
    c.moveTo(0,-64);c.lineTo(2.3,-59);c.lineTo(0,-54);c.lineTo(-2.3,-59);c.fill();
    c.beginPath();
    c.moveTo(0,-27); c.lineTo(8,-14); c.lineTo(23.4,-13.5);
    c.lineWidth=1.4; c.stroke();
    c.rotate(TAU/6);
  }
  halo(c,0,0,42,42,.97);
  halo(c,0,0,26,26,1,'223,255,255');
  glitter(c,0,0,24+flash*38,1);
  c.restore();
}

function flight(t){
  if(t<.4){
    const f=(t+.29)/.69;
    return [210-60*(1-f)**2,234+430*f*f,48];
  }
  if(t<1.39){
    const f=(t-.4)/.99;
    return [210+41*Math.sin(f*Math.PI)+10*f,664-27*f-249*4*f*(1-f),43+7*Math.sin(f*Math.PI)];
  }
  if(t<2.5){
    const f=(t-1.39)/1.11;
    return [220+137*Math.sin(Math.PI*f)-578*ease(.41,1,f),637+196*ease(0,.9,f),47-7*f];
  }
  const f=clamp((t-2.5)/2.28), a=f*TAU*3.93;
  return [-358*Math.cos(a)*(1-f),833-714*f-59*(1-f)*Math.sin(a),40+Math.sin(a)*7+20*f];
}
function camera(t){
  return Math.min(1.39,t)*1070-115*ease(1.39,2.01,t);
}
function comet(c,t){
  const history=.91+.53*ease(2.35,2.95,t);
  const tail=(age)=>{
    const time=t-age, [x,y]=flight(time);
    const dx=camera(time)-camera(t);
    return [x+dx,y-(Math.min(0,dx+560))*.123];
  };
  const fade=1-ease(4.76,5.15,t);
  c.save();
  c.globalAlpha=fade*.93;
  for(let line=0;line<6;line++){
    c.beginPath();
    for(let j=0;j<=165;j++){
      const f=j/165, age=f*history;
      const [x,y]=tail(age);
      const width=(4+14*f)*Math.sin(f*Math.PI*.83);
      const phase=3.7*age+t*3+line;
      c.lineTo(x+width*Math.sin(phase),y+width*Math.cos(phase*.81+line));
    }
    c.strokeStyle='rgba(171,231,255,.20)';
    c.lineWidth=.7;
    c.stroke();
  }
  for(let j=0;j<830;j++){
    const f=((j*.61803399+t*.69)%1)**1.4;
    const [x,y]=tail(f*history);
    const width=10+f*18;
    const d=(1+Math.sin(j*14.41)*.82)*(1-f)*1.98;
    c.globalAlpha=fade*(.7+.3*Math.cos(j*23+t*4))*(1-f*f);
    c.fillStyle=j%4?'#eaffff':'#87eaff';
    const px=x+width*Math.sin(j*4.327),py=y+width*Math.cos(j*23.167);
    if(j%23===1)glitter(c,px,py,d*3);
    else c.fillRect(px,py,d,d);
  }
  c.restore();
}
function ripple(c,t,hit){
  const u=t-hit;
  if(u<0 || u>1.65)return;
  const first=hit<1;
  const x=first?210+camera(hit)-camera(t):220+115*ease(0,.62,u);
  const y=first?664+u*107:637+116*ease(0,.74,u);
  const size=1-Math.exp(-4*u);
  c.save();
  c.translate(x,y);
  c.rotate(first?-.17:.115);
  c.scale(.48+.52*size,.48+.52*size);
  c.globalAlpha=(1-ease(.49,1.65,u));
  halo(c,0,0,380,93,.21);
  for(let j=0;j<3;j++){
    const r=(90+size*(first?211:112)+44*u)*(1-j*.29);
    c.beginPath(); c.ellipse(0,0,r,r*.228,0,0,TAU);
    c.strokeStyle=j?'rgba(185,242,255,.66)':'#ddffff';
    c.lineWidth=(j?1.7:4)+18*(1-size);
    c.shadowBlur=10;
    c.shadowColor='#9ce8ff';
    c.stroke();
  }
  c.shadowBlur=0;
  halo(c,0,0,182,58,1-size);
  halo(c,0,0,168,44,(1-size)**2,'200,255,255');
  halo(c,0,0,125,38,(1-size)**2,'227,255,255');
  halo(c,0,0,138,115,1-size);
  for(let j=0;j<235;j++){
    const a=j*2.39, v=.5+.5*Math.sin(j*27.6);
    const d=(30+size*(first?216:127))*(.54+.33*Math.sin(j*2.7));
    const py=d*.22*Math.sin(a)-Math.max(0,(159*size-132*u)*v);
    c.fillStyle='rgba(210,250,255,'+(.25+v*.7)+')';
    c.fillRect(Math.cos(a)*d,py,v*3+1,v*3+1);
  }
  c.restore();
}
function garland(c,t,rotation,tilt,opacity){
  const fraction=ease(5.05,5.8,t);
  if(!fraction || !opacity)return;
  c.save();
  const limit=Math.round(520*fraction);
  const path=[];
  for(let j=0;j<=limit;j++){
    const f=1-j/530;
    const a=(1-f)*TAU*4.28-.25+rotation;
    const r=f*333;
    const x=r*Math.cos(a),z=r*Math.sin(a);
    const y=174+597*f+23*f**4+z*(.158+tilt);
    path.push([x,y,Math.sin(a)]);
  }
  c.lineCap='round';
  c.lineJoin='round';
  function strand(start,end,width,alpha,color){
    c.globalAlpha=alpha*opacity;
    c.strokeStyle=color;
    c.lineWidth=width;
    c.beginPath();
    for(let i=start;i<=end;i++)c.lineTo(path[i][0],path[i][1]);
    c.stroke();
  }
  strand(0,limit,16,.021,'#8dceff');
  strand(0,limit,8,.046,'#92e8ff');
  strand(0,limit,4.5,.12,'#a1faff');
  for(let i=0;i<limit;i+=5){
    const z=path[i][2];
    strand(i,Math.min(i+5,limit),1.72+.46*z,.74+.25*z,'#edfeff');
  }
  for(let j=0;j<limit;j++){
    const [x,y,z]=path[j];
    const pulse=Math.sin(j*43.13+t*2.1);
    c.globalAlpha=opacity*(.16+.14*pulse)*(.76+.24*z);
    c.fillStyle='#c9faff';
    c.fillRect(x+7*Math.sin(25*j),y+5*Math.cos(j*23.21),2,2);
    if(j%29===3){
      c.globalAlpha=opacity*(.3+.7*pulse*pulse);
      halo(c,x,y,19,19,.3);
      glitter(c,x,y,3.6+4*pulse*pulse);
    }
  }
  c.restore();
}

function renderCrystal(c,{clock:t,angle,lean,scatter,ribbon},opacity=1){
  c.save();
  c.globalCompositeOperation='lighter';
  if(t<5.15){
    ripple(c,t,.4);
    ripple(c,t,1.39);
    comet(c,t);
  }
  if(t>4.72){
    const reveal=ease(4.72,5.89,t)*(1-scatter)*opacity;
    const ring=ease(4.83,6.45,t);
    c.globalAlpha=reveal;
    halo(c,0,416,424,564,.085,'61,125,202');
    halo(c,0,266,169,219,.18,'64,216,240');
    halo(c,0,193,60,148,.42,'85,202,255');
    halo(c,0,889,216,49,.24);
    halo(c,0,889,107,24,.37,'214,244,255');
    c.beginPath();
    c.ellipse(0,898,600*ring,116*ring,0,0,TAU);
    c.strokeStyle='rgba(133,212,255,'+(.025+.37*(1-ring))+')';
    c.lineWidth=1.35;
    c.stroke();
    c.globalAlpha=1;
    if(ribbon)garland(c,t,angle,lean,(1-scatter)*ease(5.0,5.55,t)*opacity);
  }
  const [x,y,r]=flight(t);
  c.globalAlpha=opacity;
  snowflake(c,x,y,r,t);
  c.restore();
  if(t>6.03){
    c.save();
    c.globalAlpha=(1-.86*scatter)*opacity;
    window.drawGreeting(c,0,967,468,clamp((t-6.03)/2.32),t);
    c.restore();
  }
}
