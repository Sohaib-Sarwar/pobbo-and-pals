// Shaders for the live rig. Positions are in the character's own units (floor = 0), so every feature stays razor sharp at any size.
export const VERTEX = /* glsl */ `
uniform vec3 uHead; uniform float uBodyTurn, uSq, uRoll, uDangle, uRot, uCurl; uniform vec2 uNeck, uPivot; uniform vec4 uBump;
#ifdef ARM
varying vec3 vArm; uniform float uGirth; uniform vec2 uS, uS0, uH0, uElbow; uniform vec4 uArm; // uArm: shoulder angle, elbow bend, foreshortening, wrist drag
float armAngle(float u){ return uArm.x+uArm.y*smoothstep(uElbow.x-uElbow.y, uElbow.x+uElbow.y, u)+uArm.w*smoothstep(0.62,1.0,u); }
#endif
varying vec2 vUv, vP, vD; varying float vU;
vec2 spin(vec2 p, float a){ float c=cos(a), s=sin(a); return vec2(p.x*c-p.y*s, p.x*s+p.y*c); }
vec3 bend(vec3 p){
  float h = smoothstep(uNeck.x-uNeck.y, uNeck.x+uNeck.y, p.y); vec3 q = p-vec3(0.0,uNeck.x,0.0);
  q.xy = spin(q.xy, -uHead.z*h); float t = uBodyTurn+uHead.y*h, n = uHead.x*h;
  q.x = q.x*mix(1.0,cos(t),0.6)+q.z*sin(t); q.y = q.y*mix(1.0,cos(n),0.6)-q.z*sin(n)+uNeck.x;
  q.x *= 1.0-uSq*0.55; q.y *= 1.0+uSq; q.x += uRoll*q.y; return q;
}
void main(){
  vUv = uv; vP = position.xy; vU = 1.0; vec3 p = position;
  #ifdef FACE
    vec2 m = (p.xy-uBump.xy)/uBump.z; p.z += uBump.w*exp(-dot(m,m)*1.6);
    #ifdef HAT
      float w = smoothstep(0.64,0.76,p.x)*smoothstep(2.12,1.75,p.y); p.xy = vec2(0.74,2.08)+spin(p.xy-vec2(0.74,2.08), uDangle*w);
    #endif
    p = bend(p);
  #endif
  #ifdef SWING
    vec2 r = p.xy-uPivot; p.xy = uPivot+spin(r, uRot+uCurl*length(r)); p = bend(p);
  #endif
  #ifdef ARM
    float L = distance(uS0,uH0); vec2 ax = (uH0-uS0)/L, d = p.xy-uS0; float u = dot(d,ax)/L, v = dot(d,vec2(-ax.y,ax.x)), k = clamp(u,0.0,1.0); vU = u;
    vec2 c = uS; for(int i=0;i<14;i++){ float a = armAngle((float(i)+0.5)/14.0*k); c += vec2(sin(a),-cos(a))*k*L*uArm.z/14.0; }
    vArm.x = v/uGirth; float a = armAngle(k), turn = (armAngle(k+0.01)-armAngle(k-0.01))/(0.02*L*uArm.z), fold = max(turn*v,0.0)/0.82; v /= pow(1.0+pow(fold,4.0),0.25);  // the inside of the elbow squashes instead of folding over
    vec2 tg = vec2(sin(a),-cos(a)); p.xy = c+tg*(u-k)*L*mix(uArm.z,1.0,0.6)+vec2(-tg.y,tg.x)*v; vArm.y = dot(vec2(-tg.y,tg.x),vec2(0.28,0.96)); vArm.z = dot(vec2(-ax.y,ax.x),vec2(0.28,0.96)); p.z = 0.3+p.z*0.5;
  #endif
  vD = p.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0);
}`;

export const FRAGMENT = /* glsl */ `
uniform sampler2D map; uniform float uPerUnit; varying vec2 vUv, vP, vD; varying float vU;
uniform vec4 uFrom, uTo; uniform float uSweep, uTime;
#ifdef ARM
varying vec3 vArm; uniform float uAway; uniform vec2 uIn; // uIn: how far the arm is folded in front, and how much its root melts into the fur
#endif
float lum(vec3 c){ return dot(c, vec3(0.3,0.59,0.11)); }

float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
#ifdef SKIN
// Repaints only the green skin; the cream belly and every highlight and shadow stay.
vec3 paint(vec3 c, vec4 to){
  vec3 ink = to.rgb; if(to.a>1.5) ink = mix(vec3(0.64), 0.5+0.5*cos(6.2832*(vP.y*0.62+vP.x*0.12-uTime*0.12+vec3(0.0,0.33,0.67))), 0.62);
  float m = 1.0, k = lum(c)/0.585;
  #ifdef FACE
    m = smoothstep(0.80,1.10,length((vP-vec2(0.0,0.708))/vec2(0.285,0.300)));
  #endif
  vec3 o = ink*mix(k,1.0,0.12); o = k>1.0 ? mix(o, vec3(1.0), min((k-1.0)*0.45,0.5)) : o; return mix(c, clamp(o,0.0,1.0), m*step(0.5,to.a));
}
vec3 skin(vec3 c){
  float f = distance(vP,vec2(0.0,0.75))/1.75+(noise(vP*9.0)-0.5)*0.16, e = uSweep*1.35-0.1, k = 1.0-smoothstep(e-0.07,e+0.02,f);
  if(uSweep>=1.0) k = 1.0; return mix(paint(c,uFrom),paint(c,uTo),k)+vec3(0.20)*exp(-pow((f-e)/0.045,2.0))*step(uSweep,0.999);
}
#endif

#ifdef FACE
uniform vec4 uEyeL,uEyeR,uLidL,uLidR,uGazeL,uGazeR,uBrow,uBrowPose,uNose,uMouth,uCheek,uArmA,uArmB,uArmC; uniform float uBlush,uBrowX; uniform vec2 uTuck; uniform vec4 uTrim; uniform vec2 uMouthAt,uMouthMore,uArmOver;
uniform vec3 uIris0,uIris1,uIris2,uBrowTone,uNoseTone,uLine,uCheekTone;
float px;
void eye(inout vec3 col, vec4 e, vec4 l, vec4 g, float hair){
  vec2 q = (vP-e.xy)/e.zw; float r = length(q); if(r>1.9) return; float aa = px/e.w*1.1;
  col *= 1.0-vec3(0.07,0.10,0.11)*exp(-pow((r-1.02)/0.13,2.0)); if(r<1.0) col *= 1.0+0.07*q.y;                              // socket and lid volume
  float arc = sqrt(max(1.0-q.x*q.x,0.0)), up = l.x*arc+l.z*q.x*arc, lo = min(l.y*arc,up), rag = hair*0.10;
  float gap = min(up-q.y, q.y-lo)+rag*0.6, inside = min(gap,(1.0-r)*1.2);
  float nz = sqrt(max(1.0-r*r,0.0)); vec3 ball = mix(vec3(0.66,0.63,0.63), vec3(0.985,0.972,0.950), smoothstep(0.05,0.66,nz));
  vec2 i = q-g.xy*vec2(0.30,0.28); float ir = length(i)/0.80, ia = aa/0.80;
  float a = atan(i.y,i.x), fibre = 0.5+0.5*sin(a*34.0+sin(a*11.0)*2.2);
  vec3 iris = mix(uIris1,uIris2, smoothstep(0.25,-0.80,i.y+0.10*i.x)*0.85); iris *= 0.90+0.16*fibre*smoothstep(0.35,0.8,ir); iris = mix(iris,uIris0, smoothstep(0.72,1.0,ir)*0.95);
  float pr = 0.62*g.z; iris = mix(iris, vec3(0.045,0.025,0.025), 1.0-smoothstep(pr-ia*1.4-0.03,pr+ia*1.4+0.03,ir));
  ball = mix(ball, iris, 1.0-smoothstep(1.0-ia*1.5-0.02,1.0+ia*1.5+0.02,ir)); ball += vec3(0.10,0.12,0.15)*smoothstep(0.55,0.95,ir)*smoothstep(1.0,0.8,ir)*smoothstep(-0.2,0.7,i.x);
  ball *= 1.0-0.46*smoothstep(0.50,0.0,up-q.y)*smoothstep(-0.2,0.3,up); ball *= 0.80+0.20*smoothstep(1.02,0.78,r);
  vec2 cq = q-vec2(0.27,0.34)-g.xy*0.12; float big = 1.0+0.25*g.w, c1 = length(cq/vec2(0.20,0.22)/big), ca = aa/0.19;
  ball = mix(ball, vec3(1.0), 1.0-smoothstep(1.0-ca-0.06,1.0+ca+0.06,c1)); float c2 = length(q-vec2(-0.30,-0.34)-g.xy*0.12)/(0.095*(1.0+g.w)); ball = mix(ball, vec3(1.0), (0.55+0.45*g.w)*(1.0-smoothstep(0.6,1.25,c2)));
  float c3 = length(q-vec2(-0.30,0.28)-g.xy*0.12)/0.075; ball = mix(ball,vec3(1.0),g.w*(1.0-smoothstep(0.7,1.2,c3)));
  col = mix(col, ball, smoothstep(-aa,aa,inside));
  float shutK = smoothstep(0.30,0.02,l.x-l.y), slope = sqrt(1.0+pow(l.x*q.x/max(arc,0.28),2.0)), th = mix(0.060,0.085,shutK)*smoothstep(1.0,0.72,abs(q.x));
  float lash = abs(q.y-up)/slope-th+rag*0.25; col = mix(col, uIris0*mix(0.9,0.75,shutK), (1.0-smoothstep(-aa,aa+0.02,lash))*step(abs(q.x),1.0)*0.94);
  col *= 1.0-0.22*exp(-pow((q.y-lo+0.05)/0.05,2.0))*step(abs(q.x),0.96)*(1.0-shutK);
}
void brow(inout vec3 col, float s, float lift, float hair, float keep){
  vec2 q = vP-vec2(uBrow.x+s*uBrowX, uBrow.y+lift*0.075); float a = s*(0.14+uBrowPose.z); q = vec2(q.x*cos(a)-q.y*sin(a), q.x*sin(a)+q.y*cos(a)); float x = q.x/uBrow.z, y = q.y+uBrow.z*0.34*x*x;
  float d = abs(y)-uBrow.w*sqrt(max(1.0-x*x*0.86,0.0))*(1.0-0.18*x*s)+hair*0.014; col = mix(col, col*uBrowTone, (1.0-smoothstep(-0.010,0.006+px,d))*step(abs(x),1.04)*keep);
}
void mouth(inout vec3 col, float hair){ vec3 skinTone = col;
  vec2 p = vP-uMouthAt-vec2(uMouthMore.x*uMouth.x*0.3,0.0); if(abs(p.x)>uMouth.x*1.5||abs(p.y)>uMouth.x*2.2+0.1) return;
  float w = uMouth.x, open = uMouth.y, sm = uMouth.z, rd = uMouth.w, x = p.x/w, ax = min(abs(x),1.0), g = sqrt(max(1.0-ax*ax,0.0)); g = mix(pow(g,0.8),g,rd); p.y += hair*0.006;
  float mid = sm*(ax*ax-0.4)+uMouthMore.x*x*w+uMouthMore.y*0.55*sin(x*6.3), up = mid+open*mix(0.08,0.5,rd)*g, lo = mid-open*mix(0.92,0.5,rd)*g, dx = (abs(x)-1.0)*w;
  float din = max(max(p.y-up,lo-p.y),dx), slope = 1.0+abs(2.0*sm*ax/w)*0.6, dmid = min(abs(p.y-up),abs(p.y-lo))/slope;
  float th = mix(0.0085,0.0065,step(0.02,open)), dl = (dx>0.0 ? length(vec2(dx,p.y-mid)) : dmid)-th*(1.0-0.45*ax*ax);
  col *= 1.0-0.20*exp(-pow((abs(p.x)-w)/0.022,2.0)-pow((p.y-mid-0.004)/0.030,2.0));                          // smile corners
  col = mix(col, col*vec3(1.0,0.80,0.74), exp(-pow((p.y-lo+0.017)/0.016,2.0))*smoothstep(1.0,0.5,ax)*0.65*smoothstep(0.0,0.05,open)); col *= 1.0-0.16*exp(-pow((p.y-lo+0.045)/0.020,2.0))*smoothstep(0.9,0.3,ax);
  vec3 inn = mix(vec3(0.19,0.055,0.06),vec3(0.36,0.10,0.11),smoothstep(up,lo,p.y)); float bottom = mid-open*mix(0.92,0.5,rd), tr = w*0.62, dt = length((p-vec2(0.0,bottom-tr*0.42))/vec2(1.12,1.0))-tr;
  vec3 tongue = mix(vec3(0.72,0.31,0.33),vec3(0.90,0.50,0.50),smoothstep(0.0,-tr*0.5,dt)); tongue *= 1.0-0.14*exp(-pow(p.x/(w*0.06),2.0)); inn = mix(inn,tongue,(1.0-smoothstep(-0.006,0.006+px,dt))*smoothstep(0.02,0.07,open));
  inn *= 1.0-0.55*smoothstep(0.030,0.0,up-p.y); col = mix(col, inn, (1.0-smoothstep(-px,px,din))*step(0.004,open)); vec3 line = uLine;
  #ifdef SKIN
    line = uLine*0.35+skinTone*0.26;
  #endif
  col = mix(col, line, (1.0-smoothstep(-px,px+0.0025,dl))*0.92);
}
float seg(vec2 p, vec2 a, vec2 b){ vec2 q=p-a, d=b-a; return length(q-d*clamp(dot(q,d)/max(dot(d,d),1e-5),0.0,1.0)); }
float shade(vec2 a, vec2 e, vec2 b){ vec2 p = vD+vec2(0.035,0.055), m = 0.16*a+0.48*e+0.36*b; return smoothstep(0.27,0.10,seg(p,m,b)); }
#endif

void main(){
  vec2 uv = vUv;
  #ifdef FACE
    px = fwidth(vP.y)*0.75; vec2 w = vP-uMouthAt;
    float pull = uMouth.y*0.55*smoothstep(0.02,-0.03,w.y)*exp(-dot(w,w)/0.075); uv.y += pull*uPerUnit;                   // the jaw stretches the fur
  #endif
  vec4 t = texture2D(map,uv,-0.6); if(t.a<0.004) discard; vec3 col = t.rgb/t.a;
  #ifdef SKIN
    col = skin(col);
  #endif
  #ifdef FACE
    float hair = (lum(t.rgb)-lum(texture2D(map,uv,4.0).rgb))*4.0; hair = clamp(hair,-1.0,1.0); float fur = 1.0;
    #ifdef HAT
      fur = smoothstep(0.0,0.05,col.b-col.r);
    #endif
    vec2 c = (vec2(abs(vP.x-uMouthAt.x),vP.y)-uCheek.xy)/uCheek.zw; col = mix(col, uCheekTone*(0.52+0.66*lum(col)), clamp(exp(-dot(c,c)*1.25)*uBlush*0.78,0.0,0.92));
    brow(col,-1.0,uBrowPose.x,hair,fur); brow(col,1.0,uBrowPose.y,hair,fur); eye(col,uEyeL,uLidL,uGazeL,hair); eye(col,uEyeR,uLidR,uGazeR,hair);
    #ifdef NOSTRILS
      vec2 n = vec2(abs(vP.x-uNose.x)-uNose.z,vP.y-uNose.y)/uNose.w; col *= 1.0-0.62*(1.0-smoothstep(0.55,1.15,length(n*vec2(0.8,1.15))));
    #else
      vec2 n = (vP-uNose.xy)/uNose.zw; col *= 1.0-0.30*exp(-dot(n+vec2(0.10,0.55),n+vec2(0.10,0.55))*0.85);
      col *= 1.0-0.22*exp(-pow((vP.x-uNose.x)/0.0055,2.0))*step(vP.y,uNose.y)*smoothstep(uMouthAt.y-uMouth.z*0.4+0.004,uMouthAt.y-uMouth.z*0.4+0.05,vP.y);
    #endif
    mouth(col,hair);
    #ifndef NOSTRILS
      n.x *= 1.0-0.16*n.y; float nr = pow(pow(abs(n.x),2.35)+pow(abs(n.y),2.35),1.0/2.35), nz = sqrt(max(1.0-nr*nr,0.0));
      vec3 nose = uNoseTone*(0.70+0.30*nz+0.24*n.y); nose = mix(nose, vec3(1.0,0.95,0.92), 0.50*exp(-dot((n-vec2(0.18,0.46))/vec2(0.42,0.20),(n-vec2(0.18,0.46))/vec2(0.42,0.20)))); col = mix(col,nose,1.0-smoothstep(1.0-px/uNose.w*1.6,1.0+px/uNose.w*1.6,nr));
    #endif
    col = mix(col, col*col*0.92, 0.62*(1.0-(1.0-uArmOver.x*shade(uArmA.xy,uArmB.xy,uArmC.xy))*(1.0-uArmOver.y*shade(uArmA.zw,uArmB.zw,uArmC.zw))));
  #endif
  #ifdef FACE
    if(vP.y>uTrim.z-0.03&&vP.y<uTrim.w+0.03){ // with an arm folded in front, the empty shoulder follows the body's outline
      float edge = mix(uTrim.x,uTrim.y,clamp((vP.y-uTrim.z)/(uTrim.w-uTrim.z),0.0,1.0))+0.013*(noise(vec2(vP.y*46.0,vP.x>0.0?3.0:9.0))-0.5)+0.010*(noise(vec2(vP.y*170.0,abs(vP.x)*22.0))-0.5); t.a *= 1.0-(vP.x<0.0?uTuck.x:uTuck.y)*smoothstep(edge-0.014,edge+0.014,abs(vP.x));
    }
  #endif
  #ifdef ARM
    float across = clamp(vArm.x,-1.2,1.2), root = 1.0-smoothstep(0.30,0.62,vU), cap = length(vec2(vArm.x, min(vU,0.0)*4.0));  // away from rest: a round shoulder, and light from above again
    t.a *= mix(smoothstep(-0.27,0.06,vU), mix(1.0, 1.0-smoothstep(0.86,1.10,cap), root), uAway)*mix(1.0, smoothstep(0.04,0.46,vU+0.10*across), uIn.y); col *= 1.0+uAway*clamp(0.30*across*(vArm.y-vArm.z),-0.16,mix(0.22,0.05,uIn.x));
  #endif
  gl_FragColor = vec4(clamp(col,0.0,1.0)*t.a, t.a);
}`;
