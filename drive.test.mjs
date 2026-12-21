import test from 'node:test'
import assert from 'node:assert/strict'
import {drive,lanes} from './drive.mjs'
const step=(g,steer=0,b=false,brake=false)=>g.tick(1/120,steer,b,brake)
function run(seed){
 const g=drive(seed)
 let steer=0
 for(let i=0;!g.result&&i<11000;i++){
  if(i%18===0){
   const cars=g.objects.filter(o=>o.kind==='car'&&!o.done&&o.z>g.distance-3&&o.z<g.distance+38)
   const aim=lanes.slice().sort((a,b)=>Math.abs(a-g.x)-Math.abs(b-g.x)).find(x=>cars.every(o=>Math.abs(o.x-x)>2))
   const offset=aim-g.x-g.vx*.08
   steer=Math.abs(offset)>.6?Math.sign(offset):0
  }
  step(g,steer,g.boost>.3)
 }
 return g
}
test('delivery is achievable on multiple courses',()=>{
 const results=Array.from({length:10},(_,i)=>run(3907+i))
 console.log(results.map(g=>[g.result,g.near,Math.round(g.time),Math.round(g.soup)]))
 assert.ok(results[0].result==='served')
 assert.ok(results.filter(g=>g.result==='served').length>=7)
})
test('close passes charge boost and collisions spill once',()=>{
 const g=drive()
 g.objects=[{kind:'car',x:-.8,z:1,v:0},{kind:'car',x:1.9,z:15,v:0}]
 for(let j=0;j<100;j++)step(g)
 assert.equal(g.near,1);assert.equal(g.soup,82);assert.ok(g.boost>.6)
})
test('quick reversals spill while cruising cleanly does not',()=>{
 const g=drive();g.next=5000
 for(let j=0;j<400;j++)step(g)
 assert.equal(g.soup,100)
 for(let j=0;j<800;j++)step(g,Math.sign(Math.sin(j/24)))
 assert.ok(g.soup<100)
})
test('missed train ends delivery only',()=>{
 for(const endless of [true,false]){
  const g=drive(42,endless);g.left=.001;step(g)
  assert.equal(g.result,endless?undefined:'late')
 }
})
test('pickup restores broth, empty bowl ends run',()=>{
 const g=drive();g.soup=8
 g.objects=[{kind:'token',z:.2,x:1.9,v:0}];step(g);assert.equal(g.soup,12)
 g.objects.push({kind:'car',z:2,x:1.9,v:0});step(g);assert.equal(g.result,'empty')
})
