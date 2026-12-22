// Coordinates are in a 1080-high stage. Positive depth faces the viewer.
function makeParticles(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference:'high-performance' });
  if (!gl) throw new Error('请在 Chrome 或 Edge 中开启硬件加速，重新打开此页。');
  const program = gl.createProgram();
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  compile(gl.VERTEX_SHADER, `
    precision highp float;
    attribute vec4 point;
    attribute vec4 tint;
    attribute vec3 seed;
    uniform vec2 view;
    uniform float unit, zoom, clock, angle, lean, scatter, snow;
    uniform vec3 cursor;
    varying vec3 light;
    varying float shape;
    ${showGLSL}

    void main(){
      float t=clock, phase=seed.x, r=seed.y, h=seed.z;
      float kind=tint.a, size=point.w, a=1.;
      vec3 rgb=tint.rgb;
      vec3 p=point.xyz;
      shape=0.;
      float pulse=sin(t*(1.3+h*2.)+phase);
      float flash=pow(max(0.,sin(phase*13.+t*(1.6+r*2.))),14.);
      float s=unit*zoom;
      vec2 pos;
      if(kind==1.){ // Snow at several focal distances
        float nearZ=p.z;
        vec2 area=view/unit;
        pos.x=(p.x-.5)*area.x*1.12+18.*sin(.52*t+phase)+13.*sin(.19*t+phase*3.)+cursor.x*cursor.z*.025*nearZ;
        pos.y=(fract(p.y+t*(.009+.072*nearZ))*1.12-.06)*area.y;
        pos=unit*pos;
        a=(.93+.22*pulse+.23*flash)*(.27+.73*smoothstep(4.72,6.36,t))*snow;
        a*=mix(scene.x==0.?1.:.53,scene.y==0.?1.:.53,scene.z);
        size*=unit;
        if(nearZ>.94)shape=1.;
        if(h<.022)shape=2.;
      }else if(kind==2.){ // Fragments of the six-pointed crown
        float life=max(0.,t-4.74);
        float speed=1.-exp(-1.87*life);
        float az=phase+.14*life;
        float rad=p.x*speed;
        pos=vec2(cos(az)*rad,114.+p.y*speed+.15*rad*sin(az)+80.*life*life);
        a=smoothstep(0.,.11,life)*(1.-smoothstep(.35+1.2*r,2.5+1.1*h,life))*(.85+flash);
        size*=s;
        if(h<.018)shape=2.;
        pos=pos*s+vec2(0.,view.y*.5-540.*s);
      }else{
        float z=p.z;
        float depth=clamp((p.y-155.)/660.,0.,1.);
        float u=sin(phase*2.+clock*(1.+r));
        float rot=angle+.013*sin(.9*t+depth*7.);
        float build=smoothstep(4.91+.29*depth+.19*r,5.70+.61*depth+.36*h,t);
        if(kind==3.){ // Fine crystals in the pool of light below the tree
          rot=angle*.33+t*.033;
          build=smoothstep(5.06+.33*r,5.89+.38*h,t);
          p.y+=pulse*2.;
          a*=.68*(1.-scatter);
        }else{
          p.y+=1.52*u+1.4*cos(.96*t+phase);
          p.x+=1.26*pulse;
          p.z+=1.64*sin(phase*4.+t);
        }
        if(build<1.){
          float v=max(0.,t-4.78);
          float edge=smoothstep(.64,.93,h);
          float y=115.+min(770.,v*1170.)*mix(r,1.,edge)+sin(phase*21.+r*6.)*19.;
          float radius=(y-96.)*(.10+.34*h+.065*sin(phase*13.+r*33.));
          p=mix(vec3(radius*cos(phase+v*4.),y,radius*sin(phase+v*4.)),p,build);
          a*=smoothstep(4.91,5.33,t)*mix(.31+.93*edge,1.,build);
          size+=.81*(1.-build);
        }
        vec4 style=vec4(rgb,size);
        vec3 tree=vec3(p.x*cos(rot)-p.z*sin(rot),p.y,p.x*sin(rot)+p.z*cos(rot));
        p=travel(tree,style);
        size=style.w;
        rgb=style.rgb;
        if(scatter>0.){
          float k=smoothstep(.0,.96,scatter*(.95+.5*r));
          float orbit=phase+t*(.058+h*.088)+1.12*scatter+angle;
          float radial=108.+655.*sqrt(h);
          float height=507.+(r-.5)*(110.+560.*h)+130.*sin(orbit+.8)+80.*cos(2.*orbit+8.*h);
          vec3 cloud=vec3(cos(orbit)*radial,height,sin(orbit)*radial);
          p=mix(p,cloud,k);
          p.xz=turn(.68*sin(k*3.14159))*p.xz;
          size*=1.+k*.54;
          a*=1.+k*.19;
        }
        float x=p.x;
        z=p.z;
        float perspective=2050./(2050.-z);
        pos=vec2(x*perspective,p.y+z*(.129+lean)+z*(p.y-520.)*.00012);
        vec2 delta=pos-cursor.xy;
        float push=cursor.z*exp(-dot(delta,delta)*.000081);
        pos+=delta*push*.57;
        a*=(.84+.23*pulse+.49*flash+.15*u+.7*push)*clamp(.99+.0012*z,.45,1.57);
        size*=s*(.96+.12*flash)*perspective;
        if(kind==4.)shape=1.;
        if(kind==5.){
          shape=2.;
          size*=.45+.8*flash;
          a*=.28+.94*flash;
        }
        pos=pos*s+vec2(0.,view.y*.5-540.*s);
      }
      gl_Position=vec4(2.*pos.x/view.x,1.-2.*pos.y/view.y,0.,1.);
      gl_PointSize=max(1.,size);
      light=rgb*a*min(1.,size*size);
    }
  `);
  compile(gl.FRAGMENT_SHADER, `
    precision mediump float;
    varying vec3 light;
    varying float shape;
    void main() {
      vec2 q=abs(2.*gl_PointCoord-1.);
      float rr=dot(q,q);
      float k;
      if(shape<.5){
        k=max(0.,1.-rr);
        k*=k;
      }else if(shape<1.5){
        k=exp(-rr*5.)*max(0.,1.-rr);
      }else{
        vec2 f=q.yx*vec2(1.,.86);
        float crossFlare=exp(-min(f.x,f.y)*38.)*pow(max(0.,1.-max(f.x,f.y)),2.);
        k=2.1*exp(-rr*100.)+.48*exp(-rr*12.)+crossFlare;
      }
      gl_FragColor=vec4(light*k,1.);
    }
  `);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(.008,.005,.052,1);

  let state=7877;
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const range=()=>random()-.5;
  const noise=()=>range()+range()+range();
  const tau=2*Math.PI;
  const data=[];
  function add(x,y,z,size,color,opacity,kind=0){
    data.push(x,y,z,size,color[0]*opacity,color[1]*opacity,color[2]*opacity,kind,
      random()*tau,random(),random());
  }
  const silver=[.89,.97,1], cyan=[.4,.91,1], blue=[.42,.63,1], ice=[.62,.86,1];
  const polar=()=>[ice,silver,silver,cyan,blue][Math.floor(random()*5)];
  const density=matchMedia('(pointer:coarse)').matches ? .78 : 1;
  for(let i=0;i<2350;i++){
    const d=random()**3;
    add(random(),random(),d,d>.95?8+d*6:1.85+random()*1.8+5.2*d,random()>.29?silver:ice,d>.95 ? .26+random()*.48 : .42+random()*.92+.35*d,1);
  }
  const burstStart=data.length/11;
  for(let i=0;i<15800*density;i++){
    const band=random()<.45;
    const phi=range()*Math.PI;
    const distance=(band?828:463)*(1+.15*noise());
    add(distance*Math.cos(phi),distance*Math.sin(phi)*(band?.23:.96)-35,0,1+random()**3*4,polar(),.34+random()**2,2);
  }
  const treeStart=data.length/11;
  // Radial boughs with drooping twigs and bright, upswept tips.
  for(let layer=0;layer<9;layer++){
    const hem=233+69*layer, radius=37+34*layer;
    const branches=14+layer*3;
    const lum=1.38-.062*layer;
    for(let j=0;j<branches;j++){
      const theta=tau*(j+range()*.52)/branches+layer*2.4;
      const length=radius*(.98+.087*noise());
      const crest=hem+noise()*(4+1.55*layer);
      const bend=range()*.39;
      const height=layer===0?64:89+random()*36;
      const start=layer===0?0:.12+.21*random();
      const twigCount=Math.ceil(21*density);
      for(let w=0;w<twigCount;w++){
        const t=(w+random())/twigCount;
        const side=range()*.96;
        const lift=range()*18;
        for(let i=0;i<18;i++){
          const reach=random();
          const f=t+reach*(1.03-t)*.43;
          const arc=theta+bend*(t-.5)+side*reach*(1.15-.74*t);
          const dist=length*(start+(1-start)*f)+noise()*(6+layer*1.48);
          const y=crest-height*(1-f)**1.75-6*f**6+lift*reach+noise()*(8+layer*.66);
          const x=Math.cos(arc)*dist, z=Math.sin(arc)*dist;
          const frost=f>.71 && random()<.7;
          const color=frost?silver:layer<4 && random()<.56 ? cyan : polar();
          const bright=lum*(.1+random()**2*.79)*(frost?1.45:.77);
          add(x,y,z,1.16+1.57*random()**2,color,bright);
          if(random()<.022) add(x,y,z,18+random()*47,layer<5?cyan:ice,bright*.099,4);
          if(random()<.002 && f>.51) add(x,y,z,9+random()*20,silver,1.36,5);
        }
      }
    }
    // Diffuse rim of ice grains, interspersed with small sparkling clusters.
    for(let j=0;j<(1450+layer*160)*density;j++){
      const theta=random()*tau, d=radius*(.87+noise()*.21);
      const x=Math.cos(theta)*d,z=Math.sin(theta)*d;
      const y=hem+noise()*(13+layer*1.24);
      add(x,y,z,1.52+random()**2*1.65,silver,lum*(.14+random()**3*.99));
    }
  }
  for(let i=0;i<41500*density;i++){
    const f=random(), theta=random()*tau;
    const d=(7+f*307)*Math.sqrt(random())*(1+.23*noise());
    add(Math.cos(theta)*d,174+f*643+noise()*14,Math.sin(theta)*d,
      1.1+1.45*random(),polar(),(.16+random()**3*.71)*(1.3-.64*f));
  }
  for(let j=0;j<3900*density;j++){
    const d=6+Math.abs(noise())*93, phi=random()*tau;
    add(Math.cos(phi)*d,890+noise()*18,Math.sin(phi)*d,1+random()*2.12,polar(),random()*.69,3);
  }
  const end=data.length/11;
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
  data.length=0;
  for(const [name,count,offset] of [['point',4,0],['tint',4,4],['seed',3,8]]){
    const slot=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot,count,gl.FLOAT,false,44,4*offset);
  }
  // Precompute each point cloud once. Only the current pair is bound for a transition.
  const factories=[null,makeGalaxy,makeWhale,makeButterfly,makeStag], buffers=[];
  const baking=[];
  function prepare(id,until=Infinity){
    if(!id || buffers[id])return;
    const batch=baking[id] ||= {next:factories[id](random),points:new Float32Array(end*8),i:treeStart};
    const {next,points}=batch;
    while(batch.i<end){
      if(batch.i%1024===0 && performance.now()>until)return;
      const [x,y,z,r,g,b,d,k]=next();
      const j=batch.i++*8;
      points[j]=x; points[j+1]=y; points[j+2]=z; points[j+3]=k;
      points[j+4]=r; points[j+5]=g; points[j+6]=b; points[j+7]=d;
    }
    buffers[id]=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffers[id]);
    gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW);
    baking[id]=null;
  }
  // Generating all four meshes in one frame can interrupt the first bounce.
  const slots=['sourcePoint','sourceInk','destPoint','destInk'].map(name=>gl.getAttribLocation(program,name));
  function bind(id,offset){
    prepare(id);
    if(id)gl.bindBuffer(gl.ARRAY_BUFFER,buffers[id]);
    for(let i=0;i<2;i++){
      const slot=slots[offset+i];
      if(!id){gl.disableVertexAttribArray(slot);continue;}
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot,4,gl.FLOAT,false,32,i*16);
    }
  }
  const uni={};
  for(const key of ['view','unit','clock','zoom','angle','lean','scatter','snow','cursor','scene','follow']) uni[key]=gl.getUniformLocation(program,key);
  let source=-1,dest=-1,warm=1;
  return function render({unit,clock,zoom,angle,lean,scatter,snow,cursor,from=0,to=0,morph=1,yaw=0,followX=0,followY=0}){
    if(warm<factories.length){
      prepare(warm,performance.now()+4);
      if(buffers[warm])warm++;
    }
    if(source!==from)bind(source=from,0);
    if(dest!==to)bind(dest=to,2);
    const w=canvas.width, h=canvas.height;
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uni.view,w,h);
    gl.uniform4f(uni.scene,from,to,morph,yaw);
    gl.uniform2f(uni.follow,followX,followY);
    gl.uniform1f(uni.unit,unit);
    gl.uniform1f(uni.clock,clock);
    gl.uniform1f(uni.zoom,zoom);
    gl.uniform1f(uni.angle,angle);
    gl.uniform1f(uni.lean,lean);
    gl.uniform1f(uni.scatter,scatter);
    gl.uniform1f(uni.snow,snow);
    gl.uniform3f(uni.cursor,cursor.x,cursor.y,cursor.power);
    if(snow)gl.drawArrays(gl.POINTS,0,burstStart);
    if(clock>4.74 && clock<8.4)gl.drawArrays(gl.POINTS,burstStart,treeStart-burstStart);
    if(clock>4.9)gl.drawArrays(gl.POINTS,treeStart,end-treeStart);
  };
}
