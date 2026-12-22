// k identifies the bone chain and the point's distance along it.
const stagMotion = `
  vec2 stagBend(vec2 p,vec2 pivot,float a){
    float s=sin(a),c=cos(a);
    return pivot+mat2(c,s,-s,c)*(p-pivot);
  }
  vec3 runStag(vec3 p,float k,float t){
    float stepT=t*4.45;
    if(k<3.){
      p.xy=stagBend(p.xy,vec2(243.,-158.),(-.125+.06*sin(stepT+.33))*smoothstep(1.,2.,k));
    }else if(k<5.){
      p.xy=stagBend(p.xy,vec2(-201.,50.),.21*sin(stepT+.8)*(k-3.));
    }else{
      bool fore=k>=15.;
      bool back=mod(k,10.)<5.;
      float u=mod(k,5.);
      float a=stepT+(back?(fore?1.1:-.72):0.);
      float drive=.5-.5*cos(a);
      float bend=.5-.5*cos(a-.78);
      vec2 root,joint,ankle,hoof;
      if(fore){
        root=vec2(135.,-7.);
        joint=back?vec2(99.,67.):vec2(126.,57.);
        ankle=back?vec2(211.,119.):vec2(247.,53.);
        hoof=back?vec2(246.,229.):vec2(371.,75.);
      }else{
        root=vec2(-161.,62.);
        joint=back?vec2(-226.,137.):vec2(-154.,148.);
        ankle=back?vec2(-338.,158.):vec2(-257.,208.);
        hoof=back?vec2(-453.,217.):vec2(-347.,303.);
      }
      float hip=fore?(back?.29:.56)*drive:-(back?1.14:.85)*drive;
      float knee=fore?(back?.25:.39)*drive:.53*bend;
      float hock=fore?(back?.72*bend-.44:1.11*bend):-.78*bend;
      p.xy=stagBend(p.xy,hoof,.43*sin(a-.2)*smoothstep(2.78,3.28,u));
      p.xy=stagBend(p.xy,ankle,hock*smoothstep(1.68,2.29,u));
      p.xy=stagBend(p.xy,joint,knee*smoothstep(.62,1.37,u));
      p.xy=stagBend(p.xy,root,hip*smoothstep(.03,.92,u));
    }
    return p;
  }
`;

function makeStag(random){
  const parts=[];
  let total=0;
  function part(weight,draw){
    total+=weight;
    parts.push([total,draw]);
  }
  const jitter=()=>random()+random()+random()-1.5;
  const cat=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-a-3*c+d)));
  // Each loft station gives the centre, radii in profile and depth, then skin weight.
  function loft(weight,stations,glow=1,axis=false,face=false){
    part(weight,()=>{
      const u=random()*(stations.length-1),i=Math.floor(u),f=u-i;
      const a=stations[Math.max(0,i-1)],b=stations[i],c=stations[i+1],d=stations[Math.min(i+2,stations.length-1)];
      const at=j=>cat(a[j],b[j],c[j],d[j],f);
      const dx=axis?1:cat(a[0],b[0],c[0],d[0],f+.01)-at(0);
      const dy=axis?0:cat(a[1],b[1],c[1],d[1],f+.01)-at(1);
      const ang=random()*6.2831853;
      const filigree=random()<.13;
      const theta=filigree?Math.round(ang*3.5)/3.5+.085*u:ang;
      const side=Math.sin(theta), rim=side**8;
      const fog=random()<.11;
      const grain=fog?19:filigree?.62:2.1;
      const off=side*at(3)/Math.hypot(dx,dy);
      const x=at(0)-dy*off+jitter()*grain,y=at(1)+dx*off+jitter()*grain;
      const z=at(2)+Math.cos(theta)*at(4)+jitter()*grain;
      if(face){
        if(((x-292)/11)**2+((y+175+.23*(x-292))/6.6)**2<1) return null;
        if(((x-375)/7)**2+((y+173)/4.8)**2<1) return null;
        if(x>340 && y>-151 && Math.abs(y+146+.26*(x-369))<2.2) return null;
      }
      const layer=b[5]+f*(c[5]-b[5]);
      let seam=1;
      if(layer>=5) seam=Math.min(1,.42+.25*u);
      if(layer===0){
        seam=Math.min(1.2,.42+.52*u,.08+.68*(stations.length-1-u));
        if(x>76 && y<32)seam*=Math.max(.2,1-(x-76)/102);
      }else if(layer<2){
        seam=Math.min(1,.12+.49*u,.08+.62*(stations.length-1-u));
      }else if(face)seam=Math.min(1,.18+.4*u,.22+.44*(stations.length-1-u));
      const strength=Math.min(1,(.18+random()**2*.6)*(1+.49*rim+(filigree?.28:0))*glow*seam);
      const hot=.16+.33*rim+random()**5*.58;
      return [x,y,z,strength,(.5+.46*hot)*strength,(.125+.67*hot)*strength,1.49+random()**2*1.87,layer];
    });
  }
  function trace(count,k,points,gain=1){
    part(count,()=>{
      const u=random()*(points.length-1),i=Math.floor(u),f=u-i;
      const pick=j=>cat(points[Math.max(0,i-1)][j],points[i][j],points[i+1][j],points[Math.min(i+2,points.length-1)][j],f);
      const width=random()<.1?9:1.2;
      const light=Math.min(1,(.17+random()*.74)*gain);
      return [pick(0)+jitter()*width,pick(1)+jitter()*width,pick(2)+jitter()*width,light,light*.83,light*.46,1.25+random()**3*1.8,k];
    });
  }

  loft(34000,[
    [-230,57,0,4,7,0],[-211,62,0,52,42,0],[-165,63,0,79,69,0],
    [-106,55,0,75,68,0],[-67,55,0,72,65,0],[4,43,0,82,74,0],
    [71,20,0,89,79,0],[124,4,0,87,66,0],[163,-5,0,63,48,0],[184,-9,0,6,7,0]
  ],.87,true);
  loft(14700,[
    [110,15,0,62,58,1],[141,-23,0,66,60,1.04],[175,-67,0,54,52,1.38],
    [199,-110,0,44,43,1.67],[229,-150,0,39,37,1.95],[261,-162,0,29,32,2]
  ],.94);
  loft(10700,[
    [216,-147,0,4,6,2],[231,-158,0,36,32,2],[253,-159,0,47,36,2],
    [282,-157,0,49,38,2],[313,-160,0,33,27,2],[342,-157,0,26,24,2],
    [375,-160,0,23,20,2],[389,-164,0,12,11,2],[390,-165,0,3,3,2]
  ],.91,true,true);
  for(const s of [-1,1]){
    const d=s>0?0:-28;
    loft(1570,[[246,-160,s*21,6,4,2],[214,-166+d*.5,s*42,15,8,2],
      [182,-176+d,s*65,13,7,2],[151,-197+d,s*84,.6,.6,2]],s>0?1:.56);
    trace(310,2,[[239,-166,s*28],[215,-157+d*.5,s*49],[175,-181+d,s*79]]);
    trace(440,0,[[-215,30,s*29],[-177,5,s*44],[-134,19,s*63],[-86,26,s*62],[-13,5,s*65],[46,-28,s*64]]);
    trace(445,0,[[41,-19,s*64],[81,-43,s*63],[132,-25,s*65],[142,11,s*63],[111,51,s*53]]);
    trace(532,0,[[72,28,s*80],[60,56,s*71],[23,93,s*53],[-23,110,s*41],[-96,102,s*48]]);
  }
  trace(370,2,[[273,-178,37],[290,-185,38],[304,-180,32],[317,-173,27]]);
  trace(220,2,[[281,-172,39],[292,-168,39],[302,-176,34]]);
  trace(40,2,[[294,-177,41],[296,-177,41]],1.5);
  trace(240,2,[[268,-120,28],[277,-134,37],[305,-151,30],[322,-154,28]],.67);
  trace(400,1.48,[[143,31,48],[183,-28,46],[196,-72,48],[216,-120,33]],.9);
  trace(601,0,[[-194,117,33],[-161,74,69],[-117,54,68],[-57,52,62],[7,36,70],[51,-6,72]],.75);
  trace(506,0,[[-175,54,65],[-115,41,68],[-57,45,62],[7,36,70],[53,7,72]],.7);
  trace(402,0,[[-177,28,62],[-142,32,61],[-74,67,62],[-35,78,63],[23,72,69]],.63);
  loft(3400,[[-196,51,0,12,14,3],[-232,49,4,22,18,3.25],[-265,31,9,23,17,3.59],
    [-294,5,14,11,8,3.84],[-308,-21,15,.25,.25,4]],1.13);

  // Long beams sweep behind the ears, with separate brow, bez and crown tines.
  function tine(points,gain=1){
    let length=0;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      length+=Math.hypot(a[0]-b[0],a[1]-b[1]);
    }
    loft(length*10.5,points.map(([x,y,z,r])=>[x,y,z,r,r*.82,2]),gain);
    trace(length*1.8,2,points.map(([x,y,z])=>[x,y,z]),gain*.6);
  }
  tine([[248,-196,23,12],[229,-227,42,10],[188,-246,59,9],[121,-247,79,8],[48,-254,91,7],[-6,-280,112,6],[-48,-324,128,4],[-62,-365,132,.3]]);
  tine([[228,-225,40,7],[226,-260,33,5],[246,-300,28,3],[251,-335,32,.25]]);
  tine([[191,-246,60,8],[160,-280,76,6],[165,-318,86,4],[196,-363,99,.4]]);
  tine([[163,-303,79,4],[144,-330,80,3],[149,-357,79,.3]]);
  tine([[119,-246,79,6],[82,-285,100,5],[79,-319,114,3],[96,-364,124,.3]]);
  tine([[82,-286,98,4],[52,-308,109,3],[39,-343,118,.25]]);
  tine([[50,-255,90,6],[13,-252,112,5],[-38,-256,130,4],[-95,-277,158,2],[-126,-305,163,.3]]);
  tine([[-19,-291,119,4],[-14,-325,119,3],[2,-354,130,.3]]);
  tine([[-35,-312,126,4],[-91,-333,137,2],[-108,-356,158,.25]]);
  tine([[268,-195,-24,10],[265,-233,-53,9],[292,-274,-72,8],[317,-320,-86,5],[315,-375,-104,.3]],.84);
  tine([[267,-231,-51,7],[292,-248,-63,5],[344,-247,-84,3],[371,-275,-101,.2]],.85);
  tine([[294,-279,-71,6],[331,-291,-97,4],[370,-321,-119,3],[385,-352,-130,.25]],.83);
  tine([[302,-295,-77,5],[285,-337,-88,3],[293,-372,-103,.2]],.85);
  tine([[267,-232,-50,6],[248,-276,-73,5],[214,-309,-82,3],[211,-354,-98,.4]],.72);

  // Radius profile around each animated joint; the last few points define the hoof.
  function limb(base,z,points,weight){
    loft(weight,points.map(([x,y,r,u])=>[x,y,z,r,r*.79,base+u]),z>0?.94:.57);
  }
  limb(5,47,[[-178,26,21,0],[-174,67,54,.05],[-161,112,43,.57],[-154,148,31,1],
    [-198,173,23,1.39],[-232,195,12,1.75],[-257,208,14,2],[-279,231,8,2.24],
    [-326,282,7,2.77],[-347,303,10,3],[-359,311,7,3.3],[-370,321,12,3.58],[-389,336,5,3.95]],12900);
  limb(10,-45,[[-152,14,20,0],[-172,61,52,.06],[-190,113,43,.55],[-226,137,31,1],
    [-272,148,22,1.45],[-310,156,11,1.77],[-338,158,13,2],[-358,173,8,2.22],[-426,204,7,2.75],
    [-453,217,10,3],[-463,221,6,3.28],[-477,224,11,3.52],[-499,228,5,3.98]],11700);
  limb(15,46,[[108,-42,27,0],[135,-7,41,.07],[129,30,33,.55],[126,57,25,1],
    [179,54,18,1.44],[218,54,9,1.76],[247,53,13,2],[273,59,8,2.23],[335,69,7,2.73],
    [371,75,10,3],[383,83,7,3.25],[396,92,12,3.54],[419,112,5,3.98]],10900);
  limb(20,-43,[[119,-37,20,0],[135,-7,43,.07],[115,35,32,.58],[99,67,24,1],
    [150,92,17,1.45],[191,113,10,1.79],[211,119,13,2],[221,140,8,2.22],[239,200,7,2.74],
    [246,229,10,3],[244,241,6,3.29],[239,250,11,3.5],[227,275,5,3.96]],10300);

  return ()=>{
    let p;
    do {
      const target=random()*total;
      let i=0,j=parts.length-1;
      while(i<j){
        const m=(i+j)>>1;
        if(target<parts[m][0])j=m;else i=m+1;
      }
      p=parts[i][1]();
    } while(!p);
    return p;
  };
}
