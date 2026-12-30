// Shader inputs are art-directed in display space and converted to linear for bloom.
export const clipVertex = /* glsl */ `
  varying vec2 vUv;
  void main(){ vUv=uv; gl_Position=vec4(position.xy*2., 1., 1.); }
`;
export const surfaceVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vN, vP;
  void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    vUv=uv; vN=normalMatrix*normal; vP=p.xyz;
    gl_Position=projectionMatrix*p;
  }
`;
export const common = /* glsl */ `
  varying vec2 vUv;
  uniform float time, aspect, transition, gold, opacity;
  uniform vec3 tint, accent;
  uniform vec2 center;
  vec3 linearize(vec3 c){return pow(max(c,vec3(0.)),vec3(2.2));}
  float hash(vec2 p) {
    vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
    a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
  }
  float noise(vec2 p) {
    vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  float fbm(vec2 p){
    float f=0., a=.53;
    for(int i=0;i<5;i++){ f+=noise(p)*a; a*=.49; p=mat2(1.6,1.28,-1.28,1.6)*p+4.3; }
    return f;
  }
`;

export const atmosphere =
  common +
  /* glsl */ `
  uniform float travel;
  void main(){
    vec2 p=(vUv-center)*vec2(aspect,1.);
    float t=time*.035, r=length(p);
    float layer=fbm(p*3.7+t);
    float cloud=fbm(p*5.+layer*3.-t);
    float band=abs(p.y-.34*p.x+.22*(cloud-.5));
    vec3 hue=mix(accent,tint,smoothstep(-.23,.3,p.x+.24*layer));
    vec3 color=vec3(.012,.019,.055);
    color+=hue*(.17+.5*cloud*cloud)*exp(-r*2.9);
    color+=hue*(.55*cloud+.1)*exp(-band*12.)*exp(-r*.95);
    color+=mix(vec3(.08,.075,.27),tint*.15,gold)*exp(-length(p-vec2(.2,.32))*3.);
    color+=hue*.18*exp(-abs(r-.31)*13.);
    color+=vec3(.32,.41,.6)*exp(-r*12.);
    color*=1.-.6*smoothstep(.35,1.05,r);
    // Soft, drifting veils pass behind the sculpture. Preserve a quiet field
    // on the reading side and dissolve the entire look before the gallery.
    if(travel<1.97){
      vec3 pine=vec3(.028,.126,.136);
      vec3 sea=vec3(.12,.42,.395);
      vec3 mist=mix(pine,sea,exp(-r*1.62)*(.78+.5*layer));
      mist+=vec3(.08,.16,.14)*cloud*exp(-r*.85);
      mist+=vec3(.33,.25,.14)*exp(-length(p-vec2(-.19,.15))*4.3);
      float veil=p.y+.16-.28*p.x-.10*sin(3.7*p.x-.55+t*1.2)-.08*(layer-.5);
      float feather=exp(-abs(veil)*9.);
      float glow=exp(-abs(veil+.055*cos(p.x*4.6+t)-.04)*26.);
      float edge=exp(-abs(veil-.032*sin(p.x*6.-t))*88.);
      vec3 silk=mix(vec3(.42,.80,.69),vec3(.98,.71,.47),smoothstep(-.74,.08,p.x));
      mist+=silk*(.23*feather+.085*glow+.075*edge)*(.36+.64*cloud);
      mist+=vec3(.2,.38,.32)*exp(-abs(p.y+.29+.1*sin(p.x*3.6+t))*11.)*.29;
      mist+=vec3(.095,.14,.105)*exp(-abs(r-.32)*13.);
      // Keep the luminous cloud clear of the heading and practice description.
      float reading=aspect<=.91 ? smoothstep(.53,.72,vUv.y) : smoothstep(.18,.59,vUv.x);
      float copy=smoothstep(.36,.56,vUv.y);
      reading*=mix(1.,copy,smoothstep(.3,.76,travel));
      mist=mix(pine,mist,.29+.71*reading);
      mist=mix(pine,mist,1.-.51*smoothstep(.85,1.,vUv.y));
      color=mix(mist,color,transition);
    }
    color+=.026*(hash(gl_FragCoord.xy)-.5);
    gl_FragColor=vec4(linearize(color),1.);
  }
`;

export const particleVertex = /* glsl */ `
  attribute vec4 seed;
  uniform float time, aspect, transition, gold, burst, ratio, travel, layer;
  uniform vec3 tint, accent;
  uniform vec2 center;
  varying vec3 hue;
  varying float lum;
  void main(){
    float t=time*.135;
    float x=seed.x, y=seed.y, z=seed.z, w=seed.w;
    float phase=x*6.2831853;
    float a=t+phase;
    vec3 p;
    if(layer<.5){
      // A stratified star volume, advancing as the camera crosses each chapter.
      p=vec3((x-.5)*32.,(y-.5)*20., mod(z*24.+travel*1.3,24.)-17.);
      hue=mix(vec3(.99,.86,.64),mix(vec3(.6,.75,1.),tint,.35),smoothstep(1.,1.88,travel));
      lum=(.18+.8*pow(w,5.))*(.8+.2*sin(t*6.+phase*12.));
    }else{
      // A sheared toroidal flow contracts into an ascending double helix.
      float u=fract(x+t*.042)-.5;
      float f=u*12.;
      float field=sin(2.*f+1.8*t+.5*sin(f*4.));
      float b=y*6.283+t*.8;
      float s=pow(z,3.)*1.35+.045;
      float k=f*.88+t+sin(b)*.42;
      float width=.52+.33*sin(f*1.8+t)+.09*field;
      float spiral=b+f*.72+.46*field;
      float path=f*.33+.32*sin(f*1.21-t);
      p=vec3(f, path+width*sin(spiral)+s*cos(k*4.+b),
             width*1.85*cos(spiral)+s*sin(k*3.)+.35*field);
      float drift=.28*f-1.23+.77*sin(.48*f-.55+.31*t);
      p.y=mix(drift+(.22+1.3*z*z)*sin(spiral+k),p.y,transition);
      p.xy+=(center-.5)*vec2(aspect,1.)*7.68;
      float spin=f*1.65+t+2.5*y+.58*field;
      float radius=2.03+.68*sin(f*2.+t)+.6*s;
      vec3 helix=vec3(radius*sin(spin),f*.87+.62*sin(b)+.36*field+s*.4,radius*cos(spin));
      p=mix(p,helix,transition);
      float angle=phase+t*.6;
      float ring=1.85+.34*sin(angle*5.+t)+.28*sin(b*2.+angle*3.)+s*.38;
      vec3 cloud=vec3(cos(angle)*ring,sin(angle)*ring,.78*cos(b+angle*2.));
      cloud+=burst*(vec3(sin(b)*cos(a),sin(b)*sin(a),cos(b))*(1.+4.*z));
      p=mix(p,cloud,gold);
      float warm=smoothstep(-1.1,1.1,mix(f+.8*cos(b),sin(spin)*1.3,transition)+.4*field);
      hue=mix(accent,tint,clamp(warm+.23*(y-.5),0.,1.));
      hue=mix(hue,vec3(1.),.52*pow(w,5.));
      lum=(.38+.65*w)*(.73+.27*sin(t*8.+y*37.))*(1.-smoothstep(4.,6.,abs(f))*(1.-gold));
      if(layer>1.5){p.z+=3.; lum*=.65;}
    }
    vec4 pos=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*pos;
    float diameter=(.68+2.5*pow(w,5.)+6.*pow(w,80.))*ratio*9./max(.1,-pos.z);
    gl_PointSize=clamp(diameter,2.4,12.*ratio);
    // Share the energy of subpixel particles across neighbouring pixels.
    lum*=min(1.,pow(diameter/gl_PointSize,2.));
  }
`;
export const particleFragment = /* glsl */ `
  varying vec3 hue; varying float lum;
  uniform float opacity;
  void main(){
    vec2 q=gl_PointCoord-.5;
    float d=dot(q,q);
    float light=(exp(-d*19.)+.21*exp(-d*5.))*(1.-smoothstep(.16,.25,d));
    gl_FragColor=vec4(hue*hue*lum*opacity*light,1.);
  }
`;

export const glass =
  common +
  /* glsl */ `
  varying vec3 vN, vP;
  uniform sampler2D env;
  uniform vec2 resolution;
  uniform float metal, lines;
  // Strip lights and spectral highlights in a virtual dark studio.
  vec3 studio(vec3 n){
    float a=n.y+.29*sin(n.x*4.+n.z*2.+time*.16);
    float e=abs(a-.49), f=abs(a+.54);
    vec3 c=mix(accent,tint,.5+.5*n.x)*(.1+.45*pow(abs(n.y),3.));
    c+=vec3(.8,.9,1.)*(.72*exp(-e*24.)+1.3*exp(-e*124.));
    c+=accent*(.62*exp(-f*12.)+1.1*exp(-f*75.));
    c+=tint*1.25*exp(-abs(n.x+.48+.23*n.y)*58.);
    c+=vec3(1.,.81,.65)*1.5*exp(-abs(n.z-.7-.1*n.x)*90.);
    c+=vec3(.82,.88,1.)*.42*smoothstep(.83,.94,n.x);
    return c;
  }
  void main(){
    vec3 I=normalize(vP);
    vec3 N=normalize(vN);
    if(!gl_FrontFacing)N=-N;
    float fr=pow(max(0.,1.-abs(dot(I,N))),2.7);
    vec3 R=reflect(I,N);
    vec3 T=refract(I,N,.68);
    vec2 uv=gl_FragCoord.xy/resolution;
    vec2 offset=(T.xy-I.xy)*vec2(1./aspect,1.)*.31;
    vec3 bg=vec3(textureLod(env,uv+offset*1.12,2.).r,textureLod(env,uv+offset,2.).g,textureLod(env,uv+offset*.87,2.).b);
    vec3 through=pow(max(bg,vec3(.0001)),vec3(.4545));
    vec3 spectrum=.5+.5*cos(vec3(0.,2.,4.)+12.*R.y+4.*R.x+time*.5);
    vec3 reflection=studio(R);
    vec3 color=mix(through*.83+studio(-T)*.36,reflection,.23+.72*metal);
    color+=reflection*(.3+.6*fr)+fr*(.45+.53*spectrum);
    color+=spectrum*.16*pow(max(0.,1.-abs(N.z)),.7);
    // Blend subpixel highlights into the studio light on fine engravings and wires.
    float footprint=length(fwidth(N));
    color=mix(color,.27+.55*mix(tint,accent,.5),smoothstep(.15,.93,footprint)*.85);
    float cuts=smoothstep(.82,.98,sin(vUv.x*628.32));
    color+=lines*cuts*(1.-smoothstep(.001,.005,fwidth(vUv.x)))*(.15+.62*pow(abs(R.z),5.));
    gl_FragColor=vec4(linearize(color),opacity);
  }
`;

export const panel =
  common +
  /* glsl */ `
  uniform sampler2D art, label, env;
  uniform vec2 resolution;
  uniform float focus, hover, zoom;
  varying vec3 vN, vP;
  void main(){
    vec2 uv=vUv;
    vec2 q=abs(uv-.5)*vec2(1.65,1.)-vec2(.77,.445);
    float dist=length(max(q,0.))+min(max(q.x,q.y),0.)-.055;
    if(dist>0.)discard;
    vec2 lens=uv-.5;
    float edge=exp(dist*44.);
    vec2 ref=uv-.042*lens*edge;
    ref+=vec2(.019*sin(.24*time),.01*cos(.32*time))+.013*normalize(vP).xy;
    ref=.5+(ref-.5)*(.91-.1*hover-.07*zoom);
    // Local ripples in the water and very slow drift in the clouds.
    float wave=sin(uv.y*197.+time*1.9+sin(uv.x*28.+time*.4));
    ref.x+=.0026*wave*(1.-smoothstep(.16,.38,uv.y));
    ref.y+=.006*sin(ref.x*6.+time*.38);
    vec3 scene=texture2D(art,ref).rgb;
    float gloss=pow(max(0.,sin(uv.x*4.+uv.y*1.7+vN.x*3.+.27*time)),8.);
    vec3 back=textureLod(env,gl_FragCoord.xy/resolution+lens*.024,2.25).rgb;
    vec3 color=scene*(.84+.16*focus+.15*hover);
    color*=.54+.46*smoothstep(.06,.38,length(lens*vec2(.68,1.)));
    color+=pow(max(back,vec3(.0)),vec3(.5))*.27;
    color+=vec3(.75,.85,1.)*(gloss*.12+.22*edge);
    color+=tint*.32*edge;
    color+=vec3(.8,.94,1.)*(.36+.45*gloss)*exp(-abs(dist+.003)*520.);
    color+=vec3(.72,.88,1.)*.32*exp(-abs(dist+.012)*450.);
    color=mix(color,vec3(1.015),texture2D(label,vec2(.5+lens.x*(aspect<.91?1.:1.84/1.65),uv.y)).a*(1.-zoom));
    gl_FragColor=vec4(linearize(color),opacity);
  }
`;
