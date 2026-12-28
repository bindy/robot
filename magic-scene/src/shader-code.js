// Trusted shader sources. Scene data is passed only as validated uniforms.
const ShaderCode = (() => {
  const vertex = `attribute vec2 pos;
 void main(){gl_Position=vec4(pos,0.,1.);}`;
  const common = `
 precision highp float;
 uniform vec2 res;
 uniform float time, frequency, warp, shine, grain, seed;
 uniform int octaves;
 uniform vec3 c0, c1, c2, c3, pointer;
 const float TAU=6.283185307;
 mat2 turn(float a){ float c=cos(a),s=sin(a);return mat2(c,-s,s,c); }
 float hash(vec2 p){
   vec3 p3 = fract(vec3(p.xyx)*.1031);
   p3 += dot(p3,p3.yzx+33.33);
   return fract((p3.x+p3.y)*p3.z);
 }
 float noise(vec2 p){
   vec2 i=floor(p), f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
              mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 float fbm(vec2 p){
   float s=0., w=.55;
   for(int i=0;i<6;i++){
     if(i>=octaves)break;
     s+=w*(noise(p)-.5);
     p=mat2(1.6,-1.2,1.2,1.6)*p+13.23;w*=.49;
   }
   return s;
 }
 float gauss(float x){ return exp(-x*x); }
 vec3 palette(float x){
   return mix(mix(c0,c1,smoothstep(.0,.43,x)),mix(c2,c3,smoothstep(.69,1.,x)),smoothstep(.39,.72,x));
 }
 `;
  const effects = {
    liquidMetal: `
 // Fold an environment map around the normal of a flowing height field.
 float heightField(vec2 p,float t){
   vec2 v=p;
   for(int i=0;i<6;i++){
     if(i>=octaves)break;
     float f=float(i)+1.;
     v+=warp*1.18/f*sin(v.yx*(1.+.24*f)+vec2(1.2,-.82)*t+f*vec2(3.52,1.2));
     v=turn(.32)*v;
   }
   return sin(v.x+v.y*.4+t*.36)+.7*cos(v.y*1.28-v.x*.4-t*.41)+.13*sin(v.x*2.7+v.y*1.8+t);
 }
 vec3 material(vec2 p,float t){
   vec2 q=turn(.58)*p*frequency + vec2(1.7,2.1);
   float h=heightField(q,t);
   vec2 slope=vec2(heightField(q+vec2(.005,0),t)-h,heightField(q+vec2(0,.005),t)-h)/.005;
   vec3 n=normalize(vec3(-.61*slope,1.));
   vec3 r=reflect(vec3(0.,0.,-1.),n);
   float l=dot(r,normalize(vec3(.3,.9,.45)));
   float f=1.-n.z;
   float stripe=l+.12*sin(r.x*4.+t)+.1*h;
   float v=.14+.25*r.x+.16*sin(r.y*4.+.8)+.32*f;
   v+=.61*gauss((stripe-.44)*3.3)+.58*gauss((stripe+.71)*7.);
   v-=.18*gauss((stripe-.15)*8.);
   vec3 col=palette(mix(.42+.18*h,v,shine));
   col=mix(col,c3,shine*(.88*gauss((stripe-.48)*18.)+.62*gauss((stripe+.71)*42.)));
   float edge=stripe+.13*sin(5.*r.z+t*.7);
   col=mix(col,col*.26,shine*(smoothstep(-.16,-.142,edge)-smoothstep(-.142,-.06,edge)));
   col=mix(col,c3,.88*shine*(gauss((edge+.167)*74.)+.82*gauss((edge-.77)*28.)));
   col+=shine*(c2*.28*gauss((stripe+.62)*60.)+c3*.5*pow(max(0.,l),24.)+c2*.24*f*f);
   return col*(.85+.15*cos(h*2.+p.y));
 }`,
    fluidGradient: `
 vec3 material(vec2 p,float t){
   vec2 q=turn(-.7)*p*frequency;
   vec2 w=vec2(fbm(q*.86+t*.29),fbm(q*.95+8.5-t*.25));
   q+=warp*(w*2.+vec2(sin(q.y*1.7+t),cos(q.x*1.1-t))*.85);
   float m=.54+.23*sin(q.x*1.6+t*.75)+.24*cos(q.y*1.9-t*.81)+.19*sin(q.x+q.y*1.24-t*.43);
   vec3 col=palette(m);
   col=mix(col,c2,.32*gauss(2.2*length(q-vec2(1.2,-.4))));
   return col+c3*shine*.3*gauss(6.*(m-.66));
 }`,
    silk: `
 vec3 material(vec2 p,float t){
   vec2 q=turn(.92)*p*frequency;
   float w=fbm(q*.74+vec2(-t*.4,t*.07));
   float s=q.y+warp*(.57*sin(1.6*q.x+t+.84*q.y)+.34*sin(q.x*2.7-q.y*1.3-t*.65)+.3*w);
   float a=s*7.5+t*.55+.85*sin(s*3.1-t*.37+q.x*.65);
   float fold=.5+.5*sin(a+1.08*sin(a+.33*cos(q.x)));
   float broad=.5+.5*sin(s*2.8+q.x*.84+t*.52);
   float spec=pow(fold,4.)*(.45+.55*broad);
   float l=.1+(.29+.18*broad)*fold+.24*broad+.39*spec*shine;
   vec3 col=palette(l);
   float thread=.5+.5*sin(s*385.+w*12.);
   col*=.94+.06*thread;
   col+=c3*shine*.48*pow(fold,26.)*(.21+.79*broad);
   return col*(.74+.26*cos(1.9*q.x+t*.35));
 }`,
    starTunnel: `
 vec3 material(vec2 p,float t){
   p-=warp*vec2(.14*sin(.47*t),.12*cos(.42*t));
   float r=max(.0002,length(p)), ang=atan(p.y,p.x)/TAU+.5;
   ang+=warp*(r*.19+.035*sin(5.*r-t))+.002*t;
   float d=log(r);
   vec3 col=c0;
   float haze=(.5+fbm(p*2.8+t*.15))*(.5+.5*sin(TAU*ang*3.+d*2.+t*.45));
   col+=mix(c1,c2,haze)*(.16+.4*haze)*exp(-r*2.6);
   for(int i=0;i<6;i++){
     if(i>=octaves)break;
     float k=float(i);
     float count=floor(frequency*49.+23.*k);
     float lane=ang*count;
     vec2 idx=vec2(mod(floor(lane),count),k+seed*100.);
     float h=hash(idx), v=hash(idx+5.);
     float along=fract(d*(1.2+.4*v)-t*(1.3+.18*k)+h*25.)-.5;
     float crossLane=fract(lane)-.18-.64*v;
     float streak=gauss(crossLane/(.038+.031*k))*exp(-abs(along)*mix(80.,10.,h*h));
     streak+=gauss(crossLane*3.)*.15*exp(-abs(along)*7.);
     vec3 hue=mix(c1,c2,h);
     col+=streak*mix(hue,c3,smoothstep(.7,1.,v))*(.3+2.5*shine)*smoothstep(.035,.42,r);
   }
   col+=c2*.26*exp(-r*8.)+c3*.95*exp(-r*42.);
   return col;
 }`,
    energyVortex: `
 vec3 material(vec2 p,float t){
   vec2 q=turn(.45)*p*frequency;
   q.y*=1.21;
   float r=max(length(q),.001);
   vec2 dir=q/r;
   float a=atan(q.y,q.x);
   float theta=t*1.25+log(r)*2.8+warp*sin(3.*r+t*.55);
   vec2 swirl=turn(theta)*dir;
   float gas=fbm(swirl*4.8+vec2(r*.8,t*.24)+seed);
   float curl=fbm(turn(theta+warp*gas*.68)*dir*10.+vec2(2.*r,t*.47));
   float horizon=.34+.013*sin(a*3.+t)+.024*gas;
   float u=(r-horizon);
   float arms=.46+.54*sin(3.*(a-theta+warp*gas)+.4*sin(5.*(a-theta))+.4*t);
   float flames=.36+.42*arms+.68*gas+.66*curl;
   float heat=exp(-max(0.,u)*1.65)*(.46+flames)+.31*gauss(u*9.);
   float core=smoothstep(-.022,.032,u);
   vec3 col=mix(c0*.24,palette(heat),core);
   col+=c3*shine*(.91*gauss(u*55.)+.32*gauss(u*10.));
   col+=c2*shine*.39*gauss(q.y*30.)*exp(-abs(q.x)*1.6)*core;
   float sparks=hash(floor(swirl*175.+r*80.));
   return col+smoothstep(.994,1.,sparks)*c3*exp(-r*2.)*core;
 }`,
  };
  const main = `
 void main(){
   vec2 uv=gl_FragCoord.xy/res;
   vec2 aspect=res/min(res.x,res.y);
   vec2 p=(uv-.5)*aspect;
   vec2 delta=(uv-pointer.xy)*aspect;
   float fall=pointer.z*exp(-dot(delta,delta)*13.);
   p+=fall*(turn(1.1)*delta*.75+vec2(.012,.022));
   vec3 col=material(p,time+seed*6.);
   col+=fall*.065*c3;
   col+=(hash(gl_FragCoord.xy)-.5)*grain;
   gl_FragColor=vec4(col,1.);
 }`;
  return { vertex, fragment: (key) => common + effects[key] + main };
})();
