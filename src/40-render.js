/* ───────────────────────── BILDEN ─────────────────────────
   Three.js-scenen: vatten över och under ytan, botten, språngskikt,
   sonarvågor, partiklar, explosioner och efterbehandling. */
function createView(canvas, G, opt) {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), S = G.season, sub = G.sub;
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.autoClear = false; renderer.info.autoReset = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .5, 14000);
  const col = h => new T.Color(h);
  const tone = { juli: ['#24614c', '#0a251c', '#a6cfa9'], november: ['#1b4a48', '#08201f', '#86b3aa'], februari: ['#1d4c5b', '#08202a', '#9cc3cf'] }[S.id];
  const U = {
    uTime: { value: 0 }, uAir: { value: 0 }, uShallow: { value: col(tone[0]) }, uDeep: { value: col(tone[1]) }, uSkyLit: { value: col(tone[2]) }, uDens: { value: 1 / 235 },
    uNight: { value: S.night }, uSea: { value: S.sea }, uSun: { value: V(-.42, .5, -.76).normalize() }, uCam: { value: V(0, 0, 0) },
    uPing: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 0, 0, -1)) }, uPingS: { value: new Float32Array(4) }, uFlash: { value: new T.Vector4(0, 0, 0, 0) },
    uShip: { value: [0, 1, 2, 3, 4, 5].map(() => new T.Vector4(0, 0, 0, 0)) }, uShipB: { value: [0, 1, 2, 3, 4, 5].map(() => new T.Vector4(1, 0, 0, 0)) }, uCrush: { value: 0 }, uBoat: { value: V(0, 0, 0) }, uGl: { value: 1 }
  };
  const LIB = `
  uniform float uTime,uAir,uDens,uNight,uSea; uniform vec3 uShallow,uDeep,uSkyLit,uSun,uCam; uniform vec4 uPing[4]; uniform float uPingS[4]; uniform vec4 uFlash;
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
  float caus(vec2 p){p*=.16;float t=uTime*.7;vec2 q=p+vec2(vn(p*1.3+t*.3),vn(p*1.3-t*.27+9.))*1.6;float a=abs(vn(q*1.7+t*.21)-.5),b=abs(vn(q*1.9-t*.24+5.)-.5);return pow(clamp(1.-min(a,b)*7.,0.,1.),2.2);}
  vec3 waterCol(float dep,float up){float k=exp(-max(dep,0.)/44.);vec3 c=mix(uDeep,uShallow,k);c*=.62+.38*k;return c*(1.+up*(up>0.?.75*k+.25:.45));}
  vec3 seaInf(vec3 d){return waterCol(-cameraPosition.y-d.y*70.,d.y);}
  vec3 skyCol(vec3 d){float h=max(d.y,0.);vec3 zen=mix(vec3(.13,.2,.3),vec3(.006,.011,.022),uNight),hor=mix(vec3(.6,.33,.17),vec3(.026,.042,.062),uNight);
    float az=dot(normalize(d.xz+1e-4),normalize(vec2(-.1,-1.)));hor*=mix(1.,.45+.75*smoothstep(-.6,1.,az),1.-uNight*.4);vec3 c=mix(hor,zen,pow(h,.42));
    float cl=fbm(d.xz/(h+.16)*1.1+uTime*.004);c=mix(c,hor*.55+zen*.2,smoothstep(.42,.78,cl)*(.35+uSea*.55));
    float m=max(dot(d,uSun),0.);c+=vec3(.75,.82,.9)*(smoothstep(.99955,.9997,m)*2.4*(1.-smoothstep(.5,.8,cl)*.8)+pow(m,260.)*.16+pow(m,14.)*.05);return c;}
  vec3 pingGlow(vec3 p){float s=0.;for(int i=0;i<4;i++){if(uPing[i].w>0.){float r=distance(p,uPing[i].xyz),q=(uPing[i].w-r);s+=uPingS[i]*(exp(-q*q/160.)+step(0.,q)*exp(-max(q,0.)/70.)*.16);}}return vec3(.62,1.,.93)*s;}
  vec3 applySea(vec3 c,vec3 w){vec3 vd=w-cameraPosition;float dist=length(vd);
    if(uAir<.5){float dep=max(-w.y,0.);c*=mix(vec3(.3,.36,.38),vec3(1.),exp(-dep/vec3(26.,46.,40.)));c+=pingGlow(w)*.55;
      float fl=uFlash.w/(1.+pow(distance(w,uFlash.xyz)/46.,2.));c+=vec3(1.,.86,.6)*fl*.3;
      float f=1.-exp(-pow(dist*uDens,1.35));vec3 fc=seaInf(vd/max(dist,.01));fc+=vec3(1.,.85,.6)*uFlash.w*.028/(1.+pow(distance(cameraPosition+vd*min(1.,140./max(dist,1.)),uFlash.xyz)/130.,2.));
      return mix(c,fc,clamp(f,0.,1.));}
    vec3 d=vd/max(dist,1.);float f=1.-exp(-pow(dist*.00021,1.2)*(1.+uSea));return mix(c,skyCol(normalize(vec3(d.x,.015,d.z)))*.92,f);}
  `;
  // Alla standardmaterial får samma vatten genom att dimkoden byts ut
  T.ShaderChunk.fog_pars_vertex = 'varying vec3 vWP;';
  T.ShaderChunk.fog_vertex = `{vec4 q=vec4(transformed,1.);
  #ifdef USE_INSTANCING
  q=instanceMatrix*q;
  #endif
  vWP=(modelMatrix*q).xyz;}`;
  T.ShaderChunk.fog_pars_fragment = 'varying vec3 vWP;' + LIB;
  T.ShaderChunk.fog_fragment = `
  #ifdef RIM
  {vec3 nn=normalize(vNormal),vv=normalize(vViewPosition);float fr=pow(clamp(1.-abs(dot(nn,vv)),0.,1.),2.6);gl_FragColor.rgb+=uShallow*fr*RIM*exp(min(vWP.y,0.)/90.)*(1.-uAir);
   gl_FragColor.rgb+=uSkyLit*caus(vWP.xz+vWP.y*.4)*exp(min(vWP.y,0.)/24.)*.2*(1.-uAir)*max(dot(nn,(viewMatrix*vec4(0.,1.,0.,0.)).xyz),0.);}
  #endif
  gl_FragColor.rgb=applySea(gl_FragColor.rgb,vWP);`;
  const wet = (m, rim) => { m.fog = true; if (rim) m.defines = { ...(m.defines || {}), RIM: rim.toFixed(2) }; const old = m.onBeforeCompile; m.onBeforeCompile = s => { Object.assign(s.uniforms, U); if (old) old(s); }; return m; };
  const shader = o => new T.ShaderMaterial({ ...o, uniforms: { ...(o.uniforms || {}), ...U } });
  scene.fog = new T.Fog(0, 1, 2);

  /* Ljus */
  const hemi = new T.HemisphereLight(col(tone[2]), col('#0b1d1b'), 1.15), key = new T.DirectionalLight(col('#dff5ea'), 1.7); key.position.set(-40, 100, -60); scene.add(hemi, key, key.target);
  const flash = new T.PointLight(col('#ffd9a0'), 0, 420, 1.1); scene.add(flash);

  /* Himmel och öppet vatten */
  const sky = new T.Mesh(new T.SphereGeometry(9000, 40, 24), shader({
    side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vD;${LIB} void main(){vec3 d=normalize(vD);vec3 c;if(uAir<.5){c=seaInf(d);c+=vec3(1.,.85,.6)*uFlash.w*.028/(1.+pow(distance(cameraPosition+d*140.,uFlash.xyz)/130.,2.));}else{c=skyCol(d);float s=step(.9972,h21(floor(d.xz/(abs(d.y)+.2)*260.)));c+=s*uNight*.35*smoothstep(.05,.4,d.y);}gl_FragColor=vec4(c,1.);}`
  })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

  /* Ytan: samma vågor sedda uppifrån och underifrån */
  const WAVE = `
  vec3 wave(vec2 p,float k){float h=0.;vec2 g=vec2(0.);float a=.62*uSea+.1;vec2 d=normalize(vec2(1.,.35));float f=.052;
    for(int i=0;i<6;i++){float ph=dot(p,d)*f+uTime*sqrt(f*9.8)*.85;float s=sin(ph);h+=a*s;g+=d*f*a*cos(ph);d=mat2(.76,-.65,.65,.76)*d;f*=1.72;a*=.56;}return vec3(h*k,g*k);}`;
  { const pos = [], idx = [], RN = 70, AN = 120; for (let i = 0; i <= RN; i++) { const r = i === 0 ? 0 : 2 * Math.pow(1.128, i); for (let j = 0; j < AN; j++) { const a = j / AN * 6.28318; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } } for (let i = 0; i < RN; i++) for (let j = 0; j < AN; j++) { const a = i * AN + j, b = i * AN + (j + 1) % AN; idx.push(a, b, a + AN, b, b + AN, a + AN); } var seaG = new T.BufferGeometry(); seaG.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); seaG.setIndex(idx); }
  const surface = new T.Mesh(seaG, shader({
    side: T.DoubleSide, vertexShader: `varying vec3 vWP;${LIB}${WAVE} void main(){vec4 w=modelMatrix*vec4(position,1.);float r=length(position.xz);vec3 q=wave(w.xz,exp(-r/900.));w.y+=q.x;vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vWP;${LIB}${WAVE} uniform vec4 uShip[6],uShipB[6];uniform float uGl;
    float wake(vec2 p){float s=0.;for(int i=0;i<6;i++){vec4 a=uShip[i],b=uShipB[i];if(b.z<.5)continue;vec2 d=vec2(a.z,a.w),q=p-a.xy;float al=-dot(q,d),ac=abs(dot(q,vec2(-d.y,d.x)));float L=b.x*.5,back=al-L;float w=b.y*.5+max(back,0.)*.05;float k=smoothstep(w,w*.35,ac)*smoothstep(-6.,12.,back)*exp(-max(back,0.)/(90.+b.z*26.));
      float v=smoothstep(3.,0.,abs(ac-b.y*.5-max(al+L,0.)*.2))*smoothstep(-L-2.,-L+10.,al)*exp(-max(al+L,0.)/80.)*.5;s+=(k+v)*min(b.z*.16,1.);}return s;}
    void main(){vec3 vd=vWP-cameraPosition;float dist=length(vd);vec3 v=vd/dist;vec3 q=wave(vWP.xz,exp(-dist/900.));float fd=exp(-dist/240.);
      vec2 dn=(vec2(vn(vWP.xz*.55+uTime*.7),vn(vWP.xz*.55+31.-uTime*.6))-.5)*.34+(vec2(vn(vWP.xz*1.9-uTime*1.3),vn(vWP.xz*1.9+11.+uTime*1.1))-.5)*.22;
      vec3 n=normalize(vec3(-q.y-dn.x*(.3+uSea*.5)*(.25+fd),1.,-q.z-dn.y*(.3+uSea*.5)*(.25+fd)));float wk=wake(vWP.xz)*(.35+.9*fbm(vWP.xz*.32+uTime*.2));vec3 c;
      if(uAir<.5){float ct=dot(v,n);vec3 r=refract(v,-n,1.33);float win=smoothstep(.52,.86,ct);vec3 up=uSkyLit*(.55+.8*win)*mix(1.25,.7,uNight);vec3 low=waterCol(18.,-.2);c=mix(low*1.05,up,win*.85+.12*pow(max(ct,0.),.5));
        c+=uSkyLit*pow(caus(vWP.xz*.8),1.5)*.16*win;c+=uSkyLit*wk*.75;c+=pingGlow(vWP)*.3;c=applySea(c*1.25,vWP*vec3(1.,.0,1.));}
      else{float fr=.02+.98*pow(clamp(1.-dot(-v,n),0.,1.),5.);vec3 r=reflect(v,n);r.y=abs(r.y);vec3 sk=skyCol(normalize(r+vec3(0.,.03,0.)));vec3 deep=mix(vec3(.018,.06,.06),vec3(.004,.012,.015),uNight);c=mix(deep*(1.+q.x*.5),sk,clamp(fr,0.,.85));
        vec3 hv=normalize(uSun-v);float sp=pow(max(dot(n,hv),0.),220.);c+=(vec3(.85,.9,1.)*sp*1.1*fd+vec3(.8,.86,.95)*pow(max(dot(reflect(v,normalize(mix(vec3(0,1,0),n,.5))),uSun),0.),60.)*.18)*uGl;
        float cr=smoothstep(.55+(1.-uSea)*.9,1.5,q.x+fbm(vWP.xz*.5)*.8)*uSea;if(uGl<.9){float nr=smoothstep(70.,16.,dist);cr*=mix(1.,.1+.9*smoothstep(.44,.7,fbm(vWP.xz*5.3-uTime*.2)),nr)*(1.-.4*nr);}c+=mix(vec3(.35),vec3(.06,.075,.085),uNight)*(cr*.8*fbm(vWP.xz*1.7+uTime*.3)+wk*1.6);c=applySea(c,vWP);}
      gl_FragColor=vec4(c,1.);}`
  })); surface.frustumCulled = false; scene.add(surface);
  const waveAt = (x, z) => { let h = 0, a = .62 * S.sea + .1, dx = .944, dz = .330, f = .052; for (let i = 0; i < 4; i++) { h += a * Math.sin((x * dx + z * dz) * f + U.uTime.value * Math.sqrt(f * 9.8) * .85); const nx = .76 * dx + .65 * dz, nz = -.65 * dx + .76 * dz; dx = nx; dz = nz; f *= 1.72; a *= .56; } return h; };

  /* Botten i rutor som byggs när de behövs */
  const groundM = shader({
    vertexShader: 'varying vec3 vWP,vN;void main(){vN=normal;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vWP,vN;${LIB} void main(){vec3 n=normalize(vN);float d=-vWP.y;vec2 p=vWP.xz;float a=fbm(p*.045),b=fbm(p*.32),g=vn(p*2.3);float e=.35;vec2 gr=vec2(fbm((p+vec2(e,0.))*.32)-b,fbm((p+vec2(0.,e))*.32)-b)/e;n=normalize(n+vec3(-gr.x,0.,-gr.y)*2.6);
      float slope=1.-n.y;vec3 sand=vec3(.36,.36,.27),clay=vec3(.2,.235,.2),rock=vec3(.17,.17,.155),dead=vec3(.075,.085,.095);vec3 c=mix(sand,clay,smoothstep(40.,95.,d+a*30.));c=mix(c,dead,smoothstep(125.,185.,d+a*40.));c=mix(c,rock,smoothstep(.1,.32,slope+b*.12-.05));
      c*=.55+.6*b+.22*g;float st=smoothstep(.66,.8,vn(p*.9+40.))*smoothstep(.45,.6,a);c=mix(c,rock*(.7+g*.8),st*.7);float rip=sin(dot(p,vec2(.9,.5))*1.1+vn(p*.05)*5.);c*=1.+.07*rip*(1.-smoothstep(60.,110.,d));
      float l=max(dot(n,normalize(vec3(-.35,.85,-.4))),0.);vec3 lit=c*(uSkyLit*l*l*1.5+uShallow*.7*(.4+.6*n.y));lit+=c*uSkyLit*caus(p)*2.4*exp(-d/17.);vec3 vv=normalize(cameraPosition-vWP);lit+=uShallow*pow(clamp(1.-dot(n,vv),0.,1.),3.)*.12;
      gl_FragColor=vec4(applySea(lit*1.55,vWP),1.);}`
  });
  const chunks = new Map(), CH = 400, SEG = 50, rockG = [MODELS.rock(1), MODELS.rock(5), MODELS.rock(9)], rockM = wet(new T.MeshStandardMaterial({ color: '#5b5f52', roughness: 1 }), .2);
  const chunkQ = [];
  function makeChunk(ci, cj) {
    const g = new T.BufferGeometry(), n = SEG + 1, st = CH / SEG, x0 = ci * CH, z0 = cj * CH, hh = new Float32Array((n + 2) * (n + 2)), p = new Float32Array(n * n * 3), nn = new Float32Array(n * n * 3), idx = [];
    for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) hh[(j + 1) * (n + 2) + i + 1] = -SEA.depth(x0 + i * st, z0 + j * st);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = (j + 1) * (n + 2) + i + 1, k = (j * n + i) * 3, dx = (hh[a - 1] - hh[a + 1]) / (2 * st), dz = (hh[a - n - 2] - hh[a + n + 2]) / (2 * st), L = Math.hypot(dx, 1, dz); p[k] = i * st; p[k + 1] = hh[a]; p[k + 2] = j * st; nn[k] = dx / L; nn[k + 1] = 1 / L; nn[k + 2] = dz / L; if (i < SEG && j < SEG) { const q = j * n + i; idx.push(q, q + n, q + 1, q + 1, q + n, q + n + 1); } }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 3)); g.setIndex(idx); g.computeBoundingSphere();
    const o = new T.Group(), m = new T.Mesh(g, groundM); o.position.set(x0, 0, z0); o.add(m); const M4 = new T.Matrix4(), Q = new T.Quaternion();
    for (let r = 0; r < 3; r++) { const N = 24, im = new T.InstancedMesh(rockG[r], rockM, N); for (let i = 0; i < N; i++) { const a = SEA.hash(ci * 31 + i * 7 + r * 101, cj * 17 + 3), b = SEA.hash(ci * 13 + i + r * 57, cj * 41 + i * 5), s = .8 + SEA.hash(i + ci, cj * 3 + r) ** 4 * 11; Q.setFromEuler(new T.Euler(a * .5, b * 6, 0)); M4.compose(V(a * CH, -SEA.depth(x0 + a * CH, z0 + b * CH) + s * .1, b * CH), Q, V(s, s * .8, s)); im.setMatrixAt(i, M4); } o.add(im); }
    scene.add(o); return o;
  }
  function stepChunks(all) {
    const R = 2, ci = Math.floor(cam.position.x / CH), cj = Math.floor(cam.position.z / CH);
    for (const [k, o] of chunks) { const [a, b] = k.split(',').map(Number); if (Math.abs(a - ci) > R + 1 || Math.abs(b - cj) > R + 1) { scene.remove(o); o.traverse(m => { if (m.isInstancedMesh) m.dispose(); else if (m.isMesh) m.geometry.dispose(); }); chunks.delete(k); } }
    let best = null, bd = 1e9; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const k = (ci + i) + ',' + (cj + j); if (!chunks.has(k)) { if (all) chunks.set(k, makeChunk(ci + i, cj + j)); else { const d = Math.hypot((ci + i + .5) * CH - cam.position.x, (cj + j + .5) * CH - cam.position.z); if (d < bd) { bd = d; best = [ci + i, cj + j, k]; } } } }
    if (best) chunks.set(best[2], makeChunk(best[0], best[1]));
  }

  /* Språngskikten: tunna, skimrande ytor */
  const layers = S.layers.map((L, i) => {
    const salt = L.short === 'Salt', m = new T.Mesh(new T.PlaneGeometry(1800, 1800, 60, 60).rotateX(-Math.PI / 2), shader({
      transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uTint: { value: col(salt ? '#d9c79a' : '#a9f0df') }, uNear: { value: 0 } },
      vertexShader: `varying vec3 vWP;${LIB} void main(){vec4 w=modelMatrix*vec4(position,1.);w.y+=sin(w.x*.021+uTime*.35)*1.1+sin(w.z*.033-uTime*.28)*.8;vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec3 vWP;uniform vec3 uTint,uBoat;uniform float uNear;${LIB} void main(){vec3 vd=vWP-cameraPosition;float d=length(vd);float gz=clamp(1.-abs(vd.y)/d,0.,1.);vec2 p=vWP.xz*.02;p+=vec2(fbm(p*1.7+uTime*.03),fbm(p*1.7-uTime*.027+7.))*1.8;float f=fbm(p*vec2(1.,3.2)+uTime*.02);float rib=pow(clamp(1.-abs(f*2.-1.),0.,1.),5.);
        float a=(rib*.38+.08)*(.05+1.1*pow(gz,4.))*exp(-pow(d/330.,1.6))*smoothstep(2.,26.,d)*mix(.16,1.,smoothstep(22.,95.,distance(vWP.xz,uBoat.xz)));vec3 c=uTint*mix(uSkyLit,vec3(1.),.35)*exp(-max(-vWP.y,0.)/150.);c+=pingGlow(vWP)*1.5;gl_FragColor=vec4(c,clamp(a*.75,0.,.8)*(1.-uAir));}`
    })); m.position.y = -L.z; m.renderOrder = 4 + i; m.frustumCulled = false; scene.add(m); return m;
  });

  /* Ljusstråk från ytan */
  const rayG = new T.InstancedBufferGeometry(); { const q = new T.PlaneGeometry(1, 1, 1, 6); q.translate(0, -.5, 0); rayG.index = q.index; rayG.setAttribute('position', q.attributes.position); rayG.setAttribute('uv', q.attributes.uv); const s = []; for (let i = 0; i < 26; i++) s.push(SEA.hash(i, 3), SEA.hash(i, 9), SEA.hash(i, 21)); rayG.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(s), 3)); rayG.instanceCount = 26; }
  const rays = new T.Mesh(rayG, shader({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: `attribute vec3 seed;varying vec2 vU;varying float vA;varying vec3 vWP;${LIB} void main(){vec2 c=uCam.xz+(fract(seed.xy-uCam.xz/420.)-.5)*420.;float L=70.+seed.z*50.;vec3 ax=normalize(vec3(.26,-1.,.3));vec3 b=vec3(c.x,0.,c.y);vec3 p=b-ax*position.y*L;vec3 side=normalize(cross(ax,cameraPosition-p));p+=side*position.x*(5.+seed.z*15.)*(1.-position.y*.9);
      vU=vec2(position.x+.5,-position.y);vA=(.35+.65*vn(vec2(seed.x*40.,uTime*.22+seed.y*9.)))*smoothstep(210.,120.,distance(c,uCam.xz))*smoothstep(6.,50.,distance(p,cameraPosition));vWP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 vU;varying float vA;varying vec3 vWP;${LIB} void main(){float e=pow(max(sin(vU.x*3.1416),0.),2.)*pow(max(1.-vU.y,0.),1.6)*smoothstep(0.,.22,vU.y)*exp(-distance(vWP,cameraPosition)*uDens*.8)*1.5;gl_FragColor=vec4(uSkyLit*e*vA*.15*mix(1.15,.55,uNight)*exp(min(uCam.y,0.)/70.)*(1.-uAir),1.);}`
  })); rays.frustumCulled = false; rays.renderOrder = 6; scene.add(rays);

  /* Marin snö */
  const snowG = new T.BufferGeometry(); { const n = opt.low ? 900 : 1700, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = SEA.hash(i, 77); snowG.setAttribute('position', new T.BufferAttribute(p, 3)); }
  const snowPts = new T.Points(snowG, shader({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uPx: { value: 1 } },
    vertexShader: `uniform float uPx;varying float vA;${LIB} void main(){vec3 q=position;vec3 b=vec3(150.,90.,150.);vec3 dr=uAir>.5?vec3(uTime*4.,-uTime*3.4,uTime*2.):vec3(sin(uTime*.2+q.z*20.)*1.5,-uTime*.55,uTime*.4);vec3 w=q*b+dr;w=uCam+(fract((w-uCam)/b)-.5)*b;vec4 m=viewMatrix*vec4(w,1.);float d=-m.z;vA=smoothstep(75.,20.,d)*smoothstep(2.,9.,d)*(w.y<0.?1.:0.);if(uAir>.5)vA=${S.snow ? '.9' : '0.'}*smoothstep(70.,10.,d)*smoothstep(1.,4.,d);
      gl_PointSize=clamp(uPx*(.10+.16*fract(q.x*91.))*(uAir>.5?.8:1.)/max(d,.1),1.,7.*uPx/900.+2.);gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying float vA;${LIB} void main(){vec2 c=gl_PointCoord-.5;float a=smoothstep(.5,.05,length(c));gl_FragColor=vec4(mix(uSkyLit,vec3(.7,.8,.9),uAir)*a*vA*mix(.3*exp(min(uCam.y,0.)/110.)+.08,.35,uAir),1.);}`
  })); snowPts.frustumCulled = false; snowPts.renderOrder = 7; scene.add(snowPts);

  /* Partiklar: bubblor, eld, rök, vattenkaskader, slam */
  const PN = opt.low ? 900 : 1600, P = { i: 0, pos: new Float32Array(PN * 3), vel: new Float32Array(PN * 3), a: new Float32Array(PN * 4), col: new Float32Array(PN * 3), life: new Float32Array(PN), max: new Float32Array(PN), kind: new Uint8Array(PN), size: new Float32Array(PN) };
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(P.pos, 3).setUsage(T.DynamicDrawUsage)); pg.setAttribute('aA', new T.BufferAttribute(P.a, 4).setUsage(T.DynamicDrawUsage)); pg.setAttribute('aC', new T.BufferAttribute(P.col, 3).setUsage(T.DynamicDrawUsage));
  const pMat = shader({
    transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { uPx: snowPts.material.uniforms.uPx },
    vertexShader: `attribute vec4 aA;attribute vec3 aC;uniform float uPx;varying vec4 vA;varying vec3 vC,vWP;void main(){vA=aA;vC=aC;vWP=position;vec4 m=viewMatrix*vec4(position,1.);gl_PointSize=clamp(uPx*aA.x/max(-m.z,.5),0.,340.);if(aA.y<=0.)gl_PointSize=0.;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec4 vA;varying vec3 vC,vWP;${LIB} void main(){vec2 c=gl_PointCoord-.5;float r=length(c)*2.;if(r>1.)discard;float al;vec3 k=vC;
      if(vA.z<.5){al=(smoothstep(1.,.82,r)*.16+smoothstep(.55,.95,r)*smoothstep(1.,.9,r)*.75+smoothstep(.35,.0,length(c-vec2(-.17,-.17)))*.7)*vA.y;k=uSkyLit*1.25;if(uAir>.5)k*=.5;}
      else{float n=fbm(gl_PointCoord*3.2+vA.w*31.);al=smoothstep(1.,.15,r+(n-.5)*.9)*smoothstep(1.,.62,r)*vA.y;k*=.6+.8*n;}
      float add=vA.z>1.5?1.:0.;k=applySea(k,vWP);if(add>.5)k=vC*(1.-.6*r)*1.6;gl_FragColor=vec4(k*al,al*(1.-add));}`
  });
  const pts = new T.Points(pg, pMat); pts.frustumCulled = false; pts.renderOrder = 8; scene.add(pts);
  const rand = (a, b) => a + Math.random() * (b - a), TMP = col('#fff');
  // kind: 0 bubbla, 1 moln, 2 eld
  function puff(kind, x, y, z, vx, vy, vz, size, life, color) { const i = P.i = (P.i + 1) % PN, k = i * 3; P.pos[k] = x; P.pos[k + 1] = y; P.pos[k + 2] = z; P.vel[k] = vx; P.vel[k + 1] = vy; P.vel[k + 2] = vz; P.life[i] = P.max[i] = life; P.kind[i] = kind; P.size[i] = size; TMP.set(color || '#fff'); P.col[k] = TMP.r; P.col[k + 1] = TMP.g; P.col[k + 2] = TMP.b; P.a[i * 4 + 3] = Math.random(); }
  function stepParts(dt) {
    for (let i = 0; i < PN; i++) {
      const l = P.life[i]; if (l <= 0) continue; const k = i * 3, q = i * 4, kind = P.kind[i]; P.life[i] = l - dt; if (l - dt <= 0) { P.a[q + 1] = 0; P.a[q] = 0; continue; }
      const t = 1 - l / P.max[i], y = P.pos[k + 1], dr = Math.exp(-dt * (y < 0 ? 1.5 : .35)); P.vel[k] *= dr; P.vel[k + 2] *= dr;
      if (kind === 0) { P.vel[k + 1] += (3.6 - P.vel[k + 1]) * dt * 1.6; P.pos[k] += Math.sin(l * 9 + i) * dt * .7; if (y > -.4) P.life[i] = 0; }
      else if (y > 0 && P.size[i] < 0) P.vel[k + 1] -= 9.8 * dt * 1.3; else P.vel[k + 1] *= dr;
      P.pos[k] += P.vel[k] * dt; P.pos[k + 1] += P.vel[k + 1] * dt; P.pos[k + 2] += P.vel[k + 2] * dt; const s = Math.abs(P.size[i]);
      P.a[q] = kind === 0 ? s : s * (.5 + t * 1.9); P.a[q + 1] = kind === 0 ? Math.min(1, (1 - t) * 3) : kind === 1 ? Math.min(1, t * 7) * (1 - t) * .55 : (1 - t) * Math.min(1, t * 12); P.a[q + 2] = kind;
    }
    pg.attributes.position.needsUpdate = pg.attributes.aA.needsUpdate = pg.attributes.aC.needsUpdate = true;
  }

  /* Ubåten */
  const tex = (() => {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#343e40'; x.fillRect(0, 0, 2048, 1024); let s = 7; const r = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 1 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
    for (let i = 0; i < 64; i++) for (let j = 0; j < 32; j++) { const v = r(); x.fillStyle = v > .5 ? `rgba(160,180,175,${(v - .5) * .11})` : `rgba(0,0,0,${(.5 - v) * .22})`; x.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); }
    x.strokeStyle = 'rgba(0,0,0,.42)'; x.lineWidth = 1.6; for (let i = 0; i <= 64; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, 1024); x.stroke(); } for (let j = 0; j <= 32; j++) { x.beginPath(); x.moveTo(0, j * 32); x.lineTo(2048, j * 32); x.stroke(); }
    for (let i = 0; i < 260; i++) { const px = r() * 2048, py = r() * 1024, h = 30 + r() * 150, g = x.createLinearGradient(0, py, 0, py + h), a = .05 + r() * .12; g.addColorStop(0, r() > .5 ? `rgba(150,140,105,${a})` : `rgba(10,14,14,${a * 1.6})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px, py, 2 + r() * 9, h); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
  })();
  const crush = m => { const o = m.onBeforeCompile; m.onBeforeCompile = s => { if (o) o(s); s.uniforms.uCrush = U.uCrush; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uCrush;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{float z=transformed.z;float k=.42+.34*sin(z*.52)+.16*sin(z*1.3+atan(position.x,position.y)*3.);transformed.xy*=1.-uCrush*clamp(k,.05,.86);transformed.x+=uCrush*sin(z*.3)*1.4;transformed.z*=1.-uCrush*.2;}`); }; return m; };
  const env = (() => { const s = new T.Scene(), g = new T.SphereGeometry(10, 24, 16), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10, k = col(tone[1]).lerp(col(tone[2]), Math.max(0, y) ** .8).multiplyScalar(y > .8 ? 1.6 : .8); c.push(k.r, k.g, k.b); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false }))); const pm = new T.PMREMGenerator(renderer), r = pm.fromScene(s, .03).texture; pm.dispose(); return r; })();
  const SM = MODELS.submarine(), boat = new T.Group(), std = (o, rim) => { const m = wet(new T.MeshStandardMaterial({ envMap: env, envMapIntensity: .4, ...o }), rim); return m; };
  const hullM = crush(std({ map: tex, bumpMap: tex, bumpScale: 2.2, roughness: .46, metalness: .28 }, 1.5)), partM = crush(std({ vertexColors: true, roughness: .55, metalness: .25 }, 1.4)), bronze = std({ vertexColors: true, roughness: .34, metalness: .75, side: T.DoubleSide }, .6);
  const bh = new T.Mesh(SM.hull, hullM), bp = new T.Mesh(SM.parts, partM), bf = new T.Mesh(SM.fins, partM), prop = new T.Mesh(SM.prop, bronze), mast = new T.Mesh(SM.mast, partM); prop.position.z = 28.3; mast.position.set(0, 2, -7.6); boat.add(bh, bp, bf, prop, mast); scene.add(boat);

  /* Fartygen */
  const shipM = std({ vertexColors: true, roughness: .72, metalness: .15 }, .35), glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const lightMat = shader({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uPx: snowPts.material.uniforms.uPx }, vertexShader: `attribute vec3 color;uniform float uPx;varying vec3 vC;void main(){vC=color;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(uPx*3.4/max(-m.z,1.),3.,60.);gl_Position=projectionMatrix*m;}`, fragmentShader: `varying vec3 vC;uniform float uAir;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*(pow(max(1.-r,0.),2.5)*1.6)*uAir,1.);}` });
  const MD = { freg: MODELS.frigate(), korv: MODELS.corvette(), land: MODELS.landing(false) }, radarG = new T.BoxGeometry(1, .16, .1), radarM = std({ color: '#59645f', roughness: .7 });
  const pr = { big: MODELS_prop(2.1), small: MODELS_prop(1.5) }; function MODELS_prop(r) { const k = new MODELS.Kit(); for (let b = 0; b < 4; b++) { const g = new T.PlaneGeometry(r * .7, r, 1, 1); g.translate(0, r * .55, 0); g.rotateY(.7); g.rotateZ(b * 1.5708); k.add(g, '#8d7443'); } k.cyl(r * .2, r * .2, r * .6, 0, 0, -r * .3, '#8d7443', Math.PI / 2); return k.geo(); }
  for (const s of G.ships) {
    const d = MD[s.type], o = new T.Group(); o.add(new T.Mesh(d.geo, shipM)); const rd = new T.Mesh(radarG, radarM); rd.position.set(...d.radar.slice(0, 3)); rd.scale.x = d.radar[3]; o.add(rd);
    const lg = new T.BufferGeometry(), lp = [], lc = []; for (const [x, y, z, c] of d.lights) { lp.push(x, y, z); const k = col(c); lc.push(k.r, k.g, k.b); } for (let i = 0; i < 5; i++) { lp.push((i - 2) * d.bridge[3] / 5, d.bridge[1], d.bridge[2] - .3); lc.push(.42, .33, .18); } lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); lg.setAttribute('color', new T.Float32BufferAttribute(lc, 3)); const li = new T.Points(lg, lightMat); li.renderOrder = 9; o.add(li);
    const ps = [-1, 1].map(q => { const m = new T.Mesh(s.type === 'korv' ? pr.small : pr.big, bronze); m.position.set(q * (s.type === 'land' ? 4 : s.type === 'freg' ? 3.4 : 2.6), -s.T.draft * .78, s.T.len * .435); o.add(m); return m; });
    s.obj = o; s.rd = rd; s.ps = ps; s.li = li; scene.add(o);
  }
  // Ett gammalt vrak på grundet nära startpunkten, och Gotlands klint långt i väster
  let beacon = null; if (!G.fleet) { const w = new T.Mesh(MODELS.landing(true).geo, std({ vertexColors: true, roughness: 1, metalness: 0 }, .25)), x = -430, z = 800; w.position.set(x, -SEA.depth(x, z) + 1.6, z); w.rotation.set(-.05, .9, .42); w.scale.setScalar(.72); scene.add(w);
    const g = new T.PlaneGeometry(9000, 1, 260, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i) + .5, n = SEA.noise(u / 420, 3) * 34 + SEA.noise(u / 90, 8) * 9 + 14; p.setXYZ(i, u, v * n - 2, (v > .85 ? -60 : 0) + SEA.noise(u / 60, v * 3) * 16); } g.computeVertexNormals(); g.rotateY(Math.PI / 2); const m = new T.Mesh(g, std({ color: '#6f6f62', roughness: 1, side: T.DoubleSide })); m.position.set(-6300, 0, 0); scene.add(m); beacon = new T.Mesh(new T.PlaneGeometry(70, 70), new T.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, color: '#fff2c8' })); beacon.position.set(-6200, 62, -300); beacon.rotation.y = Math.PI / 2; scene.add(beacon); }

  const skar = G.fleet ? skargardView({ scene, std, G, S, U, puff, rand, waveAt, col, glow, low: opt.low }) : null;

  /* Helikopter */
  const HM = MODELS.helicopter(), heli = new T.Group(), rotor = new T.Mesh(HM.rotor, std({ vertexColors: true, roughness: .8 })); rotor.position.set(0, 3, -.6); heli.add(new T.Mesh(HM.body, shipM), rotor); heli.visible = false; scene.add(heli);
  const cable = new T.Mesh(new T.CylinderGeometry(.09, .09, 1, 6).translate(0, -.5, 0), std({ color: '#aab7b3' })), dipper = new T.Mesh(new T.SphereGeometry(1.1, 18, 12), std({ color: '#d8e4df', emissive: '#7fffe6', emissiveIntensity: .8, roughness: .4 }, 1)); cable.visible = dipper.visible = false; scene.add(cable, dipper);

  /* Vapen i vattnet, återanvända objekt */
  const tOwn = MODELS.torpedo(true), tFoe = MODELS.torpedo(false), torpObj = new Map(), chG = new T.CylinderGeometry(.5, .5, 2.4, 12), chM = std({ color: '#22282a', roughness: .5 }, .5), chObj = [];
  /* Sonarvågen som syns i själva vattnet */
  const shells = [0, 1, 2, 3].map(() => { const m = new T.Mesh(new T.SphereGeometry(1, 64, 40), shader({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uA: { value: 0 } }, vertexShader: 'varying vec3 vWP,vN;void main(){vN=normal;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying vec3 vWP,vN;uniform float uA;${LIB} void main(){vec3 v=normalize(vWP-cameraPosition);float d=distance(vWP,cameraPosition);float f=pow(clamp(1.-abs(dot(v,normalize(vN))),0.,1.),2.2);float a=uA*(f*.2+.008)*exp(-d*uDens*1.25)*step(vWP.y,0.)*(1.-uAir);gl_FragColor=vec4(vec3(.6,1.,.92)*a,1.);}` })); m.visible = false; m.renderOrder = 5; m.frustumCulled = false; scene.add(m); return m; });
  const pings = [0, 1, 2, 3].map(() => ({ r: -1 })); let pi = 0;
  const bursts = [0, 1, 2, 3, 4, 5, 6, 7].map(() => { const m = new T.Mesh(new T.SphereGeometry(1, 28, 18), shader({ transparent: true, depthWrite: false, uniforms: { uA: { value: 0 } }, vertexShader: 'varying vec3 vWP,vN;uniform float uTime;void main(){vN=normal;vec3 p=position*(1.+.1*sin(position.x*3.7+uTime*5.)*sin(position.y*4.3+1.7)*sin(position.z*4.1-uTime*3.));vec4 w=modelMatrix*vec4(p,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying vec3 vWP,vN;uniform float uA;${LIB} void main(){vec3 v=normalize(vWP-cameraPosition);float f=1.-abs(dot(v,normalize(vN)));float n=fbm(vN.xy*4.+vN.z*3.+uTime);vec3 c=mix(vec3(1.,.62,.26)*1.5,uSkyLit*1.05,smoothstep(1.,.62,uA))*(.4+n);gl_FragColor=vec4(applySea(c,vWP),clamp((.35+n*.9)*min(uA*1.5,1.),0.,1.)*pow(1.-f,2.2)*smoothstep(4.,34.,distance(vWP,cameraPosition)));}` })); m.visible = false; m.renderOrder = 7; scene.add(m); return { m, t: 9, s: 1 }; }); let bi = 0;

  /* Händelser från reglerna */
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches ? .15 : 1; let shake = 0, ripple = 0, hitPulse = 0;
  function on(e) {
    if (skar) skar.on(e);
    if (e.t === 'ping') { const p = pings[pi = (pi + 1) % 4]; p.x = e.x; p.y = -e.d; p.z = e.z; p.r = 1; p.s = 1; }
    else if (e.t === 'boom') {
      const b = bursts[bi = (bi + 1) % 8]; b.t = 0; b.s = 6 * (e.size || 1) + 3; b.m.position.set(e.x, -e.d, e.z); U.uFlash.value.set(e.x, -e.d, e.z, 2.4 * (e.size || 1)); flash.position.set(e.x, -e.d, e.z); flash.intensity = 230;
      const far = Math.hypot(e.x - cam.position.x, e.z - cam.position.z); shake = Math.min(1.6, shake + 1.5 * Math.exp(-Math.max(0, e.r) / 75));
      if (far < 700) { for (let i = 0; i < 34; i++) { const a = rand(0, 6.28), v = rand(4, 26), c = rand(-1, 1); puff(0, e.x, -e.d, e.z, Math.cos(a) * v, c * v, Math.sin(a) * v, rand(.5, 2.6), rand(2.5, 6)); } for (let i = 0; i < 8; i++) puff(1, e.x + rand(-6, 6), -e.d + rand(-6, 6), e.z + rand(-6, 6), rand(-5, 5), rand(-1, 5), rand(-5, 5), rand(9, 18), rand(3, 6), tone[2]); }
      if (e.d < 90) for (let i = 0; i < 26; i++) puff(1, e.x + rand(-5, 5), .5, e.z + rand(-5, 5), rand(-5, 5), rand(8, 27) * (1 - e.d / 140), rand(-5, 5), -rand(4, 9), rand(1.6, 3.2), '#b9cdd0');
    } else if (e.t === 'splash') for (let i = 0; i < 12; i++) puff(1, e.x, .5, e.z, rand(-3, 3), rand(5, 13), rand(-3, 3), -rand(1.5, 3.5), rand(.9, 1.7), '#c6d8da');
    else if (e.t === 'hit') {
      on({ t: 'boom', x: e.x, z: e.z, d: 6, r: 400, size: 2.4 }); U.uFlash.value.w = 5; for (let i = 0; i < 70; i++) puff(1, e.x + rand(-7, 7), 1, e.z + rand(-7, 7), rand(-7, 7), rand(12, 44), rand(-7, 7), -rand(6, 15), rand(2.4, 4.6), '#c3d3d4');
      for (let i = 0; i < 26; i++) puff(2, e.x + rand(-6, 6), rand(2, 12), e.z + rand(-6, 6), rand(-6, 6), rand(6, 22), rand(-6, 6), rand(6, 14), rand(.7, 1.7), '#ff9a3c');
    } else if (e.t === 'silt') for (let i = 0; i < 40; i++) { const a = rand(-30, 30), q = rand(-6, 6); puff(1, e.x + Math.sin(sub.hd) * a + q, -e.d - 2, e.z - Math.cos(sub.hd) * a + q, rand(-3, 3), rand(.2, 1.6), rand(-3, 3), rand(5, 12), rand(6, 13), '#59604c'); }
    else if (e.t === 'seabed') for (let i = 0; i < 60; i++) puff(1, e.x + rand(-40, 40), -e.d + rand(0, 6), e.z + rand(-40, 40), rand(-7, 7), rand(.5, 4), rand(-7, 7), rand(12, 26), rand(9, 18), '#4d5343');
    else if (e.t === 'hurt') { hitPulse = Math.min(1, hitPulse + e.dmg / 40); shake = Math.min(2, shake + e.dmg / 26); }
    else if (e.t === 'scrape') { shake = 1.2; on({ t: 'silt', x: sub.x, z: sub.z, d: sub.d }); }
    else if (e.t === 'launch') for (let i = 0; i < 40; i++) puff(0, sub.x + Math.sin(sub.hd) * 32 + rand(-1, 1), -sub.d + rand(-1, 1), sub.z - Math.cos(sub.hd) * 32 + rand(-1, 1), Math.sin(sub.hd) * rand(2, 16) + rand(-3, 3), rand(-2, 3), -Math.cos(sub.hd) * rand(2, 16) + rand(-3, 3), rand(.4, 1.6), rand(2, 5));
    else if (e.t === 'dead') { if (e.cause === 'implosion') { V_.imp = .001; } shake = 2.2; hitPulse = 1; }
  }

  /* Efterbehandling: glöd, filmtoner, vinjett, korn, periskop */
  const HF = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }, main = new T.WebGLRenderTarget(4, 4, { ...HF, depthBuffer: true, samples: opt.low ? 2 : 4 }), mips = [0, 1, 2, 3, 4].map(() => [new T.WebGLRenderTarget(4, 4, HF), new T.WebGLRenderTarget(4, 4, HF)]);
  const fsG = new T.BufferGeometry(); fsG.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const fsS = new T.Scene(), fsQ = new T.Mesh(fsG); fsQ.frustumCulled = false; fsS.add(fsQ); const fsC = new T.Camera();
  const fsm = (u, f) => new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + f });
  const down = fsm({ t: { value: null }, px: { value: new T.Vector2() }, th: { value: 0 } }, 'uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=texture2D(t,v).rgb*4.;if(!(c.r<1e4))c=vec3(0.);c+=texture2D(t,v+px*vec2(1,1)).rgb+texture2D(t,v+px*vec2(-1,1)).rgb+texture2D(t,v+px*vec2(1,-1)).rgb+texture2D(t,v+px*vec2(-1,-1)).rgb;c/=8.;if(!(c.r+c.g+c.b<1e4))c=vec3(0.);if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.55,th*1.6,l);}gl_FragColor=vec4(min(c,vec3(12.)),1.);}');
  const up = fsm({ t: { value: null }, b: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=vec3(0.);c+=texture2D(t,v+px*vec2(1,0)).rgb+texture2D(t,v+px*vec2(-1,0)).rgb+texture2D(t,v+px*vec2(0,1)).rgb+texture2D(t,v+px*vec2(0,-1)).rgb;c=c*.17+(texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+px*vec2(1,-1)).rgb+texture2D(t,v+px*vec2(-1,1)).rgb)*.08;gl_FragColor=vec4(texture2D(b,v).rgb+c*.85,1.);}');
  const comp = fsm({ t: { value: main.texture }, g: { value: null }, uT: U.uTime, uAsp: { value: 1 }, uScope: { value: 0 }, uRip: { value: 0 }, uHit: { value: 0 }, uExp: { value: 1 }, uAir: U.uAir, uFade: { value: 0 }, uDng: { value: 0 }, uVig: { value: 1 }, uC: { value: new T.Vector2(.5, .5) }, uR: { value: .46 } }, `uniform sampler2D t,g;uniform float uT,uAsp,uScope,uRip,uHit,uExp,uAir,uFade,uDng,uR,uVig;uniform vec2 uC;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 u=v,c=v-.5;u+=vec2(sin(v.y*22.+uT*7.),cos(v.x*19.-uT*6.))*.012*uRip;float ab=(.0011+.006*uHit)*dot(c,c)*4.;vec3 s=vec3(texture2D(t,u+c*ab).r,texture2D(t,u).g,texture2D(t,u-c*ab).b);s+=texture2D(g,u).rgb*.42;s*=uExp;s=aces(s*1.18);s=pow(s,vec3(1./2.2));
      float l=dot(s,vec3(.3,.59,.11));s=mix(vec3(l),s,1.1);s=mix(s,s*s*(3.-2.*s),.32);vec2 q=c*vec2(mix(1.,uAsp,.45),1.);s*=1.-smoothstep(.22,.95,length(q)*1.25)*.72*uVig;s=mix(s,s*vec3(1.25,.42,.32)+vec3(.05,0.,0.),clamp(uHit*.6+uDng*smoothstep(.25,.75,length(q)),0.,.75));
      vec2 d=(v-uC)*vec2(uAsp,1.);float r=length(d);float m=smoothstep(uR,uR-.012,r)*(1.-.55*smoothstep(uR*.55,uR,r));s*=mix(1.,m,uScope);s+=(h(v*vec2(913.,717.)+fract(uT))-.5)*.02;s*=1.-uFade;gl_FragColor=vec4(s,1.);}`);
  const pass = (m, rt) => { fsQ.material = m; renderer.setRenderTarget(rt); renderer.render(fsS, fsC); };
  let W = 0, H = 0, scale = 1; const px = new T.Vector2();
  function resize(w, h, q) {
    scale = q; W = Math.max(2, w * q | 0); H = Math.max(2, h * q | 0); renderer.setPixelRatio(1); renderer.setSize(W, H, false); main.setSize(W, H); let a = W, b = H; for (const m of mips) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); m[0].setSize(a, b); m[1].setSize(a, b); }
    cam.aspect = W / H; comp.uniforms.uAsp.value = W / H;
  }

  /* Kameran */
  const orbit = { az: .5, el: .13, d: 80 }, look = { yaw: sub.hd, pitch: 0, zoom: 1 }, cp = V(0, 0, 0), ct = V(0, 0, 0); let follow = null, linger = 0, scopeT = 0, wasLayer = 0, first = true;
  const V_ = { mU: null, mS: null, mitt(u, s) { V_.mU = u; V_.mS = s; }, cam, on, resize, orbit, look, scene, renderer, imp: 0, title: true, get follow() { return follow; }, set follow(t) { follow = t; linger = 0; }, scopeOn: () => scopeT > .5, stats: () => renderer.info.render, puff };
  function camera(dt, real) {
    if (V_.shot) { const q = V_.shot; cam.position.set(...q.p); cam.up.set(0, 1, 0); cam.fov = q.f || 40; cam.near = .5; cam.clearViewOffset(); cam.lookAt(...q.t); cam.updateProjectionMatrix(); comp.uniforms.uScope.value = 0; comp.uniforms.uFade.value = 0; return; }
    const under = -sub.d, port = cam.aspect < 1; scopeT = clamp(scopeT + (sub.scope > .75 && !sub.dead ? 1 : -1) * real * 2.4, 0, 1); const sc = scopeT > .5; comp.uniforms.uScope.value = sc ? 1 : 0; comp.uniforms.uFade.value = scopeT > .02 && scopeT < .98 ? 1 - Math.abs(scopeT - .5) * 2 : 0;
    if (sc) {
      const h = 2.3 + waveAt(sub.x, sub.z) * .25; cam.position.set(sub.x, h, sub.z); cam.rotation.set(look.pitch + Math.sin(U.uTime.value * .7) * .004 * (1 + S.sea), -look.yaw, Math.sin(U.uTime.value * .53) * .012 * S.sea, 'YXZ'); const v = look.zoom > 1.5 ? 9 : 30; cam.fov = port ? 2 * Math.atan(Math.tan(v * Math.PI / 360) / cam.aspect) * 180 / Math.PI : v / .92; cam.near = .5; shift(port, true); boat.visible = false; G.look = look.yaw; G.lookHalf = v * Math.PI / 360; first = true; return;
    }
    G.look = null; boat.visible = true; let tx = sub.x, ty = under + 2, tz = sub.z, hd = sub.hd, D = orbit.d * (port ? 1.28 : 1), el = orbit.el, az = orbit.az, s = 2.2;
    if (V_.title) { az = U.uTime.value * .045 + 2.35; el = .1 + Math.sin(U.uTime.value * .1) * .1; D = port ? 104 : 74; hd = sub.hd; }
    if (follow) { const p = follow; if (p.life <= 0 && !linger) linger = 3.2; if (linger) { linger -= real; if (linger <= 0) { follow = null; linger = 0; } } tx = p.x; ty = -p.d + 1; tz = p.z; hd = p.hd; D = linger ? 90 : 26 * (port ? 1.3 : 1); el = linger ? -.05 : .16; az = az * .4; s = 6; }
    const a = hd + Math.PI + az; if (skar && !follow) for (let i = 0; i < 6 && SEA.depth(tx + Math.sin(a) * Math.cos(el) * D, tz - Math.cos(a) * Math.cos(el) * D) < 7; i++) D *= .74; cp.set(tx + Math.sin(a) * Math.cos(el) * D, ty + Math.sin(el) * D, tz - Math.cos(a) * Math.cos(el) * D);
    const f = first ? 1 : 1 - Math.exp(-real * s); if (first) { cam.position.copy(cp); ct.set(tx, ty, tz); first = false; } cam.position.lerp(cp, f); ct.lerp(px3.set(tx, ty, tz), first ? 1 : 1 - Math.exp(-real * 9));
    const fl = -SEA.depth(cam.position.x, cam.position.z) + 3; if (cam.position.y < fl) cam.position.y = fl; if (cam.position.y > -1.6) cam.position.y = -1.6;
    if (shake > .01) { const k = shake * shake * 1.7 * calm; cam.position.x += (Math.random() - .5) * k; cam.position.y += (Math.random() - .5) * k; cam.position.z += (Math.random() - .5) * k; }
    cam.up.set(0, 1, 0); cam.fov = port ? 62 : 48; cam.near = 1; cam.lookAt(ct); if (shake > .01) cam.rotateZ((Math.random() - .5) * shake * .03 * calm); shift(port);
  }
  function shift(port, sk) { const k = V_.title ? (port ? .12 : 0) : sk && V_.mS != null ? V_.mS : !sk && V_.mU != null ? V_.mU : port ? .13 : .02; if (k) cam.setViewOffset(W, H, 0, H * k, W, H); else cam.clearViewOffset(); cam.updateProjectionMatrix(); } const px3 = V(0, 0, 0);

  let trail = 0, propA = 0;
  function update(dt, real) {
    U.uTime.value += real * .6 + dt * .4; shake *= Math.exp(-real * 2.6); hitPulse *= Math.exp(-real * 1.5); ripple *= Math.exp(-real * 1.6); U.uFlash.value.w *= Math.exp(-real * 4.8); flash.intensity *= Math.exp(-real * 5);
    // Ubåten
    boat.position.set(sub.x, -sub.d, sub.z); boat.rotation.set(sub.pitch, -sub.hd, sub.roll, 'YXZ'); propA += dt * (sub.v * .9 + .0); prop.rotation.z = propA; mast.position.y = 1.2 + sub.scope * 6.6; mast.visible = sub.scope > .02;
    if (V_.imp) { V_.imp = Math.min(1, V_.imp + real * (V_.imp < .12 ? .12 : 2.6)); U.uCrush.value = V_.imp; if (V_.imp < 1) for (let i = 0; i < 6; i++) puff(0, sub.x + rand(-9, 9), -sub.d + rand(-3, 3), sub.z + rand(-9, 9), rand(-14, 14), rand(-6, 14), rand(-14, 14), rand(.6, 3), rand(3, 7)); }
    // Partiklar längs vägen
    trail += dt; if (trail > .07) {
      trail = 0; const bx = sub.x - Math.sin(sub.hd) * 29, bz = sub.z + Math.cos(sub.hd) * 29; if (sub.cav && !sub.dead) for (let i = 0; i < 4; i++) puff(0, bx + rand(-1.6, 1.6), -sub.d + rand(-1.6, 1.6), bz + rand(-1.6, 1.6), rand(-1, 1), 0, rand(-1, 1), rand(.25, .8), rand(1.4, 3));
      if ((sub.hull < 55 || sub.dead) && Math.random() < .6) puff(0, sub.x + rand(-8, 8), -sub.d + 3, sub.z + rand(-8, 8), rand(-1, 1), 2, rand(-1, 1), rand(.3, 1.2), rand(3, 6));
      for (const p of G.torps) for (let i = 0; i < 2; i++) puff(0, p.x - Math.sin(p.hd) * 4 + rand(-.4, .4), -p.d + rand(-.4, .4), p.z + Math.cos(p.hd) * 4 + rand(-.4, .4), rand(-1, 1), 0, rand(-1, 1), rand(.25, .75), rand(1, 2.4));
      for (const c of G.charges) if (c.wet) puff(0, c.x + rand(-.4, .4), -c.d, c.z + rand(-.4, .4), 0, 2, 0, rand(.3, .8), rand(1, 2)); for (const c of G.decoys) for (let i = 0; i < 4; i++) puff(0, c.x + rand(-2, 2), -c.d + rand(-2, 2), c.z + rand(-2, 2), rand(-4, 4), rand(-1, 3), rand(-4, 4), rand(.3, 1.4), rand(2, 4));
      for (const s of G.ships) { if (s.hp > 0 && s.fire > 0 && Math.random() < s.fire + .2) fire(s, 1); if (s.sinkT != null && !s.rest && !s.gone) { if (s.y > -14 && s.sinkT < 26) fire(s, 2); for (let i = 0; i < 5; i++) { const a = rand(-50, 50); puff(0, s.x + Math.sin(s.hd) * a + rand(-6, 6), Math.min(-1, s.y + rand(-4, 6)), s.z - Math.cos(s.hd) * a + rand(-6, 6), rand(-2, 2), 3, rand(-2, 2), rand(.6, 3.2), rand(3, 8)); } } }
      if (G.helo.on && G.helo.y < 26) for (let i = 0; i < 2; i++) { const a = rand(0, 6.28), r = rand(8, 15); puff(1, G.helo.x + Math.cos(a) * r, .4, G.helo.z + Math.sin(a) * r, Math.cos(a) * 9, 1, Math.sin(a) * 9, rand(2, 4), .8, '#9fb2b5'); }
    }
    // Fartyg
    G.ships.forEach((s, i) => {
      const w = s.hp > 0 ? waveAt(s.x, s.z) * .35 : 0; s.obj.visible = !s.gone; s.obj.position.set(s.x, s.y + w, s.z); s.obj.rotation.set(s.pit + (s.hp > 0 ? Math.sin(U.uTime.value * .8 + i) * .006 * (1 + S.sea * 2) : 0), -s.hd, s.roll + (s.hp > 0 ? Math.sin(U.uTime.value * .7 + i * 2) * .016 * (1 + S.sea * 2) : 0), 'YXZ'); s.rd.rotation.y += real * 2.6; for (const p of s.ps) p.rotation.z += dt * s.v * .55; s.li.visible = s.hp > 0 && !s.gone;
      if (!skar) { U.uShip.value[i].set(s.x, s.z, Math.sin(s.hd), -Math.cos(s.hd)); U.uShipB.value[i].set(s.T.len, s.T.beam, s.hp > 0 || s.sinkT < 6 ? s.v / KN : 0, 0); }
    });
    if (skar) { // kölvatten ritas för de sex närmaste
      const L = [...G.ships.filter(s => !s.gone && (s.hp > 0 || s.sinkT < 6)).map(s => ({ x: s.x, z: s.z, hd: s.hd, len: s.T.len, beam: s.T.beam, kn: s.v / KN })), ...skar.movers()].sort((a, b) => Math.hypot(a.x - cam.position.x, a.z - cam.position.z) - Math.hypot(b.x - cam.position.x, b.z - cam.position.z));
      for (let i = 0; i < 6; i++) { const q = L[i]; if (q) { U.uShip.value[i].set(q.x, q.z, Math.sin(q.hd), -Math.cos(q.hd)); U.uShipB.value[i].set(q.len, q.beam, q.kn, 0); } else U.uShipB.value[i].z = 0; }
    }
    // Helikopter
    const h = G.helo; heli.visible = h.on; if (h.on) { heli.position.set(h.x, h.y, h.z); heli.rotation.set(-h.v * .0035, -h.hd, 0, 'YXZ'); rotor.rotation.y += real * 24; const dip = h.dip > .5; cable.visible = dipper.visible = dip; if (dip) { cable.position.set(h.x, h.y - 2, h.z); cable.scale.y = h.y - 2 + h.dip; dipper.position.set(h.x, -h.dip, h.z); } }
    // Torpeder och bomber
    for (const p of G.torps) { let o = torpObj.get(p.id); if (!o) { o = new T.Mesh(p.own ? tOwn : tFoe, partW); o.scale.setScalar(p.own ? 1.25 : 1.35); scene.add(o); torpObj.set(p.id, o); } o.position.set(p.x, -p.d, p.z); o.rotation.set(p.pitch, -p.hd, 0, 'YXZ'); o.live = true; } for (const [k, o] of torpObj) { if (!o.live) { scene.remove(o); torpObj.delete(k); } o.live = false; }
    while (chObj.length < G.charges.length) { const m = new T.Mesh(chG, chM); scene.add(m); chObj.push(m); } chObj.forEach((m, i) => { const c = G.charges[i]; m.visible = !!(c && c.wet); if (m.visible) { m.position.set(c.x, -c.d, c.z); m.rotation.set(Math.sin(i + U.uTime.value * 3) * .3, 0, Math.cos(i * 2 + U.uTime.value * 2) * .3); } });
    // Sonarvågor och bubblor från explosioner
    pings.forEach((p, i) => { if (p.r > 0) { p.r += dt * 750; p.s = Math.max(0, 1 - p.r / 3600); if (p.r > 3600) p.r = -1; } const u = U.uPing.value[i]; if (p.r > 0) u.set(p.x, p.y, p.z, p.r); else u.w = -1; U.uPingS.value[i] = p.r > 0 ? p.s * .8 : 0; const m = shells[i]; m.visible = p.r > 0; if (m.visible) { m.position.set(p.x, p.y, p.z); m.scale.setScalar(p.r); m.material.uniforms.uA.value = p.s; } });
    for (const b of bursts) { if (b.t > 1.2) { b.m.visible = false; continue; } b.t += dt + .0001; const k = b.t / 1.2; b.m.visible = k < 1; b.m.scale.setScalar(b.s * (.4 + 2.2 * (1 - Math.exp(-k * 5))) * (1 + .12 * Math.sin(k * 18))); b.m.material.uniforms.uA.value = Math.max(0, 1 - k) ** 1.4; }
    camera(dt, real); stepParts(Math.max(dt, real * .25));
    const cy = cam.position.y, air = cy > 0 ? 1 : 0; U.uAir.value = air; U.uCam.value.copy(cam.position); U.uBoat.value.set(sub.x, -sub.d, sub.z); sky.position.copy(cam.position); surface.position.set(cam.position.x, 0, cam.position.z); surface.visible = air || cy > -330;
    if (skar) { hemi.color.set(air ? (S.night > .6 ? '#8ea3c4' : '#a9a7bd') : tone[2]); hemi.groundColor.set(air ? '#3b3733' : '#0b1d1b'); key.color.set(air ? (S.night > .6 ? '#c9d8f2' : '#ffd2ac') : '#dff5ea'); skar.update(dt, real, cam, !!air); for (const o of chunks.values()) o.visible = !air; }
    layers.forEach((m, i) => { m.position.x = Math.round(cam.position.x / 30) * 30; m.position.z = Math.round(cam.position.z / 30) * 30; m.visible = !air; const L = S.layers[i].z, side = -cy > L ? 1 : -1; if (m.side && m.side !== side && !V_.title) { ripple = 1; } m.side = side; });
    hemi.intensity = air ? lerp(1.1, .42, S.night) : 1.15; key.intensity = air ? lerp(1.5, .55, S.night) : 1.7; key.position.copy(air ? px3.copy(U.uSun.value).multiplyScalar(100) : px3.set(-40, 100, -60)); if (beacon) beacon.material.opacity = air ? Math.max(0, Math.sin(U.uTime.value * 1.1)) ** 18 : 0;
    comp.uniforms.uRip.value = ripple; comp.uniforms.uHit.value = Math.min(1, hitPulse); comp.uniforms.uDng.value = V_.danger || 0; const ex = air ? lerp(.62, 2.1, S.night) : .96 + clamp(-cy / 150, 0, 1) * 1.4; comp.uniforms.uExp.value = lerp(comp.uniforms.uExp.value, ex, 1 - Math.exp(-real * 2.5));
    snowPts.material.uniforms.uPx.value = H / (2 * Math.tan(cam.fov * Math.PI / 360)); key.target.position.set(0, 0, 0); stepChunks(false);
  }
  const partW = std({ vertexColors: true, roughness: .4, metalness: .35 }, 1);
  function fire(s, n) { const off = s.hitX != null ? 0 : 0; for (let i = 0; i < n; i++) { const a = rand(-18, 18), x = s.x + Math.sin(s.hd) * a, z = s.z - Math.cos(s.hd) * a; puff(2, x + rand(-3, 3), s.y + rand(7, 13), z + rand(-3, 3), rand(-1, 1), rand(4, 9), rand(-1, 1), rand(4, 10), rand(.5, 1.2), Math.random() < .5 ? '#ff7a26' : '#ffb347'); if (Math.random() < .7) puff(1, x, s.y + 16, z, rand(1, 4), rand(5, 10), rand(-2, 2), rand(12, 24), rand(4, 8), '#1b1c1d'); } }
  function render(sc = scene, cm = cam) {
    renderer.info.reset(); renderer.setRenderTarget(main); renderer.clear(); renderer.render(sc, cm);
    let src = main; const w0 = W, h0 = H; mips.forEach((m, i) => { down.uniforms.t.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height); down.uniforms.th.value = i ? 0 : .42; pass(down, m[0]); src = m[0]; });
    let lo = mips[4][0]; for (let i = 3; i >= 0; i--) { up.uniforms.t.value = lo.texture; up.uniforms.b.value = mips[i][0].texture; up.uniforms.px.value.set(1.2 / lo.width, 1.2 / lo.height); pass(up, mips[i][1]); lo = mips[i][1]; }
    comp.uniforms.g.value = lo.texture; pass(comp, null);
  }
  // Skärmläge för en punkt i världen
  const pv = V(0, 0, 0); V_.project = (x, y, z) => { pv.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); const front = pv.z < 0; pv.applyMatrix4(cam.projectionMatrix); return { x: (pv.x * .5 + .5), y: (-pv.y * .5 + .5), front }; };
  V_.update = update; V_.render = render; V_.warm = () => { camera(0, 0); stepChunks(true); const vis = []; scene.traverse(o => { if (!o.visible) { vis.push(o); o.visible = true; } }); renderer.compile(scene, cam); vis.forEach(o => { o.visible = false; }); }; V_.circle = (x, y, r) => { comp.uniforms.uC.value.set(x, 1 - y); comp.uniforms.uR.value = r; };
  // Verktygslådan som landstigningens bild lånar
  V_.kit = { U, LIB, WAVE, shader, std, glow, waveAt, puff, stepParts, pg, pMat, sky, surface, comp, snowPts, rand, calm, tone, size: () => [W, H], get kvot() { return scale; } };
  V_.dispose = () => { scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); }); main.dispose(); mips.flat().forEach(m => m.dispose()); renderer.renderLists.dispose(); renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) { } };
  return V_;
}
