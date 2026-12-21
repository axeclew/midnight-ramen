import * as T from './three.module.js'
const renderer=new T.WebGLRenderer({canvas:document.querySelector('#world'),antialias:true})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(56,1,.12,580)
const sky=new T.TextureLoader().load('sky.png')
sky.colorSpace=T.SRGBColorSpace
const skybox=new T.TextureLoader().load("sky.png");skybox.colorSpace=T.SRGBColorSpace
skybox.mapping=T.EquirectangularReflectionMapping
scene.background=sky
scene.environment=skybox
scene.fog=new T.FogExp2(0x56508e,.0064)
const reflection=new T.WebGLRenderTarget(800,480)
function size(){
 const w=innerWidth,h=innerHeight
 cam.aspect=w/h
 renderer.setPixelRatio(Math.min(devicePixelRatio,1650/w,1280/h,2));renderer.setSize(w,h)
 reflection.setSize(Math.round(.54*renderer.domElement.width),Math.round(.54*renderer.domElement.height))
}
addEventListener('resize',size);size()
const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(),v3=T.Vector3
function group(p=scene,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
function mesh(p,g,m,x,y,z){const o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);return o}
function block(p,m,x,y,z,w,h,d){const o=mesh(p,cube,m,x,y,z);o.scale.set(w,h,d);return o}
function panel(p,m,x,y,z,w,h){const o=mesh(p,plane,m,x,y,z);o.scale.set(w,h,1);return o}
function cyl(p,m,x,y,z,r,h,axis='z',n=28){
 const o=mesh(p,new T.CylinderGeometry(r,r,h,n),m,x,y,z)
 if(axis==='z')o.rotation.x=Math.PI/2
 if(axis==='x')o.rotation.z=Math.PI/2
 return o
}
const flat=(color,props={})=>new T.MeshBasicMaterial({color,...props})
const lit=(color,metalness=.38,roughness=.35)=>new T.MeshStandardMaterial({color,metalness,roughness})
function draw(w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function print(bg,fg,text,w=512,h=128,font=76){
 return flat(0xffffff,{map:draw(w,h,c=>{c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle=fg;c.font='900 italic '+font+'px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,w/2,h/2+4,w*.93)})})
}
const halo=draw(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64)
 for(const [p,a] of [[0,1],[.12,.68],[.31,.26],[.55,.09],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
const lightMat=new Map()
function glow(p,color,x,y,z,w,h,alpha=.6){
 const k=color+'-'+alpha
 if(!lightMat.has(k))lightMat.set(k,new T.SpriteMaterial({map:halo,color,opacity:alpha,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 const o=new T.Sprite(lightMat.get(k));p.add(o);o.position.set(x,y,z);o.scale.set(w,h,1);return o
}
scene.add(new T.HemisphereLight(0xb1caff,0x3d2346,1.35))
function light(color,i,x,y,z){const l=new T.DirectionalLight(color,i);l.position.set(x,y,z);scene.add(l);return l}
light(0xb8edff,2.9,6,6,-3);light(0xff5168,2.2,-5,2,4);light(0xffebbd,1.5,1,5,3)
const asphalt=lit(0x36374c),black=lit(0x10101a,.38),glass=lit(0x111c30,.62,.12),rubber=lit(0x0a0911,0,.85),steel=lit(0x8998b3,.78,.24)
const tail=flat(0xff1226),hot=flat(0xffb7a6),ice=flat(0xb6fbff),white=flat(0xfff3de),yellow=flat(0xffb328),neon=flat(0x39f4ff),dark=flat(0x121527)
const plate=print('#ffedce','#131624','23-58',256,128,80)
const badge=print('#ff5030','#fff5d9','ラーメン',384,110,78)
const sticker=print('#111525','#fff2de','夜  •  MIDNIGHT',512,100,65)
const shadow=flat(0x000011,{map:halo,transparent:true,depthWrite:false,opacity:.98})
function body(p,mat,rows){
 const positions=[],indices=[]
 for(const [y,w,front,back,cut] of rows){
  for(const [x,z] of [[-w+cut,front],[w-cut,front],[w,front+cut],[w,back-cut],[w-cut,back],[-w+cut,back],[-w,back-cut],[-w,front+cut]])positions.push(x,y,z)
 }
 for(let k=0;k<rows.length-1;k++)for(let j=0;j<8;j++){
  const a=k*8+j,b=k*8+(j+1)%8
  indices.push(a,a+8,b,b,a+8,b+8)
 }
 const end=(rows.length-1)*8
 for(let j=1;j<7;j++)indices.push(end,end+j+1,end+j)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices)
 const g=geo.toNonIndexed();g.computeVertexNormals()
 return mesh(p,g,mat,0,0,0)
}
// Combine static geometry by material to keep draw calls low.
function fuse(p){
 const sets=new Map()
 for(const m of [...p.children]){
  if(!m.isMesh||m.material.transparent)continue
  m.updateMatrix()
  const g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrix)
  let out=sets.get(m.material)
  if(!out){out={position:[],normal:[],uv:[]};sets.set(m.material,out)}
  for(const k in out)if(g.attributes[k])out[k].push(...g.attributes[k].array)
  p.remove(m);g.dispose()
 }
 for(const [mat,atts] of sets){
  const g=new T.BufferGeometry()
  for(const k in atts)if(atts[k].length)g.setAttribute(k,new T.Float32BufferAttribute(atts[k],k==='uv'?2:3))
  mesh(p,g,mat,0,0,0)
 }
}
function buildCar(color,hero=false,van=false){
 const car=group(),paint=lit(color,.35,.19),h=van?1.95:1.33
 body(car,paint,[[.16,.94,-2.16,2.15,.17],[.29,1,-2.24,2.24,.16],[.56,1.01,-2.22,2.21,.14],[.79,.99,-2.09,2.16,.17],[.87,.94,-1.51,2.02,.15]])
 body(car,glass,[[.86,.93,-1.35,van?2:1.63,.12],[h-.055,.75,van?-.98:-.53,van?1.87:.78,.14]])
 body(car,paint,[[h-.055,.764,van?-.99:-.54,van?1.88:.8,.12],[h,.714,van?-.92:-.43,van?1.8:.7,.12]])
 block(car,black,0,.688,2.197,1.8,.28,.052)
 block(car,black,0,.21,2.172,1.78,.126,.098)
 panel(car,plate,0,.426,2.245,.414,.19)
 block(car,black,0,.386,2.23,.54,.25,.025)
 block(car,tail,0,.75,2.232,1.55,.024,.02)
 for(const d of [-1,1]){
  block(car,black,d*1.003,.245,0,.039,.114,2.23)
  block(car,paint,d*1.046,.925,-.84,.246,.105,.17)
  block(car,black,d*.855,1.046,.12,.054,.45,.065).rotation.z=d*.38
  for(const z of [-1.42,1.44]){
   cyl(car,rubber,d*.948,.37,z,.383,.205,'x')
   cyl(car,steel,d*1.054,.37,z,.287,.019,'x')
   cyl(car,black,d*1.065,.37,z,.262,.01,'x')
   if(hero){
    for(let j=0;j<10;j++)block(car,steel,d*1.076,.37,z,.018,.028,.49).rotation.x=j*Math.PI/10
    cyl(car,black,d*1.095,.37,z,.085,.026,'x')
    cyl(car,steel,d*1.114,.37,z,.04,.026,'x')
   }
  }
  if(hero){
   for(const z of [-.966,.574]){
    block(car,black,d*1.017,.587,z,.009,.415,.009)
   }
   block(car,steel,d*1.014,.784,-.22,.021,.018,1.27)
   block(car,black,d*1.014,.439,-.15,.021,.016,1.45)
   block(car,black,d*.636,.403,2.23,.5,.102,.033)
   for(let k=-1;k<=1;k++)block(car,steel,d*.636,.4+k*.029,2.254,.46,.007,.009)
   for(const k of [.51,.762]){
    cyl(car,tail,k*d,.675,2.235,.111,.025)
    cyl(car,hot,k*d,.675,2.251,.083,.014)
    cyl(car,tail,k*d,.675,2.263,.067,.012)
   }
   block(car,black,d*.671,.98,1.847,.041,.29,.143)
   block(car,black,d*.965,1.133,1.847,.038,.14,.31)
   cyl(car,steel,d*.715,.204,2.22,.094,.23)
   cyl(car,dark,d*.715,.204,2.342,.074,.01)
   panel(car,badge,d*1.019,.588,-.055,1.31,.31).rotation.y=d*Math.PI/2
   block(car,black,d*1.014,.346,0,.02,.042,2.18)
   block(car,black,d*.99,.786,.47,.06,.033,.186)
   for(let i=0;i<5;i++)block(car,black,d*1.018,.52,.786+i*.06,.02,.17,.026).rotation.x=.28
   for(let i=0;i<7;i++)block(car,black,d*.866,1.02,.533+i*.074,.032,.29,.026).rotation.z=d*.4
  }else{
   block(car,tail,d*.604,.68,2.238,.476,.126,.022)
   block(car,hot,d*.604,.69,2.252,.414,.033,.016)
  }
  block(car,white,d*.642,.626,-2.204,.478,.116,.042)
  glow(car,0xff1624,d*.637,.68,2.34,1.47,.72,.9)
  glow(car,0xff1423,d*.637,.68,2.32,2.34,.106,.82)
 }
 if(hero){
  block(car,black,0,1.117,1.85,1.96,.059,.22)
  block(car,paint,0,1.148,1.9,1.94,.035,.12)
  panel(car,sticker,0,.68,2.241,.665,.112)
  block(car,black,0,1.34,.09,.88,.065,.36)
  block(car,tail,0,1.467,.09,.78,.218,.29)
  panel(car,badge,0,1.467,.242,.774,.218)
  for(let d of [-1,1])block(car,white,d*.39,1.467,.09,.014,.2,.28)
  glow(car,0xff3b1f,0,1.47,.26,1.8,.55,.36)
 }
 panel(car,shadow,0,.029,0,4.5,8).rotation.x=-Math.PI/2
 fuse(car);return car
}
const player=buildCar(0xff921b,true)
const jets=[-1,1].map(d=>glow(player,0x22caff,d*.715,.2,2.54,.5,1.2,.95))
const colors=[0x2858c1,0xdbdade,0x9c203b,0x1e3049,0x40a2ae,0xbfc5ce,0x723ca4]
const prototypes=colors.map((c,i)=>{const p=buildCar(c,false,i===5||i===3);scene.remove(p);return p})
const rearGlass=panel(player,flat(0xb6ceff,{map:sky,transparent:true,opacity:.28}),0,1.074,1.216,1.42,.884)
rearGlass.rotation.x=-1.111
for(let i=0;i<8;i++){
 block(player,black,0,.927+i*.039,1.512-i*.08,1.38,.006,.01)
}
const marker=group()
mesh(marker,new T.TorusGeometry(.65,.054,8,42),yellow,0,1,0)
panel(marker,flat(0xffffff,{transparent:true,map:draw(128,128,c=>{
 c.fillStyle='#fff4b1';c.beginPath();c.arc(64,57,49,0,Math.PI);c.fill()
 c.fillRect(43,106,42,6)
 c.strokeStyle='#fff4b1';c.lineWidth=7
 for(let i=34;i<96;i+=24){c.beginPath();c.moveTo(i,46);c.bezierCurveTo(i+14,30,i-13,26,i+4,12);c.stroke()}
})}),0,1,.01,1.03,1.03)
glow(marker,0xff8b11,0,1,-.05,3.6,3.6,.9)
scene.remove(marker)
const pool=new Map()
const roadGeo=new T.PlaneGeometry(16,320,1,160)
roadGeo.rotateX(-Math.PI/2);roadGeo.translate(0,0,-136)
const road=new T.ShaderMaterial({
 uniforms:{mirror:{value:reflection.texture},screen:{value:new T.Vector2()},travel:{value:0},lampX:{value:0},rush:{value:0}},
 vertexShader:`varying vec2 v;void main(){v=vec2(uv.x*16.-8.,position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D mirror;uniform vec2 screen;uniform float travel,lampX,rush;varying vec2 v;
 float hash(vec2 v){vec3 p=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float noise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1)),f.x),f.y);}
 void main(){
 vec2 p=v-vec2(0.,travel);float x=abs(p.x);
 float wet=noise(p*vec2(1.6,1.1));
 float grit=hash(floor(p*105.));
 float bump=noise(p*vec2(24.,160.))-.5;
 vec2 st=gl_FragCoord.xy/screen;
 st+=vec2(.005,.049)*(bump+.34*(grit-.5))*(1.36-wet*.68);
 vec3 refl=texture2D(mirror,st).rgb*.36;
 for(int i=1;i<=4;i++){
 vec2 d=vec2(.0012,.006)*float(i);
 refl+=.08*(texture2D(mirror,st+d).rgb+texture2D(mirror,st-d).rgb);}
 vec3 base=vec3(.012,.019,.035)*(.43+grit+wet);
 float edge=max(fwidth(p.x),.005);
 float stripe=1.-smoothstep(.053,.06+edge,min(x,abs(x-3.8)));
 float line=1.-smoothstep(.086,.09+edge,abs(x-7.28));
 base+=vec3(.41,.53,.78)*stripe*step(6.,mod(p.y,10.))*.7;
 base+=vec3(1.,.48,.112)*line;
 base+=refl*(.22+wet*.46);
 float r=abs(v.x-lampX);
 base+=mix(vec3(.42,.004,.009),vec3(.02,.32,1.),rush)*exp(-pow(abs(r-.65)*3.5,2.))*exp(-abs(v.y-2.4)*.66)*(.39+grit);
 base+=vec3(.26,.38,.55)*smoothstep(-19.,-5.,v.y)*(1.-smoothstep(-3.,-1.,v.y))*(1.-smoothstep(.4,3.25,r))*(.42+grit);
 gl_FragColor=vec4(mix(base,vec3(.09,.081,.25),smoothstep(54.,210.,-v.y)),1.);
 #include <colorspace_fragment>
 }`
})
const ground=mesh(scene,roadGeo,road,0,0,0)
let seed=653
function rnd(){return (seed=seed*16807%2147483647)/2147483647}
const facades=Array.from({length:5},(_,i)=>flat(0xffffff,{map:draw(256,512,(c,w,h)=>{
 c.fillStyle=['#111535','#0b0d21','#13122b','#10112d','#121631'][i];c.fillRect(0,0,w,h)
 for(let j=0;j<32;j++)for(let k=0;k<16;k++){
 c.fillStyle=rnd()<.58?'#191d39':['#6981b2','#ffbd72','#84cfea','#ffc188','#284b84'][Math.floor(rnd()*5)]
 c.fillRect(k*16+2,j*16+2,11,rnd()*5+5)
 }
})}))
const signs=['芝浦  SHIBA   ↗','港南  KŌNAN   ↑','湾岸  BAYSIDE   ↑'].map(s=>print('#006059','#edfff8',s,1024,200,99))
const ads=['深','夜','食','堂','東','京','急','行','電','気','街','道','新','宿','通','り'].map((s,i)=>print(i%2?'#e81a47':'#0269a7','#fffddd',s,128,152,102))
const metalBlue=lit(0x20283b),modules=[]
for(let i=0;i<20;i++){
 const root=group(),gantry=group(root),wall=group(root),exterior=group(root),tunnel=group(root),bridge=group(root)
 for(const d of [-1,1]){
  block(wall,asphalt,d*8.12,.38,0,.66,.76,16.3)
  block(wall,steel,d*7.965,1,0,.14,.12,16.4)
  block(wall,d===1?tail:ice,d*7.772,.65,0,.04,.029,16.32)
  for(let j=-7;j<=7;j+=2)block(wall,metalBlue,d*8,.83,j,.092,.25,.1)
  block(wall,white,d*7.77,.43,0,.043,.11,.5)
  const x=d*(19+rnd()*17),height=rnd()*24+4
  block(exterior,facades[i%5],x,height*.5-5,0,13,height+10,12)
  if(i%3===0){
   for(let j=0;j<4;j++){
    const ad=ads[((i+(d===1?1:2))%4)*4+j]
    block(exterior,metalBlue,x-d*6.5,12-2.24*j,5,1.98,2.24,1.98)
    panel(exterior,ad,x-d*6.5,12-2.24*j,6.01,1.85,2.19)
    panel(exterior,ad,x-d*7.5,12-2.24*j,5,1.85,2.19).rotation.y=-d*Math.PI/2
   }
  }
  if(i%2===0){
   block(exterior,steel,d*8.36,4,0,.11,8,.11)
   block(exterior,metalBlue,d*7.22,8,0,2.4,.12,.13)
   block(exterior,ice,d*6.24,7.9,0,1.3,.07,.21)
   glow(exterior,0x7dbbff,d*6.26,7.86,0,4.2,1.8,.82)
  }
  block(tunnel,asphalt,d*8.4,3.5,0,.5,8,16.5)
  block(tunnel,yellow,d*8.1,2.05,0,.03,.22,16.5)
  block(tunnel,white,d*5,7.39,0,.36,.05,12)
  block(tunnel,metalBlue,d*8,3.8,-6,.23,7.5,.32)
  block(tunnel,neon,d*7.86,3.8,-6,.05,6,.12)
  if(i%3===0){
   block(bridge,steel,d*8.7,12,0,1.03,24,1.18)
   block(bridge,tail,d*8.7,12,.62,.24,24,.14)
   block(bridge,steel,d*8.6,10,8,.18,25,.18).rotation.x=.84
   block(bridge,steel,d*8.6,10,-8,.18,25,.18).rotation.x=-.84
  }
  if(d===-1){
   block(bridge,steel,-11.6,.14,0,4.48,.48,16.6)
   block(bridge,ice,-9.4,.3,0,.08,.1,16.6)
  }
  block(bridge,neon,d*8.18,1.29,0,.14,.09,16.5)
 }
 block(tunnel,metalBlue,0,7.53,0,17,.22,16.5)
 if(i%3===0)block(bridge,steel,0,18,0,18,1.2,1)
 if(i%5===1){
  block(gantry,steel,0,6.98,1,17,.26,.26)
  for(const d of [-1,1])block(gantry,steel,d*8.16,3.5,1,.23,7,.23)
  block(gantry,signs[i%3],0,6,1.21,7.7,1.54,.14)
  for(const d of [-1,1])block(gantry,neon,d*5,6,1,.7,.076,.2)
 }
 for(const part of [gantry,wall,exterior,tunnel,bridge])fuse(part)
 modules.push({root,gantry,exterior,tunnel,bridge})
}
const express=group(),carriages=[]
const trainWindows=flat(0xffffff,{map:draw(1024,128,(c,w,h)=>{
 c.fillStyle='#10152a';c.fillRect(0,0,w,h)
 for(let i=0;i<9;i++){
  const x=12+i*113
  c.fillStyle=i%4===1?'#ffe4a4':'#ffe4d1';c.fillRect(x,13,96,100)
  c.fillStyle='#ffba67';c.fillRect(x,20,96,5)
  c.fillStyle='#455777';c.fillRect(x,83,96,30)
  for(let k=0;k<2;k++){
   const a=x+18+48*k;c.fillStyle='#222035';c.beginPath();c.arc(a,70,11,0,6.29);c.fill();c.fillRect(a-12,81,24,32)
  }
 }
})})
const station=print('#121834','#ffbd60','終電    LAST TRAIN',512,96,49)
for(let i=0;i<8;i++){
 const part=group(express)
 carriages.push(part)
 block(part,steel,0,1.78,0,3.03,3.18,15.7)
 block(part,black,0,.38,0,2.7,.72,16.25)
 block(part,white,0,3.43,0,2.72,.12,15.6)
 block(part,tail,0,.92,0,3.08,.19,15.7)
 block(part,neon,0,3.07,0,3.08,.063,15.7)
 panel(part,trainWindows,1.53,2.15,0,15.55,1.31).rotation.y=Math.PI/2
 block(part,glass,0,2.13,7.87,2.87,1.61,.05)
 panel(part,station,0,2.7,7.91,2.39,.42)
 for(const d of [-1,1]){
  block(part,tail,d*1.1,1.27,7.93,.49,.19,.04)
  glow(part,0xff2318,d*1.1,1.27,8.03,1.55,.95)
 }
 fuse(part)
}
const stationArch=group()
for(const d of [-1,1]){
 block(stationArch,metalBlue,d*8.22,4,0,.52,8,.72)
 block(stationArch,neon,d*7.91,4,.37,.072,8,.05)
}
block(stationArch,print('#f64a31','#fffdee','終点    TOKYO STATION    終点',1536,192,98),0,7.1,0,17.1,2.04,.25)
for(let i=0;i<32;i++)for(let j=0;j<2;j++)
 block(stationArch,(i+j)%2?white:black,i*.5-7.75,.026,j*.5,.5,.03,.5)
fuse(stationArch)
const trails=[]
for(let i=0;i<76;i++){
 const m=flat(i%3?0x75e7ff:0xffc677,{transparent:true,opacity:.4,depthWrite:false})
 const particle=block(scene,m,0,0,0,.014,.022,1)
 trails.push(particle)
}

const streaks=new T.BufferGeometry(),points=[]
for(let j=0;j<1250;j++){
 const x=rnd()*34-17,y=rnd()*21-6,z=rnd()*-55+8
 points.push(x,y,z,x+.038,y+.21,z-.24)
}
streaks.setAttribute('position',new T.Float32BufferAttribute(points,3))
const rain=new T.LineSegments(streaks,new T.LineBasicMaterial({color:0xaad7ff,transparent:true,opacity:.23,depthWrite:false}))
scene.add(rain)
const curve=s=>18*Math.sin(s*.012)+7*Math.sin(s*.022)
const slope=s=>.216*Math.cos(s*.012)+.154*Math.cos(s*.022)
let eyeX=0
export function render(s,t,menu,dt){
 const a=cam.aspect,at=menu?0:s.distance,ox=curve(at),dx=slope(at)
 const bend=z=>menu?0:curve(at-z)-ox+z*dx
 const angle=z=>menu?0:Math.atan(dx-slope(at-z))
 const pos=roadGeo.attributes.position
 for(let i=0;i<pos.count;i++)pos.setX(i,(i%2?8:-8)+bend(pos.getZ(i)))
 pos.needsUpdate=true
 const base=Math.floor(at/16)
 for(let i=-1;i<19;i++){
  const j=i+base,z=at-j*16,{root,exterior,tunnel,bridge}=modules[(j+20)%20]
  const section=menu?0:Math.floor(Math.max(0,j*16)/1200)%3
  root.position.set(bend(z),0,z);root.rotation.y=angle(z)
  exterior.visible=section===0&&!menu
  const gantry=modules[(j+20)%20].gantry
  gantry.visible=!menu&&!(i===-1)&&Math.abs(j*16-3600)>25
  if(gantry.children.length)gantry.children[1].material=signs[section]
  tunnel.visible=section===1;bridge.visible=section===2
 }
 const remaining=3600-at
 stationArch.visible=!menu&&!s.endless&&remaining<220
 stationArch.position.set(bend(-remaining),0,-remaining);stationArch.rotation.y=angle(-remaining)
 express.visible=!menu&&at%3600>2230
 if(express.visible)carriages.forEach((o,i)=>{
  const metres=3600-at%3600
  // Keep the train visible on the approach. Its nose reaches the station at zero.
  const lead=s.endless?metres*.14:metres*.14+Math.max(-42,Math.min(42,(metres-40*s.left)*.13))
  const z=-lead+i*16
  o.visible=z<18&&z> -230&&at-z>2400
  o.position.set(bend(z)-11.63,.33,z);o.rotation.y=angle(z)
 })
 trails.forEach((o,i)=>{
  o.visible=!menu&&(s.dash||s.hit>0)
  if(!o.visible)return
  const f=(i*.763+t*2.8)%1,d=i%2?1:-1
  if(s.hit>0){
   o.material.color.setHex(0xffb855);o.position.set(s.x+d*f*(i%7)*.75, .2+3*f*(1-f)*(i%5),f*5)
   o.scale.z=.42;o.rotation.y=d*f
  }else{
   o.material.color.setHex(0x83f6ff);o.position.set(d*(4+(i%8)*.48)+s.x*.5,(i%13)*.56, -32+f*38)
   o.scale.z=1+f*2;o.rotation.y=0
  }
 })
 const seen=new Set()
 if(!menu)for(const o of s.objects){
  const z=at-o.z
  if(z< -235||z>14||o.done&&o.kind==='token')continue
  seen.add(o.id)
  if(!pool.has(o.id)){
   const m=(o.kind==='token'?marker:prototypes[o.skin]).clone()
   scene.add(m);pool.set(o.id,m)
  }
  const m=pool.get(o.id)
  m.position.set(o.x+bend(z),o.kind==='token'?.13*Math.sin(t*4+o.id):0,z)
  m.rotation.y=angle(z)
 }
 for(const [id,m] of pool)if(!seen.has(id)){scene.remove(m);pool.delete(id)}
 player.position.x=menu?0:s.x;player.rotation.y=menu?-.63:-s.vx*.016
 player.rotation.z=menu?0:s.vx*.004
 player.visible=menu||s.inv<0||Math.cos(t*21)>-.35
 jets.forEach(j=>j.visible=!menu&&s.dash)
 const portrait=a<.88
 if(menu){
  cam.fov=portrait?53:Math.max(37,Math.min(73,66/a))
  cam.position.set(.14*Math.sin(t*.35),portrait?1.58:1.18,portrait?11.5:7.06)
  cam.lookAt(portrait?-.16:-1.97,portrait?2.38:1.38,0)
  eyeX=0
 }else{
  eyeX+=(s.x*.78-eyeX)*(1-Math.exp(-dt*8))
  cam.fov=(portrait?75:60)+Math.max(0,s.speed-44)*.28
  cam.position.set(eyeX+s.hit*.35*Math.sin(t*99),portrait?5.2:3.68,portrait?9:7.38)
  cam.lookAt(eyeX*.77+bend(-14)*.31,portrait?-.25:.18,-11)
  cam.rotation.z-=s.vx*.003
 }
 cam.updateProjectionMatrix()
 const ratio=2.5
 sky.repeat.set(Math.min(1,a/ratio),Math.min(1,ratio/a))
 sky.offset.set((1-sky.repeat.x)*.5+.065*dx+(portrait?.12:0),.14*(1-sky.repeat.y))
 rain.visible=menu||s.zone!==1;rain.position.y=-t*12%5;rain.position.z=at%7
 road.uniforms.travel.value=at;road.uniforms.lampX.value=player.position.x;road.uniforms.rush.value=!menu&&s.dash?1:0
 renderer.getDrawingBufferSize(road.uniforms.screen.value)
 ground.visible=false;scene.scale.y=-1
 renderer.setRenderTarget(reflection);renderer.render(scene,cam)
 ground.visible=true;scene.scale.y=1
 renderer.setRenderTarget(null);renderer.render(scene,cam)
}
