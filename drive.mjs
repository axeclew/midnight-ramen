export const lengthM=3600, lanes=[-5.7,-1.9,1.9,5.7], districts=['Shiba Loop','Kōnan Tunnel','Bay Bridge']
export function drive(seed=124, endless=false){
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const s={endless,distance:0,time:0,left:83,x:1.9,vx:0,speed:20,boost:.58,soup:100,tilt:0,spin:0,combo:0,chain:0,score:0,near:0,passes:0,hit:0,inv:0,dash:false,objects:[],next:72,zone:0,events:[],id:0}
 function spawn(){
  const at=s.next,hard=Math.min(1,at/lengthM)
  const lane=Math.floor(random()*4)
  const busy=random()<.22+.36*hard?2:1
  const speed=15+random()*9
  const add=(kind,l,z,v)=>s.objects.push({kind,l,x:lanes[l],z,v,id:++s.id,skin:Math.floor(random()*7)})
  add('car',lane,at,speed)
  if(busy===2)add('car',(lane+1+Math.floor(random()*3))%4,at+random()*7,speed)
  if(random()<.6){
   const slots=[0,1,2,3].filter(i=>s.objects.every(o=>o.l!==i||Math.abs(o.z-at)>20))
   if(slots.length)add('token',slots[Math.floor(random()*slots.length)],at-19,0)
  }
  s.next+=68-hard*21+random()*32
 }
 function event(name){s.events.push(name)}
 function hit(cost){
  if(s.inv>0)return
  s.soup=Math.max(0,s.soup-cost);s.inv=1.4;s.hit=.5;s.speed*=.52;s.combo=0;s.spin=0;s.tilt=0
  event(cost===18?'crash':'rail')
 }
 s.tick=(dt,steer,boost,brake)=>{
  if(s.result)return
  s.time+=dt;s.left-=dt;s.chain-=dt;s.inv-=dt;s.hit=Math.max(0,s.hit-dt)
  if(s.chain<0)s.combo=0
  const zone=Math.floor(s.distance/1200)%3
  if(s.zone!==zone){s.zone=zone;event('zone')}
  s.dash=boost&&!brake&&s.boost>0
  if(s.dash)s.boost=Math.max(0,s.boost-dt*.235)
  const target=brake?20:s.dash?69:44
  s.speed+=(target-s.speed)*Math.min(1,dt*(brake?3.4:s.dash?2.2:1.22))
  s.distance+=s.speed*dt
  const old=s.vx
  s.vx+=(steer*(brake?8.2:11.6)-s.vx)*Math.min(1,dt*(steer?7:11))
  s.x+=s.vx*dt
  s.spin+=(-(s.vx-old)*.198-25*s.tilt*dt-4.6*s.spin*dt)
  s.tilt+=s.spin*dt
  if(Math.abs(s.tilt)>.38&&s.inv<=0)s.soup=Math.max(0,s.soup-dt*25*(Math.abs(s.tilt)-.38))
  if(Math.abs(s.x)>6.62){
   if(Math.abs(s.vx)>6)hit(8)
   s.x=Math.sign(s.x)*6.61;s.vx=0
  }
  while(s.next<s.distance+312)spawn()
  for(const o of s.objects){
   if(o.kind==='car'){
    const ahead=s.objects.find(a=>a.kind==='car'&&a.l===o.l&&a.z>o.z&&a.z-o.z<10)
    if(ahead)o.v=Math.min(o.v,ahead.v)
   }
   o.z+=o.v*dt
   const gap=o.z-s.distance,dx=Math.abs(o.x-s.x)
   if(o.done)continue
   if(o.kind==='token'){
    if(Math.abs(gap)<1.55&&dx<1.65){
     s.boost=Math.min(1,s.boost+.28);s.soup=Math.min(100,s.soup+4);s.score+=150;o.done=true;event('token')
    }
    continue
   }
   if(Math.abs(gap)<4.18){
    o.closest=Math.min(o.closest??99,dx)
    if(dx<1.87){hit(18);o.done=true}
   }
   if(gap< -4.2){
    o.done=true;s.passes++;s.score+=50
    if(o.closest<3.19&&s.inv<=0){
     s.near++;s.chain=5;s.combo=Math.min(5,s.combo+1)
     s.score+=s.combo*200;s.boost=Math.min(1,s.boost+.15);event('near')
    }
   }
  }
  s.objects=s.objects.filter(o=>o.z>s.distance-22)
  if(!s.soup)s.result='empty'
  else if(!endless&&s.distance>=lengthM)s.result='served'
  else if(!endless&&s.left<=0)s.result='late'
 }
 return s
}
