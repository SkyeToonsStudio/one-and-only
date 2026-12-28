const $=id=>document.getElementById(id),game=$('game'),T=THREE
const renderer=new T.WebGLRenderer({alpha:true,antialias:true}),scene=new T.Scene,cam=new T.OrthographicCamera(-190,190,172,-172,1,1000)
game.append(renderer.domElement)
cam.position.set(180,-294,500);cam.lookAt(180,-168,14);cam.updateMatrixWorld()
const sun=new T.DirectionalLight(0xfff2dd,1.75);sun.position.set(-150,270,450);scene.add(sun,new T.HemisphereLight(0xfff9ed,0xc8edff,1.65))
const parts=Array.from({length:6},()=>new T.Group)
scene.add(...parts)
const tones=['#e54830','#008d86','#4864cc','#d63b80','#f08b0c']
for(const [i,c,v,f,name] of meshes){
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(f);g.computeVertexNormals()
 let color=c==='Maple'?'#efa962':c==='Ivory'?'#fff5d9':name.startsWith('Mast')?tones[i-1]:c
 let m=new T.Mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.72,flatShading:!i}))
 parts[i].add(m)
}
const tray=seats.map((_,i)=>[40+i*70,301])
function tile(i,x,y,z,k){
 let a=parts[i+1];a.position.set(x-k*seats[i][0],-y+k*seats[i][1],z-k*11);a.scale.setScalar(k)
}
function marker(x,y,r,color,z){
 let m=new T.Mesh(new T.CircleGeometry(r,64),new T.MeshBasicMaterial({color}));m.position.set(x,-y,z);scene.add(m);return m
}
const marks=tray.map(([x,y])=>marker(x,y,32,0x14607a,6))
const holes=seats.map(([x,y])=>marker(x-5,y+6,9,0xffdf7a,11.1))
let audio,active,queue=[],silent=false,serial=0
const cache={}, player=new Audio(),AC=window.AudioContext||window.webkitAudioContext
function face(id){
 for(let k of ['p','s']){$(k).src=k+(id===k?3:0)+'.png';$(k).classList.toggle('talk',id===k)}
}
function stop(){serial++;queue=[];player.pause();if(active&&active.buffer)active.stop();active=null;face('');light(0)}
function say(list,append=false){
 if(silent)return
 if(!append)stop()
 if(AC)try{audio??=new AC();audio.resume()}catch{}
 queue.push(...list)
 if(!active)next()
}
async function next(){
 let n=queue.shift(),ticket=serial
 if(!n){active=null;face('');light(0);return}
 if(!audio){
  active={};player.src=n+'.wav'
  player.onended=()=>{if(ticket===serial)next()}
  face(n<6?n%2?'p':'s':n===63?'p':'s');light(n)
  try{await player.play()}catch{if(ticket===serial){active=null;queue=[];face('');light(0)}}
  return
 }
 let node=active=audio.createBufferSource()
 try{
 cache[n]??=audio.decodeAudioData(Uint8Array.from(atob(voices[n]),x=>x.charCodeAt(0)).buffer)
 const decoded=await cache[n];if(ticket!==serial)return;node.buffer=decoded
 node.connect(audio.destination);face(n<6?n%2?'p':'s':n===63?'p':'s')
 node.onended=()=>{if(ticket===serial)next()};light(n);node.start()
 }catch(e){if(ticket===serial){active=null;face('');$('hint').textContent='Tap Hear it to try sound again.'}}
}
let skip=-1,order=[],used=[],full=[],picked=-1,drag=null,anim=[],buttons=[],lastMiss=false
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
function project(x,y,z){
 let p=new T.Vector3(x,-y,z).project(cam);return [(1+p.x)*50,(1-p.y)*50]
}
function draw(){renderer.render(scene,cam)}
new ResizeObserver(()=>{let w=Math.round(game.clientWidth*Math.min(2,devicePixelRatio));renderer.setSize(w,Math.round(w*344/380),false);draw()}).observe(game)
const nums=tray.map(([x,y],i)=>{
 let el=document.createElement('span'),[l,t]=project(x,y,7)
 el.className='num';el.style.left=l+'%';el.style.top=t+'%';el.setAttribute('aria-hidden','true');game.append(el);return el
})
function light(n){buttons.slice(5).forEach((b,i)=>b.classList.toggle('lit',order[n-1]===i))}
function update(){
 let n=full.filter(Boolean).length
 $('count').textContent=n===5?'5 × 1 = 5':n+' of 5 sails'
 $('again').textContent=n===5?'Play again':'Start over'
 $('hear').textContent=n===5?'▶ Count again':'▶ Hear it'
 for(let i=0;i<5;i++){
 nums[i].textContent=used[i]?String(used[i]):"";buttons[i].disabled=false;buttons[i].ariaLabel=used[i]?"Hear number "+used[i]:"Sail "+(i+1);buttons[i].setAttribute('aria-pressed',picked===i)
 buttons[5+i].setAttribute('aria-label','Boat '+(i+1)+(full[i]?', already has a sail':', add a sail'))
 marks[i].material.color.set(i===picked?0xffb422:0x14607a)
 holes[i].visible=!full[i]
 }
 draw()
}
function home(i){tile(i,...tray[i],7,.74)}
function reset(){
 stop();order=[];anim=[];used=[];full=[];picked=-1;drag=null;lastMiss=false
 tray.forEach((_,i)=>home(i));$('hint').innerHTML='Drag a sail or tap a boat.<br>One sail for each boat!';update()
}
function select(i){picked=i;$('hint').textContent='Now choose an empty boat.';update()}
function place(j,i=picked,from){
 if(drag||full.filter(Boolean).length===5)return
 if(i<0)i=tray.findIndex((_,k)=>!used[k])
 if(j<0||full[j]){
 home(i);select(i);$('hint').textContent=j<0?'Try a yellow dot on a boat.':'That boat has a sail. Find an empty one!'
 lastMiss=true;return
 }
 if(used[i])return
 order.push(j);used[i]=order.length;full[j]=true;picked=-1;lastMiss=false
 let n=full.filter(Boolean).length
 $('hint').textContent=n===5?'Five boats, one sail each. Five sails!':n===4?'One boat still needs a sail!':'Find another empty boat.'
 say(n===5?[5,63,62]:[n],!!active&&active.lesson!==true)
 anim.push({i,j,from:from||tray[i],t:performance.now(),dragged:!!from})
 update();if(anim.length===1)requestAnimationFrame(frame)
}
function frame(t){
 anim=anim.filter(({i,j,from,t:start,dragged})=>{
 let a=reduced?1:Math.max(0,Math.min(1,(t-start)/370)),u=a*a*(3-2*a)
 let [x,y]=seats[j].map((v,k)=>from[k]*(1-u)+v*u)
 tile(i,x,y,11+Math.sin(a*Math.PI)*32+(dragged?22:0)*(1-u),dragged?1:.74+.26*u)
 return a<1
 });draw();if(anim.length)requestAnimationFrame(frame)
}
for(let k=0;k<10;k++){
 let i=k%5,b=document.createElement('button'),[x,y]=k<5?tray[i]:seats[i],pos=project(x,y,16)
 b.style.cssText='left:'+pos[0]+'%;top:'+pos[1]+'%;width:'+(k<5?17:25)+'%;height:'+(k<5?18:28)+'%'
 b.ariaLabel='Sail '+(i+1);buttons.push(b);game.append(b)
 b.onclick=e=>{if(k===skip&&e.detail){skip=-1;return}if(k>=5)place(i);else if(used[i]){if(silent)$('sound').click();say([used[i]])}else if(!e.detail)select(i)}
 if(k<5)b.onpointerdown=e=>{
 skip=-1;if(drag||used[i])return
 skip=-1;b.setPointerCapture(e.pointerId);drag={i,x:e.clientX,y:e.clientY,id:e.pointerId};select(i)
 }
}
game.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5&&!drag.pos)return
 let r=game.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
 drag.pos=[x*380,168+(y-.5)*344/.968+5];tile(drag.i,...drag.pos,33,1);draw()
}
game.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 let {i,pos}=drag;drag=null;if(!pos)return
 let j=seats.findIndex(([x,y])=>Math.abs(x-pos[0])<52&&Math.abs(y+6-pos[1])<55)
 skip=i;setTimeout(()=>skip=-1,180);place(j,i,pos)
}
game.onpointercancel=()=>{if(drag){home(drag.i);drag=null;draw()}}
$('again').onclick=reset
$('sound').onclick=()=>{silent=!silent;stop();$('sound').textContent=silent?'Sound off':'Sound on'}
$('hear').onclick=()=>{
 if(silent)$('sound').click()
 let n=full.filter(Boolean).length
 say(n===5?[1,2,3,4,5,63,62]:[n||lastMiss?61:60]);if(active)active.lesson=true
}
reset()
