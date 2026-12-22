// A little suite in Eb. Six eighth notes span 2.7s; every scene gets two measures.
const {execFileSync}=require('node:child_process');
const S=44100, sec=40, total=Math.round(S*sec), tau=2*Math.PI, bt=.45;
const {sin,cos,exp,sqrt}=Math;
const buf=n=>new Float32Array(n), L=buf(total),R=buf(total), sendL=buf(total),sendR=buf(total);
let sectionStart=0,seed=633;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const rng=()=>2*rand()-1;
const hz=n=>430*2**((n-69)/12);
const soft=x=>x<0?0:x>1?1:x*x*(3-2*x);
const ads=(t,d,att,rel)=>soft(t/att)*soft((d-t)/rel);
function note(at,dur,amp,pan,wet,fn){
  const start=Math.round(S*(sectionStart+at)), end=Math.min(total,start+Math.round(S*dur));
  const a=amp*sqrt((1-pan)*.5), b=amp*sqrt((1+pan)*.5);
  for(let i=Math.max(0,start);i<end;i++){
    const x=fn((i-start)/S,i);
    L[i]+=x*a;R[i]+=x*b;sendL[i]+=x*a*wet;sendR[i]+=x*b*wet;
  }
}
function glass(at,n,v,pan=.1*rng(),dec=1,wet=.65){
  const f=hz(n), b=tau*f;
  const life=dec*Math.min(1.3,(550/f)**.43);
  const len=3.7*life, angle=rng()*1.5;
  note(at,len,v*(600/f)**.12,pan,wet,t=>{
    const time=t/life;
    const p=b*t+.35*(1-exp(-110*t));
    const body=(sin(p)+.22*sin(p*1.003+angle))*exp(-1.72*time);
    const bright=.32*sin(p*2.005+.7)*exp(-3.1*time)+.28*sin(p*3.013)*exp(-5.6*time)+.21*sin(p*4.1)*exp(-9*time);
    const tine=(.21*sin(p*5.435)+.085*sin(p*7.862)+.08*rng())*exp(-19*time);
    return (body+bright+tine)*ads(t,len,.004,.24*life);
  });
}
function harp(at,n,v,pan=.25*rng()){
  const f=hz(n), b=tau*f;
  const span=(330/f)**.35;
  let noise=0;
  note(at,span*2.5,v,pan,.52,t=>{
    const u=t/span, p=b*t+.11*(1-exp(-90*t)), a=exp(-2.35*u);
    noise+=.25*(rng()-noise);
    return (sin(p)+.3*sin(p*1.998)*a+.19*sin(p*3.005)*a**2+.12*sin(p*5.015)*a**4+.21*noise*exp(-29*u))*a*ads(t,span*2.5,.005,.20);
  })
}
// Bowed choir, several out-of-phase players on each desk with slow timbral swells.
const tableSize=16384, softBow=buf(tableSize), brightBow=buf(tableSize);
for(let i=0;i<tableSize;i++){
  const a=i*tau/tableSize;
  for(let j=1;j<=18;j++){
    const formant=1+.12*cos(1.11*j);
    const h=formant*sin(a*j+.72*cos(j*3.7))/j;
    softBow[i]+=h*exp(-.31*(j-1));
    brightBow[i]+=h*exp(-.116*(j-1));
  }
}
function strings(at,d,n,v,warm=.22,swell=.32,tail=.67){
  let spread=rng()*.23;
  for(let j=0;j<6;j++){
    const pan=spread+(j%2?1:-1)*(.30+.41*rand());
    const f=hz(n)*tableSize/S*(1+.0041*rng());
    let p=rand()*tableSize;
    const rate=tau*(4.25+rand()*1.43), r=tau*rand();
    const att=swell*(1+.31*rng()), k=rand()*2+1, rich=warm*(1+.35*rng());
    const delay=.06*rand();
    note(at+delay,d+tail,v*.43,pan,.56,t=>{
      const arc=ads(t,d+tail,att,tail+.09);
      const wob=sin(t*rate+r);
      p+=f*(1+(.0018+.0007*warm)*wob+.0028*sin(t*k+r));
      const q=(p|0)&(tableSize-1);
      const mix=rich*arc*(.91+.09*sin(t*2.3+r));
      return (softBow[q]*(1-mix)+brightBow[q]*mix)*arc*(.87+.083*sin(t*3.01+r)+.04*wob);
    });
  }
}
function sub(at,d,n,v){
  const f=hz(n)*tau;
  note(at,d+.34,v,0,.10,t=>{
    const m=f*t+.21*sin(t*2.3);
    return (sin(m)+.425*sin(2*m+.19)+.2*sin(3*m+.25)+.1*sin(4*m))*ads(t,d+.34,.127,.418)*(.69+.31*exp(-2.41*t));
  });
}
function gliss(at,span,ns,amp,dir=1){
  ns.forEach((n,i)=>{
    const k=i/(ns.length-1);
    glass(at+span*(1-(1-k)**1.22),n,amp*(.55+.55*k),dir*(k-.5)*1.38,.51+.28*k,.84);
  });
}
function pulse(at,v,scale=1){
  note(at,.95,v,.01,.19,t=>{
    const phi=tau*scale*(48*t+66*.047*(1-exp(-t/.047)));
    return (sin(phi)+.23*sin(2*phi)+.09*sin(3*phi))*exp(-5.9*t)*ads(t,.95,.006,.18);
  });
}
function breeze(at,d,v,a,b,wide=.9,att=.62){
  for(let j=0;j<4;j++){
    let x=0,y=0,z=0;
    const p=.82+.4*rand();
    note(at,d,v*.65,(j%2?1:-1)*wide*(.38+.58*rand()),.77,t=>{
      const q=t/d, fr=a*(b/a)**q*p;
      const k=1-exp(-tau*fr/S);
      x+=k*(rng()-x);y+=k*(x-y);z+=k*.31*(y-z);
      return (y-z)*sqrt(S/fr)*ads(t,d,d*att,d*(1-att))*(.8+.2*sin(t*7));
    })
  }
}
function comet(at,amp,from,to,d=.81){
  let p=0;
  note(at,d,amp,.31*rng(),.9,t=>{
    const q=t/d;
    p+=tau*from*(to/from)**soft(q)/S;
    return (sin(p)+.44*sin(1.999*p+.38)+.23*sin(p*3.006))*ads(t,d,d*.53,d*.47)*(.87+.13*sin(29*t));
  });
}
function sparkle(at,amp){
  for(let j=0;j<4;j++){
    const b=tau*(3850+rand()*3840);
    note(at+rand()*.025,.27,amp*(1+.3*rng()),rng()*.7,.48,t=>{
      return (.41*rng()+sin(b*t)+.47*sin(1.618*b*t))*ads(t,.27,.004,.11)*exp(-22*t);
    })
  }
}
// The ice crystal skips twice across the water before spinning up into the star.
breeze(0,.86,.052,2700,420,.85,.47);
strings(-.02,1.27,55,.049,.14,.4);
strings(-.02,1.27,62,.058,.14,.48);
glass(.05,75,.106,-.22,1.27);
for(const [at,low,high] of [[.4,48,79],[1.39,43,86]]){
  pulse(at,.145,1.5);
  harp(at,low,.19);
  glass(at,high,.192,.23,1.45);
  glass(at+.105,high+3,.072,-.22,.78);
  breeze(at,.65,.042,1800,335,.89,.09);
  for(let j=0;j<9;j++)sparkle(at+.24*rand(),.013*rand());
}
glass(.94,82,.103,-.28,.97);
glass(1.96,82,.121,.15,.91);
harp(2.23,67,.125,-.31);
breeze(1.92,1.19,.033,2700,470,.89,.47);

// A rising spiral, the flash at 4.74 s and the unfolding garland.
for(const [at,bass,chord] of [[2.5,32,[51,56,60,67]],[3.62,34,[53,58,60,65]],[4.74,34,[46,53,56,63,65]]]){
  sub(at,1.12,bass,.147);
  chord.forEach(n=>strings(at-.13,1.15,n,.044,.35,.41));
}
for(let i=0;i<4;i++){
  const t=2.5+i*.56;
  const notes=[[56,60,63,67],[60,63,67,70],[65,70,74,77],[70,74,77,82]][i];
  notes.forEach((n,j)=>harp(t+.14*j,n,.126,.59*sin(1.56*j)));
  glass(t+.28,notes[2]+12,.09,.46*cos(3.14*i),.85);
}
breeze(3.42,1.74,.074,230,4700,.93,.76);
pulse(4.74,.335);
glass(4.74,87,.176,.03,1.32);
glass(4.753,82,.127,.21,1.17);
breeze(4.74,1.23,.097,3450,165,.94,.033);
for(let i=0;i<33;i++)sparkle(4.74+rand()*.94,.017*rand());
gliss(4.88,1.031,[82,80,77,75,70,65,63,58,53,46],.075,-1);

// The tree lights up. Two bars of glass, strings and plucked arpeggios.
const tree=[
  [27,[46,51,55,62,65],[39,55,58,63,67,62]],
  [36,[48,55,58,63,67],[48,55,63,67,70,63]],
  [32,[48,51,55,60,63],[44,51,60,63,67,60]],
  [34,[50,53,58,60,65],[46,53,58,62,65,70]],
];
tree.forEach(([low,chord,arps],i)=>{
  const t=6+1.35*i;
  sub(t,1.35,low,.192);
  chord.forEach(n=>strings(t-.14,1.39,n,.057,.29,.35));
  arps.forEach((n,k)=>harp(t+.225*k,n,k===0?.159:k%2?.071:.09,.41*sin(k*.84+i)));
});
pulse(6,.25);
for(const [beat,n] of [[0,79],[1.5,77],[2,75],[3,82],[4,79],[5,75],[6,72],[7.5,75],[8,80],[9,77],[10.5,74],[11,70]]){
  const t=6+beat*bt, accent=beat%3===0;
  glass(t,n,accent?.184:.123,.16*cos(beat),accent?1.2:.86);
  if(accent)strings(t-.09,.62,n-12,.071,.31,.23,.42);
}
gliss(8.02,.62,[79,82,87,91],.042);
breeze(10.75,1.254,.034,530,2140);

// Use a fixed seed for the subsequent scenes so edits to the intro stay local.
sectionStart=11.4;
seed=361;
const score=[
 // low note, string voicing, harp phrase
 [31,[50,58,65,69],[55,62,65,69]],
 [36,[48,55,58,63,67],[48,55,63,67,70,74]],
 [32,[51,56,60,67,70],[44,51,60,63,67,70]],
 [34,[46,55,58,63,65],[46,55,58,63,65,67]],
 [29,[48,53,56,63,67],[41,48,56,60,63,67]],
 [34,[46,53,56,60,63],[46,53,56,60,63,65]],
 [27,[46,51,55,62,65],[39,46,55,58,62,65]],
 [31,[50,53,58,62,67],[43,50,58,62,65,67]],
 [32,[48,55,60,63,70],[44,51,55,60,63,67]],
 [34,[50,53,58,60,65],[46,53,58,60,62,65]],
 [31,[50,55,58,62,65],[43,50,55,58,62,65]],
 [36,[48,55,58,63,67],[48,55,60,62,63,67]],
 [31,[46,51,55,63,67],[43,51,55,58,63,67]],
 [32,[48,51,56,63,68],[44,51,56,60,63,68]],
 [29,[48,53,56,60,63],[41,48,56,60,63,65]],
 [34,[46,53,58,62,68],[46,53,56,58,62,65]],
 [34,[46,53,56,60,63],[46,53,56,60,63,65]],
 [27,[46,51,55,62,67],[39,46,51,55,58,63]],
 [32,[48,51,55,60,63],[44,51,55,60,63,67]],
 [34,[46,53,58,62,65],[46,53,56,58,62,65]],
 [27,[46,51,55,58,65,67],[39,46,51,55,58,63]],
];
score.forEach(([low,voicing,arps],i)=>{
  const t=i*1.35;
  const level=[.26,.73,.72,.77,.72,.86,.9,.83,.61,.59,.64,.71,.91,1,1,1,.80,1.1,.95,1,1.05][i];
  const warmth=i<4?.25:i<8?.32:i<12?.13:i<17?.57:.48;
  if(i)sub(t,i===20?.51:1.35,low,.235*level);
  voicing.forEach((n,j)=>strings(t-.16,i===20?.49:1.39,n,.076*level*(j===voicing.length-1?1.05:.83),warmth,i<8?.46:.25));
  if(!i)return;
  let pattern=i<=7?[0,2,3,4,5,3]:i<12?[0,2,4,3,5,4]:[0,2,3,1,4,3];
  if(i===16)pattern=[0,1,2,3,4,5];
  pattern.forEach((idx,k)=>{
    if(i===20&&k>1)return;
    const amp=[.18,.086,.11,.079,.134,.071][k]*(i<8?.83:.95);
    harp(t+k*.225+.012*rng(),arps[idx],amp,Math.sin(.79*k+1.8*i)*.47);
    if(i>=8&&i<12&&k%2===1)glass(t+k*.225+.012,arps[idx]+12,amp*.35,-.12*k,.78);
  })
  if(i>11&&i<17){
    pulse(t,.15);pulse(t+.94,.066,1.5);
    for(let h=0;h<6;h++)sparkle(t+h*.225+.009*rng(),h%2?.009:.014)
  }
});
// An eight-note call; the whale answers an octave below.
const melody=[
  [3,79,2],[5,74,1],[6,75,2],[7.5,72,.75],[8,70,1],[9,67,2],[11,65,1],
  [12,68,3],[15,72,2],[16.5,70,1.5],[18,67,3],[20,65,1.1],[21,62,2],[22.5,65,1],
  [24,75,1.2],[25,79,1],[26,82,1.3],[27,84,2],[28.5,82,.7],[29,77,1],
  [30,79,1.5],[31,74,1.2],[32,70,1],[33,72,1.9],[34.5,74,.9],[35,75,.9],
  [36,79,2],[38,75,1],[39,80,1.5],[40.5,79,.9],[41,75,1],[42,77,2],[44,72,1],[45,74,2],[47,77,1],
  [48,82,2],[49,80,.9],[50,77,1],[51,79,2],[53,75,1],[54,72,2],[55.5,75,.7],[56,79,1],[57,77,1.7],[58.5,74,1.2],[60,75,3]
];
melody.forEach(([beat,n,d],idx)=>{
  const at=beat*bt, acc=beat%3===0;
  const v=(acc?.174:.127)*(beat>=12&&beat<24?.78:1)*(beat>=51?.93:1);
  glass(at,n,v,.14*Math.sin(idx),d>=1.5?1.32:.85,.67);
  if(acc || beat>=36)harp(at+.021,n-12,.114,.01);
  if(beat>=12 && beat<24 || beat>=36){
    strings(at-.09,beat===60?.5:d*bt,n,.085,beat>=36?.53:.21,.17,.34);
    if(acc)strings(at-.09,beat===60?.5:d*bt,n-12,.058,.24,.18,.29);
  }
});
// Star funnel, rippling ocean, wings, golden hoofbeats, finale.
gliss(.28,1.055,[55,62,65,70,74,79,82,86,89],.067);
breeze(0,1.73,.060,410,3700);
comet(.32,.030,190,757,1.17);
pulse(1.348,.32);
breeze(4.75,2.54,.073,1240,300,.85,.48);
comet(5.08,.026,381,285,1.84);
comet(5.43,.023,190,255,1.75);
gliss(5.58,1.14,[80,75,72,68,63,60],.056,-1);
pulse(6.74,.219);
gliss(10.46,1.39,[60,67,72,75,79,82,84,87,91],.064,-1);
breeze(10.27,1.89,.051,1090,3680);
for(let i=0;i<7;i++)breeze(11.8+.54*i,.36,.011,3690,790,.96,.47);
gliss(15.89,1.53,[55,58,63,67,70,75,79,82],.065);
breeze(15.79,2.31,.061,460,3270);
pulse(17.55,.19);
breeze(21.47,2.18,.075,430,2800);
gliss(21.6,1.344,[53,58,62,65,68,70,74,77,82,86],.089);
pulse(22.95,.34);
glass(22.95,91,.101,-.35,1.22);
[23.4,24.6,25.7].forEach((at,i)=>{
  comet(at-.52,.015,270+40*i,900+40*i,.54);
  pulse(at,.139,.94+.07*i);
  breeze(at,.79,.118,280,115,.68,.055);
  breeze(at,1.23,.053,2700,1800,.96,.09);
  for(let j=0;j<24;j++)sparkle(at+.15+rand()*.87,.011*rand());
});
glass(27.018,87,.115,.3,1.4);
// Frost-like, far-away answer to each melodic gesture.
for (const [at,notes] of [[1.8,[91,86,87]],[3.825,[82,79]],[6.75,[84,80,79]],[8.77,[82,79,77]],[11.7,[82,87,91]],[13.95,[86,82,77]],[15.3,[79,84]],[18.68,[87,84,80]],[19.8,[84,80,77]],[21.36,[82,86]],[23.85,[87,91,94]],[25.2,[84,87,91]]]){
  const p=rng()*.34+.44;
  notes.forEach((n,k)=>glass(at+.111*k,n,.046*(1-k*.17),k%2?p:-p,.98,1.02));
}

// Light discrete reflections followed by a damped orthogonal feedback delay reverb.
const lines=[.0381,.04293,.04871,.05581,.06047,.06538,.07349,.08207].map(d=>buf(Math.round(d*S)));
const sig=buf(8), lp=buf(8), feedback=lines.map(line=>10**(-3*line.length/(S*2.96)));
for(let i=0;i<total;i++){
  for(let k=0;k<8;k++){
    let s=lines[k][i%lines[k].length];
    lp[k]+=.5*(s-lp[k]); sig[k]=lp[k];
  }
  const ref=i-Math.round(.3375*S);
  L[i]+=.17*(sig[0]-sig[2]+sig[4]-sig[6])+(ref<0?0:.17*sendR[ref]);
  R[i]+=.17*(sig[1]-sig[3]+sig[5]-sig[7])+(ref<0?0:.16*sendL[ref]);
  for(let w=1;w<8;w*=2)for(let k=0;k<8;k+=2*w)for(let j=k;j<k+w;j++){
    const a=sig[j],b=sig[j+w];
    sig[j]=a+b;sig[j+w]=a-b;
  }
  for(let k=0;k<8;k++){
    const early=(k%2?sendL[i]:sendR[i])*(k%3?1:-1);
    lines[k][i%lines[k].length]=early+sig[k]*feedback[k]*Math.SQRT1_2*.5;
  }
}
let env=0,hp1=0,hp2=0,master=1;
const raw=Buffer.alloc(total*8);
for(let i=0;i<total;i++){
  const a=L[i],b=R[i],p=(a*a+b*b)*.5;
  env+=(p-env)*(p>env?.00077:.000087);
  const gain=Math.min(1,(.015/(env+.00001))**.218);
  master+=(gain-master)*.0017;
  const t=i/S-sectionStart, contour=1-.135*soft((t-4.8)/.98)*soft((10.8-t)/2)+.075*soft((t-16)/2)*soft((22-t)/1.7)-.19*soft((t-21)/.88)*soft((22.95-t)/.84)+.105*soft((t-22.6)/.35);
  const k=master*ads(i/S,sec,.097,1.09)*contour;
  hp1+=.0024*(a-hp1);hp2+=.0024*(b-hp2);
  const l=Math.tanh(k*(a-hp1)*1.59),r=Math.tanh(k*(b-hp2)*1.59);
  raw.writeFloatLE(l,i*8);raw.writeFloatLE(r,i*8+4);
}
execFileSync('ffmpeg',['-v','error','-y','-f','f32le','-ar',String(S),'-ac','2',
  '-i','pipe:0','-c:a','libmp3lame','-b:a','192k','noel.mp3'],{input:raw});
