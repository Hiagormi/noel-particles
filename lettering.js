(() => {
  // Each cubic finishes with the pen widths at its midpoint and end.
  const strokes = [
    // M
    [26,35,2,
     45,25,24,64,7,54,6,4,
     -8,40,31,1,51,4,6,3,
     75,6,34,57,27,69,9,7,
     44,47,68,10,83,11,2,4,
     94,12,64,53,57,66,9,7,
     73,45,99,13,112,14,2,4,
     124,15,63,74,101,75,9,1.5],
    // erry
    [107,55,2,
     123,53,132,34,120,40,4,4,
     109,45,96,65,108,65,8,3,
     120,65,145,28,137,33,2,4,
     131,43,150,36,144,44,5,6,
     139,51,126,65,135,65,8,3,
     145,65,166,27,159,33,2,4,
     152,43,173,36,166,44,5,6,
     161,51,148,65,157,65,8,3,
     164,65,177,46,184,40,2,5,
     174,52,161,68,174,64,8,3,
     182,61,192,48,200,40,2,5,
     184,61,163,95,146,91,8,3,
     134,81,183,74,204,51,3,1.5],
    // C
    [241,3,2,
     219,48,279,51,288,20,5,6,
     293,1,269,1,254,9,5,4,
     226,22,196,72,235,72,10,5,
     253,72,264,59,271,50,3,1.5],
    // hr
    [308,18,5,
     301,24,278,55,270,65,9,6,
     279,54,299,35,301,41,2,4,
     303,46,275,65,288,65,8,3,
     299,65,320,27,313,33,2,4,
     306,43,326,36,320,44,5,6,
     315,51,301,65,311,65,8,3,
     318,65,331,47,336,40,2,5],
    // is
    [336,40,5,
     329,48,315,66,325,65,8,3,
     334,65,346,40,355,37,2,3,
     347,40,359,57,345,64,7,6,
     337,68,329,64,335,60,4,3,
     347,73,362,56,372,42,2,2],
    [343,31,7,343,31,343,30,344,30,7,7],
    // t
    [383,25,4,
     365,45,346,66,362,65,8,3,
     370,65,382,47,391,40,2,5],
    [358,42,2,369,38,380,39,390,39,4,1],
    // m
    [391,40,5,
     386,45,377,58,373,65,8,5,
     377,59,404,31,404,42,2,4,
     404,45,392,58,388,65,8,5,
     393,57,420,31,420,42,2,5,
     420,45,394,65,407,65,7.5,3,
     412,65,423,55,430,48,2,2],
    // as
    [452,46,2,
     456,24,407,65,427,65,8,4,
     433,65,449,45,454,40,2,5,
     448,48,432,65,442,65,8,3,
     451,65,463,39,472,36,2,3,
     464,39,476,57,462,64,7,6,
     454,68,447,64,453,60,4,3,
     463,70,476,60,489,43,2.5,1]
  ];

  // Sample the strokes once, keeping the pen speed independent of curve length.
  const dots = [];
  for (const stroke of strokes) {
    let [x,y,w] = stroke;
    for (let i = 3; i < stroke.length; i += 8) {
      const [a,b,c,d,u,v,m,n] = stroke.slice(i,i+8);
      const count = Math.ceil((Math.hypot(x-a,y-b) + Math.hypot(a-c,b-d) + Math.hypot(c-u,d-v)) * 2);
      for (let j = 1; j <= count; j++) {
        const t = j / count, s = 1-t;
        const px = x*s**3 + 3*a*t*s*s + 3*c*t*t*s + u*t**3;
        const py = y*s**3 + 3*b*t*s*s + 3*d*t*t*s + v*t**3;
        const width = w*s*s + (4*m-w-n)*s*t + n*t*t;
        dots.push([px,py,width/2]);
      }
      x = u; y = v; w = n;
    }
  }

  const ink = document.createElement('canvas');
  const pen = ink.getContext('2d', { willReadFrequently: true });
  ink.width = 492*3;
  ink.height = 96*3;
  pen.scale(3,3);
  pen.fillStyle = '#f8feff';
  let drawn = 0;

  window.drawGreeting = (ctx,x,y,width,progress,time) => {
    const end = Math.floor(Math.min(1, progress) * dots.length);
    if (end <= 0) return;
    if (drawn > end) {
      pen.clearRect(0,0,492,96);
      drawn = 0;
    }
    while (drawn < end) {
      const [a,b,r] = dots[drawn++];
      pen.beginPath();
      pen.arc(a,b,r,0,2*Math.PI);
      pen.fill();
    }
    ctx.save();
    const scale = width / 492;
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    const {a,b} = ctx.getTransform();
    const px = Math.hypot(a,b);
    ctx.shadowColor = '#a0ddff99';
    ctx.shadowBlur = px * (14 + 2*Math.sin(time*1.5));
    ctx.drawImage(ink,-246,-48,492,96);
    ctx.shadowColor = '#efffffbb';
    ctx.shadowBlur = px * 3;
    ctx.drawImage(ink,-246,-48,492,96);
    if (progress < 1) {
      const [a,b] = dots[end-1];
      ctx.translate(a-246,b-48);
      ctx.fillStyle = 'white';
      ctx.shadowBlur = px * 8;
      ctx.beginPath();
      ctx.moveTo(0,-11);
      ctx.quadraticCurveTo(.5,-1,12,0);
      ctx.quadraticCurveTo(.5,1,0,11);
      ctx.quadraticCurveTo(-.5,1,-12,0);
      ctx.quadraticCurveTo(-.5,-1,0,-11);
      ctx.fill();
    }
    ctx.restore();
  };
})();
