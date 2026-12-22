const scenes=['冰晶树','星河','鲸跃','蝶梦','金鹿'];
const cues=[11.4,16.8,22.2,27.6,33];
const fitWidth=[830,1680,1490,1290,1140];
const fireworks=[],trail=[];
const colors=['166,223,255','155,153,255','73,246,226','255,137,224','255,177,76'];

function burstAt(x,y,t,hue,heart=false){
  fireworks.push({x,y,t,hue,heart});
  if(fireworks.length>7)fireworks.shift();
}
function traceAt(x,y,t){
  const last=trail.at(-1);
  if(last && t-last.t<.08 && Math.hypot(last.x-x,last.y-y)<6)return;
  trail.push({x,y,t});
  if(trail.length>180)trail.shift();
  // A closed stroke with enough enclosed area rules out back-and-forth swipes.
  let area2=0,length=0,left=x,right=x,top=y,bottom=y;
  for(let i=trail.length-2;i>=0;i--){
    const a=trail[i],b=trail[i+1],step=Math.hypot(a.x-b.x,a.y-b.y);
    if(b.t-a.t>.23 || step>240 || a.closed)break;
    length+=step;
    area2+=(a.x-x)*(b.y-y)-(a.y-y)*(b.x-x);
    left=Math.min(left,a.x);right=Math.max(right,a.x);
    top=Math.min(top,a.y);bottom=Math.max(bottom,a.y);
    if(length<360 || Math.hypot(a.x-x,a.y-y)>length*.066)continue;
    if(Math.abs(area2)>.114*length*length){
      burstAt((left+right)/2,(top+bottom)/2,t,3,true);
      trail.at(-1).closed=true;
      break;
    }
  }
}
function drawTrail(c,t,hue){
  while(trail.length && t-trail[0].t>2.6)trail.shift();
  for(let j=1;j<trail.length;j++){
    const a=trail[j-1],b=trail[j],age=t-b.t;
    if(age>1.12 || b.t-a.t>.23 || Math.hypot(a.x-b.x,a.y-b.y)>240)continue;
    const life=(1-age/1.14)**2;
    c.globalAlpha=life;
    c.beginPath();
    c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);
    c.lineWidth=9;c.strokeStyle='rgba('+hue+',.19)';c.stroke();
    c.lineWidth=2.3;c.strokeStyle='#fff';c.stroke();
    c.fillStyle='rgb('+hue+')';
    for(let k=0;k<5;k++){
      const f=b.t*142+k*78.4;
      const x=b.x+(5+54*age)*Math.sin(f*7),y=b.y+age*age*46+(6+85*age)*Math.cos(f*2);
      c.fillRect(x,y,2.6,2.6);
      if(k===0)glitter(c,x,y,6);
    }
  }
  c.globalAlpha=1;
  const head=trail.at(-1);
  if(head && t-head.t<.2){
    halo(c,head.x,head.y,38,38,.64,hue);
    glitter(c,head.x,head.y,13);
  }
}

function fireworksAt(c,x,y,u,hue,scale,heart=false){
  if(u<-.56||u>2.75)return;
  c.save();
  c.translate(x,y);
  c.scale(scale,scale);
  if(u<0){
    const dy=u*u*2150;
    const g=c.createLinearGradient(0,dy,0,dy+165);
    g.addColorStop(0,'#fff');g.addColorStop(1,'rgba('+hue+',0)');
    c.fillStyle=g;c.fillRect(-1.25,dy,2.5,165);
    glitter(c,0,dy,11);halo(c,0,dy,36,55,.6,hue);
    c.restore();
    return;
  }
  const burst=Math.exp(-6*u);
  halo(c,0,0,310,250,.5*burst+.072,hue);
  halo(c,0,0,88,88,.98*burst,'255,255,255');
  c.lineCap='round';
  for(let j=0;j<144;j++){
    const angle=2.399963*j+y;
    const radius=(j%4===0?141:295)*Math.sqrt(1-(j/72-1)**2)*(1+.18*Math.cos(158*j+x));
    let a=radius*Math.cos(angle),b=radius*Math.sin(angle);
    if(heart){
      const size=(j%4===0?11:16)+.45*Math.cos(j*83);
      a=size*16*Math.sin(angle)**3;
      b=size*(5*Math.cos(2*angle)+2*Math.cos(3*angle)+Math.cos(4*angle)-13*Math.cos(angle)-4);
    }
    const fade=1-ease(.4+Math.sin(j)*.3,2+.66*Math.cos(j*45),u);
    if(fade<.01)continue;
    const r=1-Math.exp(-2.6*u);
    const flicker=.82+.18*Math.sin(j*32+17*u);
    c.globalAlpha=fade*flicker;
    c.strokeStyle=j%6?'rgba('+hue+',.75)':'#fff3dd';
    c.lineWidth=1.85;
    c.beginPath();
    c.moveTo(a*r,b*r+73*u*u);
    for(let k=1;k<5;k++){
      const p=Math.max(0,u-k*.036);
      const d=1-Math.exp(-2.6*p);
      c.lineTo(a*d,b*d+73*p*p);
    }
    c.stroke();
    c.fillStyle='rgb('+hue+')';
    for(let k=0;k<10;k++){
      const p=u-k*.054;
      if(p<=0)break;
      const d=1-Math.exp(-2.6*p);
      const w=4.5-.33*k;
      c.fillRect(a*d+Math.sin(j*23+k),b*d+73*p*p,w,w);
    }
    if(j%7===0)glitter(c,a*r,b*r+73*u*u,7);
  }
  c.restore();
}

function aurora(c,t,w){
  const hue='56,241,210';
  halo(c,0,335,w,302,.11,'6,136,221');
  halo(c,0,-376,w,470,.14,'5,76,198');
  // Curtains of individual rays with a bright, windblown lower edge.
  for(let j=0;j<2;j++){
    const band=j?'118,94,255':hue;
    const glow=c.createLinearGradient(0,0,0,-392);
    for(const [v,a] of [[0,0],[.065,.68],[.19,.32],[.55,.105],[1,0]])
      glow.addColorStop(v,'rgba('+band+','+a+')');
    c.fillStyle=glow;
    for(let x=-w;x<w;x+=4){
      const f=x*.006+t*.41+j*1.5;
      const y=-218-67*j+57*Math.sin(f)+31*Math.cos(f*1.7+t*.36)+54*Math.sin(x*.002-t*.46);
      const strength=.26+.13*Math.sin(f+.9)+.09*Math.cos(2*f)+.04*Math.sin(x*.49);
      c.save();
      c.translate(x,y);c.transform(1,0,.24*Math.cos(.001*x+1),1,0,0);
      c.globalAlpha=Math.max(0,strength)*(1-.18*Math.sin(.37*x+t));
      c.fillRect(0,-392,6,392);
      c.restore();
    }
  }
  // Bands of reflected starlight on the water.
  for(let j=0;j<26;j++){
    const depth=j/26;
    c.beginPath();
    for(let x=-w;x<=w;x+=9){
      const ph=x*.007+depth*4.5+t*.9;
      const y=306+depth*255+32*Math.sin(ph)+12*Math.cos(x*.013-t*1.4+depth*9);
      c.lineTo(x,y);
      if((x+w)%36===0){
        const s=.5+.5*Math.sin(x*293.24+j*51.8+t*2);
        c.fillStyle='rgba(137,248,255,'+(.48*s*s)+')';
        c.fillRect(x,y+10*Math.cos(x*j),2+s*11,1.2);
      }
    }
    c.strokeStyle='rgba(64,200,255,'+(.115-depth*.075)+')';
    c.lineWidth=j%4?1:2.4;c.stroke();
  }
  for(let j=0;j<102;j++){
    const f=(t*.09+j*.618)%1;
    const x=Math.sin(j*45)*w+f*108;
    const y=380-788*f;
    const r=1+6*((j*.14)%1)**4;
    c.strokeStyle='rgba(133,248,255,'+.38*Math.sin(f*Math.PI)+')';
    c.lineWidth=1.1;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
  }
}
function forest(c,t,w){
  const moonX=-Math.min(w*.65,521),moonY=-195;
  halo(c,moonX,moonY,500,502,.21,'255,159,64');
  halo(c,moonX,moonY,214,215,.27,'255,221,147');
  c.save();c.translate(moonX,moonY);
  const disk=c.createRadialGradient(21,-14,5,0,0,144);
  disk.addColorStop(0,'#965632');disk.addColorStop(.88,'#d0985d');disk.addColorStop(1,'#ffdf9e');
  c.fillStyle=disk;
  c.beginPath();c.arc(0,0,144,0,TAU);c.fill();
  c.strokeStyle='#ffeabc';c.lineWidth=1.6;c.stroke();
  c.clip();
  for(let i=0;i<660;i++){
    const r=152*Math.sqrt(.5+.5*Math.sin(i*1397.11));
    c.fillStyle=i%3?'rgba(71,35,46,.054)':'rgba(255,235,210,.068)';
    c.beginPath();c.arc(r*Math.cos(i*12),r*Math.sin(i*12),3+i%19,0,TAU);c.fill();
  }
  c.restore();
  halo(c,0,382,w*1.4,223,.145,'255,120,60');
  // Two layers of fir silhouettes, moving at different speeds.
  for(let j=0;j<2;j++){
    const fog=c.createLinearGradient(0,445,0,750);
    fog.addColorStop(0,j?'#030313':'#170f1c');
    fog.addColorStop(1,'#08041900');
    c.fillStyle=fog;
    for(let i=0;i<91;i++){
      const x=((i*34+32000-t*(j?132:65))%3094+3094)%3094-1547;
      if(Math.abs(x)>w+70)continue;
      const y=451+j*62+29*Math.sin(.006*x+t*.24)-47*Math.abs(x/w);
      const h=(36+91*(.5+.5*Math.sin(i*643+j*4)))*(1+Math.abs(x/w)*.85);
      c.beginPath();
      c.moveTo(x,y-h);
      for(let k=1;k<=6;k++){
        c.lineTo(x+.035*h*k,y-h+h*k/6);
        c.lineTo(x+.018*h*k,y-h+h*k/6);
      }
      c.lineTo(x+30,750);c.lineTo(x-30,750);
      for(let k=6;k>0;k--){
        c.lineTo(x-.035*h*k,y-h+h*k/6);
        c.lineTo(x-.018*h*(k-1),y-h+h*(k-1)/6);
      }
      c.fill();
    }
  }
  for(let i=0;i<780;i++){
    const a=(t*.29+i*.61803399)%1;
    const x=393-a*(w+445);
    const y=329+46*Math.sin(.008*x+t*2.4)+a*93*Math.sin(i*7.1371)-a*a*142;
    const d=1.4+2*Math.sin(i*4)**2;
    c.fillStyle='rgba(255,186,89,'+(.83-.59*a)+')';
    c.fillRect(x,y,d,d);
  }
}

function satellites(c,t,w){
  halo(c,0,0,714,483,.12,'119,60,253');
  for(let i=0;i<15;i++){
    const f=t*.34+i*2.4;
    const x=(w*.61+118*Math.sin(i))*Math.sin(f);
    const y=(254+168*Math.sin(i*45.7))*Math.cos(f)+59*Math.sin(t*1.25+i*23);
    c.save();
    c.translate(x,y);
    c.rotate(.42*Math.sin(f*2+t));
    c.globalAlpha*=.28+.52*(.5+.5*Math.sin(f));
    halo(c,0,0,48,48,.31,'250,108,248');
    c.scale((.7+.6*Math.cos(t*7.1+i*4))*(.6+.38*Math.sin(i)),.52+.38*Math.cos(i));
    c.fillStyle=i%2?'#f3a1ff':'#a0d6ff';
    for(let j=0;j<2;j++){
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(1,-13,19,-21,25,-21);
      c.bezierCurveTo(24,-2,15,0,7,1);c.bezierCurveTo(20,5,7,21,1,5);
      c.fill();c.scale(-1,1);
    }
    c.restore();
  }
}

function paintShow(c,state,preview=false){
  const {clock:t,from,to,morph,unit,zoom,scatter,followX=0,followY=0}=state;
  const half=c.canvas.width/(2*unit*zoom);
  const mix=ease(.08,.92,morph);
  const strength=id=>(from===id?1-mix:0)+(to===id?mix:0);
  if(strength(0)>.001){
    c.save();renderCrystal(c,state,strength(0));c.restore();
  }
  c.save();c.globalCompositeOperation='lighter';
  for(let id=1;id<=4;id++){
    const a=strength(id)*(1-.84*scatter);
    if(a<.005)continue;
    const fit=Math.min(1,half*2*zoom/fitWidth[id]);
    c.save();c.translate(0,524);
    // Draw the environment independently from the subject's movement.
    c.globalAlpha=a;
    if(id===2 || id===4){
      const bg=paintShow.bg ||= document.createElement('canvas');
      const halfH=c.canvas.height/(2*unit*zoom);
      const bw=Math.min(1920,c.canvas.width),bh=Math.round(bw/half*halfH);
      if(bg.width!==bw || bg.height!==bh){bg.width=bw;bg.height=bh;}
      const layer=bg.getContext('2d');
      layer.setTransform(1,0,0,1,0,0);
      layer.clearRect(0,0,bw,bh);
      layer.setTransform(bw/(2*half),0,0,bh/(2*halfH),bw/2,bh*(halfH-16)/(2*halfH));
      if(id===2)aurora(layer,t,half);else forest(layer,t,half);
      c.drawImage(bg,-half,16-halfH,2*half,2*halfH);
    }
    c.translate(followX,followY);c.scale(fit,fit);
    if(id===1){
      c.rotate(-.22);
      halo(c,0,0,800,474,.19,'79,86,225');
      halo(c,0,0,447,202,.26,'253,145,147');
      halo(c,0,0,164,99,.56,'255,189,104');
      halo(c,0,0,80,55,.86,'255,238,215');
      halo(c,0,0,560,6,.47,'255,193,100');
      glitter(c,0,0,49);
    }else if(id===2){
      halo(c,0,0,826,380,.066,'41,189,247');
    }else if(id===3){
      satellites(c,t,half/fit);
    }else{
      halo(c,0,0,602,423,.074,'255,179,68');
    }
    c.restore();
  }
  if(from!==to){
    const v=Math.sin(Math.PI*morph);
    c.globalAlpha=v*v;
    const hue=colors[to];
    halo(c,0,524,564,423,.19,hue);
    halo(c,0,524,1021,7,.24,hue);
    for(let j=0;j<254;j++){
      const u=(morph*1.6+j*.6741)%1;
      const d=50+u*u*1180;
      const a=j*2.39;
      c.strokeStyle='rgba('+hue+','+(.6*(1-u))+')';
      c.lineWidth=.8+j%4*.42;
      c.beginPath();
      c.moveTo(d*Math.cos(a),524+d*Math.sin(a));
      c.lineTo(d*(1+.18*v)*Math.cos(a),524+d*(1+.18*v)*Math.sin(a));
      c.stroke();
    }
    c.globalAlpha=1;
  }
  const finale=t-(preview?33:state.finaleAt);
  if(finale>1 && finale<7.4){
    const dx=Math.min(half*.61,537);
    for(const [hit,x,y,col,k] of [[1.8,-1,375,4,1],[2.12,1,306,3,.91],[3,.73,205,2,.78],[3.21,-.56,179,1,.77],[4.1,-1.13,506,3,1.13],[4.14,1.1,501,4,1.14],[4.55,.11,265,0,1.21]]){
      fireworksAt(c,x*dx,y,finale-hit,colors[col],k*Math.min(1,half/660));
    }
  }
  for(const f of fireworks)fireworksAt(c,f.x,f.y,t-f.t,colors[f.hue],1,f.heart);
  drawTrail(c,t,colors[to]);
  c.restore();
}
