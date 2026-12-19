const {chromium}=require('playwright');const fs=require('fs');const {F}=require('./fruits.js');
const PICK={orange:0,santra:0,malta:0,mosambi:0,grapefruit:1,miniorange:3,applerockit:3,kiwigreen:1,kiwigold:1,dragonred:0,dragonwhite:1,blueberry:13,lichi:13,longan:13,goldenberry:13,anar:0,rambutan:3,mangosteen:0,starfruit:1,passion:1,watermelon:0,strawberry:0,avocado:1,chiku:0,ambli:2,guavawhite:1,guavapink:1,guavared:1,datemedjool:7,datekimia:7,datekalmi:7,dateajwa:7,datechoco:7,kharek:7,anjir:0,plum:0,peach:0,apricot:0,rayan:13,phalsa:13,karamda:13,kothu:0,bili:0,soursop:0};
function top(s){let o=[],d=0,st=-1;for(let i=0;i<s.length;i++){if(s[i]=='{'){if(!d)st=i;d++}if(s[i]=='}'){d--;if(!d)o.push(s.slice(st,i+1))}}return o}
for(const k in PICK){let b=top(F[k].map);if(/orange|apple|santra|malta|mosambi/.test(k)===false||1)F[k].map=b[PICK[k]]||F[k].map}
const head=`precision highp float;uniform vec2 R;vec2 res;
float hash1(float n){return fract(sin(n*12.9898)*43758.5453);}
vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
#define H(a) h3(i+a).x
return mix(mix(mix(H(vec3(0)),H(vec3(1,0,0)),f.x),mix(H(vec3(0,1,0)),H(vec3(1,1,0)),f.x),f.y),mix(mix(H(vec3(0,0,1)),H(vec3(1,0,1)),f.x),mix(H(vec3(0,1,1)),H(vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .55*noise(p)+.28*noise(p*2.1+3.)+.17*noise(p*4.3+7.);}
vec3 vor(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(float(x),float(y),float(z));vec3 r=g+.15+.7*h3(i+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),0.);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k1<.001?-min(r.x,min(r.y,r.z)):k0*(k0-1.)/k1;}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
vec3 L(vec3 p,float ry,float rx,float rz){float c=cos(ry),s=sin(ry);p.xz=vec2(c*p.x-s*p.z,s*p.x+c*p.z);c=cos(rx);s=sin(rx);p.yz=vec2(c*p.y+s*p.z,-s*p.y+c*p.z);c=cos(rz);s=sin(rz);p.xy=vec2(c*p.x-s*p.y,s*p.x+c*p.y);return p;}
void U(float d,float i){if(d<res.x)res=vec2(d,i);}
`;
const tail=`
vec3 nrm(vec3 p){vec2 e=vec2(.0018,-.0018);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
float shad(vec3 p,vec3 l){float r=1.,t=.03;for(int i=0;i<42;i++){float h=map(p+l*t).x;r=min(r,9.*h/t);t+=clamp(h,.025,.2);if(r<.01||t>4.5)break;}r=clamp(r,0.,1.);return r*r*(3.-2.*r);}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=.02+.11*float(i);o+=(h-map(p+n*h).x)*s;s*=.75;}return clamp(1.-1.1*o,0.,1.);}
float ggx(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=r*r;float nh=max(dot(n,h),0.);float d=nh*nh*(a*a-1.)+1.;float D=a*a/(3.1416*d*d);return D*max(dot(n,l),0.)*.25/(max(.15,dot(l,h)*dot(l,h)));}
float soft(vec3 r,vec3 d,vec3 u,vec2 s,float b){float z=dot(r,d);if(z<.05)return 0.;vec3 x=normalize(cross(u,d)),y=cross(d,x);vec2 q=abs(vec2(dot(r,x),dot(r,y))/z)-s;return smoothstep(b,-b,q.x)*smoothstep(b,-b,q.y);}
void main(){vec2 uv=(gl_FragCoord.xy*2.-R)/R.y;vec3 ro0=vec3(0.,1.75,6.6);vec3 ta=vec3(0.,-.02,0.);vec3 w=normalize(ta-ro0),u=normalize(cross(w,vec3(0,1,0))),v=cross(u,w);vec3 rd=normalize(uv.x*u+uv.y*v+4.15*w);
float t=4.3;vec2 m=vec2(1.);bool hit=false;for(int i=0;i<230;i++){m=map(ro0+rd*t);if(m.x<.0012){hit=true;break;}t+=m.x*.85;if(t>9.5)break;}
vec3 K=normalize(vec3(-.6,1.05,.55)),B=normalize(vec3(.85,.4,-.5));
float tg=(-1.02-ro0.y)/rd.y;
if(!hit){ gl_FragColor=vec4(0);return;vec3 p=ro0+rd*tg;float s=shad(p+vec3(0,.01,0),K);float a=ao(p,vec3(0,1,0));float al=.42*(1.-s)+.5*(1.-a);al*=smoothstep(2.1,1.2,length(p.xz*vec2(.93,.85)));vec2 e=abs(uv);al*=smoothstep(1.,.8,max(e.x,e.y));gl_FragColor=vec4(.11,.04,.06,clamp(al,0.,.75));return;}
vec3 p=ro0+rd*t,n=nrm(p);vec3 c=vec3(.5);float ro=.4,ss=0.,fz=0.;float id=m.y;
{COL}
c=pow(clamp(c,0.,1.),vec3(2.2));vec3 V=-rd;float sh=shad(p+n*.01,K),o=ao(p,n);float nl=dot(n,K);float wrap=clamp((nl+ss*.6)/(1.+ss*.6),0.,1.);float shs=mix(sh,1.,ss*.25);
vec3 col=c*vec3(1.,.94,.84)*1.75*wrap*shs;col+=c*mix(vec3(.3,.2,.22),vec3(.62,.66,.75),n.y*.5+.5)*o*.62;col+=c*vec3(1.,.8,.66)*.6*max(dot(n,B),0.);col+=c*c*ss*.35*(1.-o*.4);
float fr=.04+.96*pow(1.-max(dot(n,V),0.),5.);vec3 r=reflect(rd,n);float gl=1.-ro;float bl=.05+ro*.6;
float env=soft(r,K,vec3(0,1,0),vec2(.42,.5),bl)*2.6*sh+soft(r,normalize(vec3(.95,.45,.25)),vec3(0,1,0),vec2(.12,.75),bl)*1.2+.22*smoothstep(-.2,1.,r.y);
col+=env*(.045+fr*.55)*gl*gl*2.2*mix(.4,1.,o);col+=ggx(n,V,K,max(ro,.16))*.05*sh;col+=fr*.22*o*vec3(1.,.93,.88)*(1.-ro*.6);col+=fz*c*pow(1.-max(dot(n,V),0.),2.)*1.3;
col*=.82;col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);col=mix(vec3(dot(col,vec3(.3,.6,.1))),col,.93);col=pow(clamp(col,0.,1.),vec3(1./2.2));gl_FragColor=vec4(col,1.);}`;
(async()=>{const S=+(process.argv[2]||480);const only=process.argv[3]&&process.argv[3].split(',');
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const names=Object.keys(F).filter(k=>k!=='honeypine'&&(!only||only.includes(k)));
const run=async()=>{const pg=await b.newPage();pg.setDefaultTimeout(0);await pg.setContent('<canvas></canvas>');
while(names.length){const k=names.shift();const fs_=head+'vec2 map(vec3 p){res=vec2(9.,0.);'+F[k].map+'return res;}'+tail.replace('{COL}',()=>F[k].col);const t0=Date.now();
const out=await pg.evaluate(([src,S])=>{const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('webgl',{preserveDrawingBuffer:true,premultipliedAlpha:false});if(!g)return 'ERR nogl';const mk=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);return x};const f=mk(g.FRAGMENT_SHADER,src);if(!g.getShaderParameter(f,g.COMPILE_STATUS))return 'ERR '+g.getShaderInfoLog(f);const pr=g.createProgram();g.attachShader(pr,mk(g.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));g.attachShader(pr,f);g.linkProgram(pr);g.useProgram(pr);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);g.uniform2f(g.getUniformLocation(pr,'R'),S,S);g.viewport(0,0,S,S);g.enable(g.SCISSOR_TEST);for(let y=0;y<S;y+=64){g.scissor(0,y,S,64);g.drawArrays(g.TRIANGLES,0,3);g.finish();}const u=c.toDataURL('image/png');const e=g.getExtension('WEBGL_lose_context');e&&e.loseContext();return u},[fs_,S]).catch(e=>'ERR '+e.message.slice(0,200));
if(out.startsWith('ERR'))console.log(k,out.slice(0,400));else{fs.writeFileSync('../assets/raw/spr/'+k+'.png',Buffer.from(out.split(',')[1],'base64'));console.log(k,Date.now()-t0)}}};
await Promise.all([run(),run(),run()]);await b.close()})();
