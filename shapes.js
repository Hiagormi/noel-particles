// One point per crystal, with a fourth coordinate for the local animation.
function makeGalaxy(rand){
  const normal=()=>rand()+rand()+rand()-1.5;
  return ()=>{
    const ring=rand(), arm=Math.floor(rand()*3);
    const u=rand();
    if(ring<.1){
      return [normal()*120,normal()*65,normal()*118,.78,.54,.38,1.32+rand()*1.3,0];
    }
    const radius=44+706*u**1.1;
    const band=ring<.27?1.4:.11+.23*u;
    const a=arm*2.0944+2.5*Math.log(1+radius/90)+band*normal()+.064*Math.sin(39*u);
    const d=radius+normal()*(7+radius*.12);
    const strength=.44+.95*rand()**3;
    const w=rand();
    const color=radius<115?[1,.69,.4]:w<.32?[.88,.91,1]:w<.48?[1,.32,.46]:arm===2?[.62,.34,1]:[.23,.64,1];
    return [Math.cos(a)*d,normal()*(13+u*52),Math.sin(a)*d,
      ...color.map(v=>v*strength),1.88+rand()**4*3.36,radius/776];
  };
}

function makeButterfly(rand){
  const jitter=()=>rand()+rand()+rand()-1.5;
  const bead=(x,y,z,color,size,k)=>{
    const side=rand()<.5?-1:1;
    return [x*side,y,z,...color,size,k];
  };
  return ()=>{
    const part=rand(),u=rand(),v=rand();
    if(part<.035){
      if(part<.005){
        const x=9+13*u+76*u*u;
        return bead(x+jitter()*1.7,-107-132*u+42*u**7+jitter()*2,10,[1,.65,.85],1.2+1.8*u**12,0);
      }
      const w=5+10*Math.sin(u*3.14)**2+7*Math.exp(-((u-.09)**2)*500);
      const a=v*Math.PI*2;
      return bead(w*Math.sin(a),-124+302*u,w*Math.cos(a),[.47,.28,.68],1.1+rand(),0);
    }
    const fore=part<.63;
    const edge=rand()<.076, vein=rand()<.18;
    let f=edge?1+jitter()*.012:Math.sqrt(v);
    const n=fore?11:9;
    const s=vein?(Math.floor(u*n)+jitter()*.046)/n:u;
    const curl=Math.sin(s*n*Math.PI)**2;
    const tail=fore?0:158*Math.exp(-((s-.39)**2)*710);
    let x,y;
    if(fore){
      x=558-191*s**.62-117*s**7;
      y=-332+334*s**.83+33*s**5;
      x-=curl*11;
      x+=Math.sin(3.14*f)*(-21+75*s);
      y+=Math.sin(3.14*f)*(-140+100*s);
    }else{
      x=345*Math.cos(s*1.38)+tail*.09;
      y=18+204*Math.sin(Math.PI*s*.83)+tail;
      x+=14*curl-32*s**6;
      y+=26*curl;
    }
    const dust=rand()<.09?28:4;
    x=x*f+11+jitter()*dust;
    y=y*f-37*(1-f)+jitter()*dust;
    const z=Math.sin(f*3.14)*37+jitter()*(dust+7);
    const wave=f+.042*Math.sin(31*s)+.016*Math.sin(74*s);
    const band=Math.abs(wave-.8);
    const ray=Math.sin(s*n*Math.PI)**2;
    const eye=Math.hypot((f-.696)*6,(s-(fore?.205:.42))*9);
    let color=fore?[.32,.24,1]:[.75,.15,.92];
    if(ray<.37)color=[.76,.23,.92];
    if(band<.083 || f<.34)color=fore?[.27,.8,1]:[1,.38,.65];
    let a=(.41+.63*rand())*(.49+.54*ray)*(.92+.24*Math.cos(f*54+6*s));
    if(f>.87)a*=.46;
    if(eye<.48)a*=.07;
    if(edge || vein || Math.abs(eye-.52)<.042 || Math.abs(wave-.87)<.009){
      color=edge || eye<.62?[1,.57,.74]:[.51,.87,1];
      a=.50+.49*rand();
    }
    if(Math.abs(f-.94)<.022 && ray>.54){color=[1,.94,.86];a=1.46;}
    if(tail>32 && f>.6){color=[1,.44,.74];a=.89;}
    return bead(x,y,z,color.map(val=>val*a),1.56+1.87*rand()**2,fore?1:-1);
  };
}

// The camera faces -Z. Models are posed locally before traveling between scenes.
const showGLSL = `
  attribute vec4 sourcePoint,sourceInk,destPoint,destInk;
  uniform vec4 scene;
  uniform vec2 follow;
  ${whaleMotion}
  ${stagMotion}
  mat2 turn(float a) {
    float c=cos(a), s=sin(a);
    return mat2(c,s,-s,c);
  }
  vec3 figure(float id,vec4 pt,vec4 ink,vec3 tree,inout vec4 color) {
    if(id<.5)return tree;
    float t=clock;
    float k=pt.w;
    vec3 p=pt.xyz;
    float width=0.;
    float yaw=scene.w;
    color=ink;
    if(id<1.5){
      width=1680.;
      p.xz=turn(-.23*t-.63*sin(.8*t)*(1.-k)-yaw)*p.xz;
      p.yz=turn(-.48-.16*sin(.53*t)-lean)*p.yz;
      p.xy=turn(-.26+.08*cos(.44*t))*p.xy;
      color.rgb*=.87+.22*sin(seed.x+t*1.5);
      p.y-=.129*p.z;
    }else if(id<2.5){
      width=1490.;
      p=swimWhale(p,k,t);
      p.xz=turn(yaw+.16*sin(t*.74))*p.xz;
      p.xy=turn(.09*sin(t*1.16))*p.xy;
      p.y+=40.*sin(t*1.16-.8);
      p.x+=90.*cos(t*.76);
    }else if(id<3.5){
      width=1290.;
      float beat=sin(t*4.1+.54*sin(t*1.7)+.0008*p.y);
      float a=sign(p.x)*(.33+.55*beat+.08*sin(p.y*.009+t*3.))*abs(k);
      p.xz=turn(a)*p.xz;
      p.xz=turn(yaw+.15*sin(t*1.21))*p.xz;
      p.xy=turn(.072*sin(t*1.72))*p.xy;
      p.y+=15.*cos(t*4.1)+18.*sin(t*1.4)+24.-.19*p.z;
      color.rgb+=vec3(.1,.4,.55)*pow(max(0.,cos(t*3.-abs(pt.x)*.016)),12.)*ink.r;
    }else{
      width=1140.;
      p=runStag(p,k,t);
      p.xz=turn(yaw+.16*sin(t*.82))*p.xz;
      p.y+=27.*sin(t*4.4)+14.;
      p.x+=47.*sin(t*1.34);
    }
    float fit=min(1.,view.x/(width*unit));
    p*=fit;
    color.w*=sqrt(fit);
    if(tint.a==4.){color.rgb*=.064; color.w=point.w;}
    if(tint.a==5.){color.rgb*=1.9; color.w=point.w;}
    p.xy+=vec2(follow.x,524.+follow.y);
    return p;
  }
  vec3 travel(vec3 tree,inout vec4 color){
    vec4 nextInk=color;
    vec3 start=figure(scene.x,sourcePoint,sourceInk,tree,color);
    if(scene.x==scene.y)return start;
    vec3 finish=figure(scene.y,destPoint,destInk,tree,nextInk);
    float t=smoothstep(0.,.72,scene.z-.28*seed.y);
    float pulse=sin(3.14159*t);
    float a=seed.x;
    vec3 p=mix(start,finish,t);
    color=mix(color,nextInk,t);
    float f=scene.z;
    float h=seed.z;
    float spread=h*h;
    float sweep=smoothstep(0.,.4,f)*(1.-smoothstep(.6,1.,f));
    float fly=sin(3.14159*f);
    float fit=min(1.,view.x/(1450.*unit));
    vec3 path;
    if(scene.y==1.){
      float th=a+f*3.;
      float d=320.+85.*sin(3.*a+6.*f)+spread*152.;
      path=vec3(d*cos(th),d*sin(th)*.74,125.*cos(3.*a)+360.*(f-.5));
      path.xy=turn(-.34)*path.xy;
    }else if(scene.y==2. || scene.y==4.){
      float x=2.*h-1.;
      float lane=floor(a*1.433);
      float phi=lane*.69813;
      float dir=scene.y==4.?-1.:1.;
      float y=183.*sin(4.2*x+f*6.*dir+phi*.42)+130.*sin(phi+2.*x+f);
      path=vec3(892.*x,y+7.*cos(9.*a),180.*cos(phi+x)+30.*sin(9.*a));
      path.xy=turn(-.19*dir)*path.xy;
    }else if(scene.y==3.){
      float th=a+f*1.93+h*.65;
      float d=274.+133.*sin(a*6.+f*4.)+spread*86.;
      path=vec3(d*cos(th),d*sin(th)*.85,168.*cos(a*6.+f*4.));
    }else{
      float arm=floor(6.*h);
      float tip=fract(h*6.);
      float fork=floor(3.*tip);
      float len=fract(tip*3.)*(1.-.19*fork)*128.;
      path=vec3(90.+fork*99.+len*.82,len*sign(a-3.14159),32.*sin(a*2.));
      if(a<1.95)path.xy=vec2(tip*411.,0.);
      else if(a<2.5)path.xy=vec2(90.-45.*tip,77.94*tip);
      color.rgb=mix(color.rgb,vec3(.21,.54,.87)*(tint.a==4.?.022:1.),sweep*.91);
      path.xy=turn(arm*1.0472+f*1.04)*path.xy;
    }
    float dust=seed.y*seed.y;
    path.xy+=vec2(cos(113.*a),sin(671.*a))*(3.+dust*dust*135.);
    path.xy*=fit;
    path.y+=524.;
    p=mix(p,path,sweep);
    p.z+=340.*spread*pulse*(1.-sweep);
    color.rgb*=1.-.23*fly;
    color.w+=pulse*.37;
    return p;
  }
`;
