// The spine runs from the left tip of the rostrum into the root of the flukes.
// Each station gives x, dorsal and ventral heights, then the half-width.
function makeWhale(random) {
  const sections=[
    [-630,-203,-203,0],[-620,-234,-176,41],[-593,-250,-130,74],
    [-548,-252,-76,98],[-480,-241,-8,119],[-365,-215,65,146],
    [-227,-184,119,156],[-93,-141,156,145],[47,-77,171,120],
    [166,-16,168,91],[276,30,155,65],[368,53,123,41],
    [430,54,99,27],[468,43,84,22]
  ];
  const {sin,cos,sqrt,PI,pow}=Math;
  const mix=(a,b,t)=>a+(b-a)*t;
  const noise=()=>random()+random()+random()-1.5;
  const surface=[];
  for(let j=0;j<sections.length-1;j++){
    const a=sections[j],b=sections[j+1],l=sections[j-1]||a,r=sections[j+2]||b;
    for(let x=a[0];x<b[0];x++){
      const dx=b[0]-a[0],u=(x-a[0])/dx;
      const at=i=>mix(a[i],b[i],u*u*(3-2*u))+u*(1-u)*dx*
        ((1-u)*(b[i]-l[i])/(b[0]-l[0])-u*(r[i]-a[i])/(r[0]-a[0]));
      const top=at(1),bottom=at(2);
      surface.push([(top+bottom)/2,(bottom-top)/2,at(3)]);
    }
  }
  // Brightness is linear in the additive shader. Preserve the dark blue shadows.
  const frost=[.8,.96,1], lagoon=[.18,.93,.84], ocean=[.19,.62,1], cobalt=[.3,.37,1];
  const lip=u=>-203+u*(65+78*u)+15*sin(u*PI);
  function point(x,y,z,color,alpha,size,k=0,dust=2){
    let s=1+noise()*.45;
    const gleam=random();
    if(gleam<.022){size*=5;s*=.048;}
    else if(gleam<.038){size*=1.76;s*=1.47;}
    const intensity=Math.min(1,alpha*s);
    return [x+dust*noise(),y+dust*noise(),z+dust*noise(),
      color[0]*intensity,color[1]*intensity,color[2]*intensity,size*1.12,k];
  }
  return function sampleWhale(){
    const n=random(),u=random(),v=random(),side=random()<.5?-1:1;
    const front=side>0?1:.32;
    if(n<.54){
      const x=-629+1096*(u-.062*sin(2*PI*u));
      const [cy,ry,rz]=surface[Math.floor(x+630)];
      const a=PI*v, y=cy-ry*cos(a), z=side*rz*sin(a);
      const foam=sin(.041*x+6*a+1.1*sin(13*a+x*.03));
      const light=.58+.3*foam+.6*random();
      let albedo=v<.34?ocean:v<.6?cobalt:lagoon;
      if(foam>.76 && v<.58)albedo=lagoon;
      if(random()<.16)albedo=frost;
      const eye=Math.hypot(x+276,y+65);
      const mouth=lip((x+630)/335);
      const gap=eye<15 || (x<-295 && Math.abs(y-mouth)<5);
      const edge=1.27-.47*sin(a);
      const taper=Math.min(1,(468-x)/56);
      return point(x,y,z,albedo,front*edge*light*taper*(gap ? .06 : 1),1.63+random()**2*1.86,0,random()<.1?17:2.7);
    }
    if(n<.668){
      // Longitudinal grooves fan out across the throat, tapering past the fins.
      const w=(1+Math.floor(v*14))/15;
      const x=mix(-619+15*w,60+185*w,u);
      const [cy,ry,rz]=surface[Math.floor(x+630)];
      const a=PI-(1.57-.25*u)*w;
      const y=cy-ry*cos(a);
      const shade=1-.73*Math.exp(-((x+250-1.2*(y-30))**2/9900+(y-108)**2/8900));
      return point(x,y,side*rz*sin(a),w<.8?frost:lagoon,
        front*(1.4-1.13*u)*(.42+w)*shade,1.66+1.11*random(),0,1.25);
    }
    if(n<.70){
      const x=-629+334*u,y=lip(u);
      const [cy,ry,rz]=surface[Math.floor(x+630)];
      const z=side*rz*sqrt(Math.max(0,1-((y-cy)/ry)**2));
      const rim=v<.76?6:-5;
      return point(x,y+rim,z,rim>0?frost:ocean,(side>0 ? .76 : .08)*(.97-.74*u),1.72+random(),0,1.8);
    }
    if(n<.705){
      const a=2*PI*u,d=v<.8?8.2:1.8;
      return point(-276+d*cos(a),-65+d*.62*sin(a),153,v<.8?ocean:frost,
        v<.8 ? .14-.09*sin(a) : .9,1.7,0,1.7);
    }
    if(n<.744){
      // Broken lines of icy speckles follow the curvature of the flank.
      const x=-596+1020*u;
      const [cy,ry,rz]=surface[Math.floor(x+630)];
      const a=.36+Math.floor(v*5)*.22+.13*sin(x*.013+Math.floor(v*5)*2)+.036*noise();
      return point(x,cy-ry*cos(a),side*rz*sin(a),v<.45?lagoon:frost,front*1.14,2+2.24*random()**3,0,3);
    }
    if(n<.762){
      const x=-628+1052*u;
      const [cy,ry]=surface[Math.floor(x+630)];
      const shade=side>0?1-.74*Math.exp(-((x+109)**2/6900)):1;
      return point(x,cy+side*ry,0,frost,.76*shade,1.65+1.22*random(),0,1.8);
    }
    if(n<.776){
      const x=138+129*u;
      const [cy,ry]=surface[Math.floor(x+630)];
      const tip=pow(u,2.4)*pow(1-u,.71)*336;
      return point(x+tip*v*.68,cy-ry-tip*v,noise()*12,v>.86?frost:ocean,.75,2.3,0,2);
    }
    if(n<.889){
      // Asymmetrical, gently scalloped pectoral fins. Signed span drives the stroke.
      const t=1-(1-u)**.88, rim=v<.16;
      const f=rim?(random()<.5?0:1):random();
      const chord=sin(PI*(.12+.88*t))**.7;
      const swing=side>0?242*t+27*sin(PI*t):-89*t-60*sin(PI*t);
      const x=-246+swing+(f-.52)*119*chord+6*sin(55*t)*(1-f)*chord;
      const y=35+(side>0?264:228)*t-28*sin(PI*t)+(side>0?-35:9)*chord*(f-.5);
      const z=side*(123+205*t+24*sin(f*PI)*chord);
      const color=f<.16||rim?frost:(f+.11*noise()<.56?lagoon:ocean);
      const glint=.83+.34*cos(34*f+3*t);
      return point(x,y,z,color,front*(rim ? .89 : .82*glint),1.8+1.59*random(),side*t,rim?1.5:3);
    }
    // Wide, twisted flukes. The inner edges meet in a deep V.
    const rim=v<.17, f=rim?(random()<.5?0:1):random();
    const x=mix(420+198*u**1.8,527+91*sqrt(u)-12*sin(PI*u)+3*sin(49*u),f);
    const y=69+side*171*u-(x-436)*.29+side*16*sin(PI*u)-14*sin(PI*u)*sin(f*PI);
    const z=side*(194*u+28*sin(PI*u));
    const wash=f+.12*noise()+.1*sin(16*u);
    const color=rim?frost:(wash<.32?ocean:wash>.63?lagoon:cobalt);
    const edge=Math.min(1,u*6+f*1.5);
    return point(x,y,z,color,edge*(rim ? .74 : .76+.34*cos(29*f+u*6)),1.79+1.5*random(),0,rim?1.6:4.4);
  };
}

const whaleMotion = `
vec3 swimWhale(vec3 p,float k,float t){
  float beat=t*1.85;
  float tail=smoothstep(20.,700.,p.x);
  float phi=beat-p.x*.0041;
  p.y+=tail*82.*sin(phi);
  p.z+=tail*43.*cos(phi*.86);
  p.y+=k*(43.*cos(beat*.64-abs(k)*.8)-9.);
  p.z+=k*26.*sin(beat*.64-abs(k)*.8);
  return p;
}
`;
