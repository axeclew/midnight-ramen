import {drive,districts,lengthM} from './drive.mjs'
import {render} from './city.js'
const $=id=>document.getElementById(id),inputs=new Set(),touches=new Map()
let game=drive(),status='home',endless=false,muted=false,audio,out,motor,hum,beat=-1,stamp=performance.now(),bank=0,noticeEnd=0,callEnd=0,runId=0
const mobile=matchMedia('(pointer:coarse)').matches
function audioStart(){
 if(!window.AudioContext)return
 if(!audio){
  audio=new AudioContext()
  out=audio.createGain();out.connect(audio.destination)
  motor=audio.createOscillator();motor.type='sawtooth'
  const filter=audio.createBiquadFilter();filter.frequency.value=280
  hum=audio.createGain();hum.gain.value=0;motor.connect(filter).connect(hum).connect(out);motor.start()
 }
 audio.resume();out.gain.value=muted?0:.58
}
function sound(freq,duration,amp=.13,end=freq,wave='sine',delay=0){
 if(!audio)return
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay
 o.type=wave;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+duration)
 o.connect(g).connect(out);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(amp,t+.009);g.gain.exponentialRampToValueAtTime(.001,t+duration)
 o.start(t);o.stop(t+duration)
}
function soundtrack(){
 if(!hum)return
 const b=Math.floor(game.time/.132)
 motor.frequency.setTargetAtTime(35+game.speed*1.2+game.speed%14*2,audio.currentTime,.05)
 hum.gain.setTargetAtTime(game.dash?.11:.048,audio.currentTime,.05)
 if(beat===b)return
 beat=b
 const f=[55,43.654,65.406,49][Math.floor(b/16)%4]
 if(b%4===0)sound(118,.18,.25,39)
 if(b%4===2)sound(5500,.042,.023,2300,'triangle')
 if([0,3,6,8,10,13].includes(b%16))sound(f,.23,.19,f,'triangle')
 if(b%2===1)sound(f*[4,6,8,12,8,6,9,8][Math.floor(b/2)%8],.27,.056)
}
function mode(next){
 status=next;document.body.dataset.mode=next;inputs.clear();touches.clear()
 $('home').hidden=$('foot').hidden=next!=='home'
 $('pause').hidden=$('hud').hidden=next!=='run'
 $('modal').hidden=next!=='modal'
 if(hum&&next!=='run'){hum.gain.cancelScheduledValues(audio.currentTime);hum.gain.value=0}
}
function best(update=0){
 const key='midnight-ramen-'+endless
 let n=update
 try{n=Math.max(update,Number(localStorage.getItem(key))||0);if(update)localStorage.setItem(key,n)}catch{}
 $('best').textContent=n?'BEST   '+n.toLocaleString()+' PTS':''
 return n
}
function home(){mode('home');best()}
function say(message,seconds=3){$('message').textContent=message;noticeEnd=game.time+seconds}
function announce(text,warning=false){
 $('callout').textContent=text;$('callout').style.color=warning?'#ff6857':'#80fcff'
 $('callout').animate([{opacity:.2,top:'24%'},{opacity:1,top:'21%'}],{duration:180})
 callEnd=game.time+1.38
}
function start(){
 audioStart();game=drive(3907+runId++,endless);mode('run');bank=0;beat=-1;callEnd=0
 say(mobile?'Steer with ◀ ▶  ·  Hold boost for speed':'A / D or ← → steer   ·   Space boosts   ·   S brakes',4.8)
 sound(140,.6,.16,420,'triangle')
}
function modal(tag,title,content,primary,action,secondary='Main menu',cancel=home){
 mode('modal');$('tag').textContent=tag;document.querySelector('h2').textContent=title
 document.querySelector('article').innerHTML=content
 $('yes').textContent=primary;$('yes').onclick=action;$('no').textContent=secondary;$('no').onclick=cancel
}
function guide(){
 modal('Driver handbook','Special delivery',`<p>Get the station crew their ramen before the last train leaves. In Endless mode, go as far as you can.</p>
 <p><b>${mobile?'◀ and ▶':'A / D or arrow keys'}</b> steer. The car accelerates automatically. Hold <b>${mobile?'Brake':'S or ↓'}</b> to slow down and <b>${mobile?'Boost':'Space'}</b> to burn boost.</p>
 <p>Pass close to traffic for boost and combo points. Gold bowls restore boost and broth. Sharp swerves spill soup. Crashes cost 18%. Empty bowl ends the run.</p>
 <p>Pause with Esc or the pause button.</p>`,'Start run',start,'Back')
}
function pause(){
 if(status==='run')modal('Delivery on hold','Paused','Your order is still hot.','Resume',()=>mode('run'))
 else if(status==='modal'&&$('yes').textContent==='Resume')$('yes').click()
}
function finish(){
 const g=game,win=g.result==='served',score=g.score+Math.floor(g.distance)+Math.round(g.soup*15)+(win?Math.ceil(g.left*75):0)
 const tag=win?(g.soup>90?'S CLASS  /  EXTRA HOT':g.soup>65?'A CLASS  /  DELIVERED':'B CLASS  /  DELIVERED'):endless?'Endless  /  Shift over':'Order failed'
 const title=win?'Made the train':g.result==='late'?'Train departed':'Out of broth'
 const line=win?'“You made it! I told the conductor to save you a seat.”':g.result==='late'?'“I can see the station from here. The train, however, is gone.”':'“We ordered ramen. You delivered a very interesting salad.”'
 modal(tag,title,`<p>${line}</p><p><b>${score.toLocaleString()} PTS</b> · Best ${best(score).toLocaleString()}</p><p>${(g.distance/1000).toFixed(2)} km · ${g.near} close passes · ${Math.ceil(g.soup)}% broth<br>${g.passes} overtakes in ${g.time.toFixed(1)} seconds</p>`,'Run again',start)
 sound(win?330:130,.8,.19,win?660:40)
}
$('start').onclick=start;$('help').onclick=guide;$('pause').onclick=pause
$('route').onclick=()=>{endless=!endless;$('choice').textContent=endless?'Endless':'Last train';$('route').querySelector('small').textContent=endless?'∞ KM':'3.6 KM';best()}
$('sound').onclick=()=>{muted=!muted;audioStart();$('sound').classList.toggle('muted',muted);sound(440,.2)}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
addEventListener('blur',()=>{if(status==='run')pause()})
addEventListener('keydown',e=>{
 if(e.code==='Escape'&&!e.repeat){if(status==='modal'&&$('yes').textContent==='Start run')home();else pause();return}
 if(e.code==='Enter'&&!e.repeat&&status==='home'&&document.activeElement===document.body){start();return}
 if(status!=='run')return
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
 inputs.add(e.code)
})
addEventListener('keyup',e=>inputs.delete(e.code))
for(const b of document.querySelectorAll('[data-code]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touches.set(e.pointerId,b.dataset.code)}
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>touches.delete(e.pointerId)
}
function active(...keys){return keys.some(k=>inputs.has(k)||[...touches.values()].includes(k))}
function tick(){
 const g=game,dash=g.dash
 g.tick(1/120,Number(active('ArrowRight','KeyD'))-Number(active('ArrowLeft','KeyA')),active('Space','ArrowUp','KeyW'),active('KeyS','ArrowDown'))
 if(!dash&&g.dash)sound(125,.42,.08,620,'triangle')
 for(const e of g.events){
  if(e==='crash'||e==='rail'){
   if(g.soup<=30)say('“That’s our last bowl. Easy on the steering!”')
   else if(g.soup>80)say('“Everything okay? I heard chopsticks.”',2.5)
   announce(e==='crash'?'Spill −18%':'Scrape −8%',true);sound(135,.35,.22,23,'sawtooth')
   $('flash').animate([{opacity:.48},{opacity:0}],{duration:415})
  }
  if(e==='near'){announce('Close pass ×'+g.combo);sound(510,.17,.13,680+90*g.combo)}
  if(e==='token'){announce('Broth + boost');sound(660,.21);sound(990,.24,.09,990,'sine',.09)}
  if(e==='zone'){announce(districts[g.zone]);say(['“Back on the loop. Try to keep it in the bowl.”','“The tunnel eats radio signals. And side mirrors.”','“I see the train! Tell me that’s you on the bridge.”'][g.zone])}
 }
 g.events.length=0
 if(!g.endless&&g.left>9.99&&g.left<=10)say('“Ten seconds! Platform three!”',2.4)
 if(g.result)finish()
}
function hud(){
 const g=game
 $('zone').textContent=districts[g.zone]
 $('distance').textContent=(endless?g.distance/1000:Math.max(0,lengthM-g.distance)/1000).toFixed(2)+' KM'
 $('progress').style.width=(endless?g.distance%3600:g.distance)/36+'%'
 $('clock').textContent=endless?Math.floor(g.time)+'s':Math.max(0,g.left).toFixed(1)
 $('clock').style.color=!endless&&g.left<12?'#ff5141':''
 $('speed').textContent=Math.round(g.speed*3.6)
 $('points').textContent=g.score.toLocaleString()
 $('boost').style.width=g.boost*100+'%'
 $('percent').textContent=Math.ceil(g.soup)+'%'
 const broth=$('soup').firstElementChild
 broth.style.transform='rotate('+g.tilt+'rad)';broth.style.top=100-g.soup*.87+'%'
 $('callout').hidden=g.time>=callEnd
 if(g.time>=noticeEnd)$('message').textContent=''
}
function frame(now){
 const dt=Math.min(.25,(now-stamp)/1000);stamp=now
 if(status==='run'){
  bank+=dt
  while(bank>=1/120&&status==='run'){tick();bank-=1/120}
  hud();if(status==='run')soundtrack()
 }
 const menu=status==='home'||status==='modal'&&$('yes').textContent==='Start run'
 render(game,menu?now/1000:game.time,menu,dt)
 requestAnimationFrame(frame)
}
best();requestAnimationFrame(frame)
