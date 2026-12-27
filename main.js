const one=(s,root=document)=>root.querySelector(s)
const all=(s,root=document)=>Array.from(root.querySelectorAll(s))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const menu=one('.menu')
function openNav(state){
 document.body.classList.toggle('open',state)
 menu.setAttribute('aria-expanded',state)
 document.querySelectorAll('main,footer').forEach(el=>el.inert=state)
}
menu.onclick=()=>openNav(!document.body.classList.contains('open'))
one('nav').onclick=()=>openNav(false)
addEventListener('keydown',event=>{
 if(event.key==='Escape'&&document.body.classList.contains('open')){openNav(false);menu.focus()}
})
matchMedia('(max-width:760px)').onchange=()=>openNav(false)
window.addEventListener('pageshow',()=>openNav(false))

function remember(fields){
 try{history.replaceState({...history.state,...fields},'')}catch{}
}
function gallery(){
 const slide=all('.slide'),stage=one('.stage'),dots=all('.strip button'),row=all('.row')
 const tiles=stage?dots:row
 const wrap=i=>(i+tiles.length)%tiles.length
 let current=0
 function select(i){
  i=wrap(i)
  if(current===i)return
  slide[current].classList.remove('shown')
  slide[i].classList.add('shown')
  current=i
  remember({project:i})
  if(!stage)return
  stage.dataset.offset=current
  dots.forEach((b,j)=>b.setAttribute('aria-pressed',j===current))
  const link=one('.current')
  link.href=dots[i].dataset.link
  one('span',link).textContent=dots[i].getAttribute('aria-label').slice(5)
  one('#count').textContent='0'+(i+1)+' / 0'+tiles.length
  if(!reduced.matches)link.animate([{opacity:.35,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:210})
 }
 document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||document.body.classList.contains('open'))return
  if(stage&&scrollY>stage.offsetHeight*.65)return
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  select(current+(e.key==='ArrowLeft'?-1:1))
  if(!stage||dots.includes(document.activeElement))tiles[current].focus({preventScroll:!!stage})
 })
 if(tiles[history.state?.project])select(history.state.project)
 if(!stage){
  row.forEach((el,i)=>{
   el.onpointerenter=e=>{if(e.pointerType==='mouse')select(i)}
   el.onfocus=()=>select(i)
  })
  const modes=all('.modes button')
  const setMode=i=>{
   const b=modes[i]
   one('.rows').classList.toggle('grid',!!i)
   modes.forEach(btn=>btn.setAttribute('aria-pressed',b===btn))
  }
  setMode(history.state?.layout===1?1:0)
  modes.forEach((b,i)=>b.onclick=()=>{
   if(b.getAttribute('aria-pressed')==='true')return
   remember({layout:i})
   setMode(i)
   if(!reduced.matches)one('.rows').animate([{opacity:.3,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'})
  })
  return
 }
 dots.forEach((b,i)=>b.onclick=()=>select(i))
 let grip=null,preview=null,ignoreClick=false
 function restore(){
  slide.forEach(el=>{el.classList.remove('moving');el.removeAttribute('style')})
  preview=null
 }
 function scrub(delta){
  const at=wrap(current+(delta<0?1:-1))
  if(preview!==at){
   restore()
   slide.forEach(el=>el.getAnimations().forEach(anim=>anim.cancel()))
   preview=at
   slide[at].classList.add('moving')
   slide[current].classList.add('moving')
  }
  const strength=Math.min(1,Math.abs(delta)/Math.min(stage.clientWidth*.55,370))
  const shift=Math.sign(delta)*strength*3
  const a=slide[current],b=slide[at]
  b.style.zIndex=2
  b.style.opacity=strength
  if(reduced.matches)return
  a.style.transform='translateX('+shift+'%) scale('+(1+.082*strength)+')'
  b.style.transform='translateX('+(shift-Math.sign(delta)*3)+'%) scale('+(1+.082*(1-strength))+')'
 }
 function settle(commit){
  if(preview===null)return
  const old=current,next=preview
  const styles=[old,next].map(i=>[slide[i].style.transform,Number(slide[i].style.opacity||1)])
  restore()
  if(commit)select(next)
  if(reduced.matches)return
  ;[old,next].forEach((i,j)=>{
   const el=slide[i]
   const fx=el.animate([{transform:styles[j][0],opacity:styles[j][1],zIndex:j+2},{transform:'none',opacity:i===current?1:0,zIndex:j+2}],{duration:220,easing:'cubic-bezier(.19,.7,.23,1)'})
   fx.onfinish=()=>fx.cancel()
  })
 }
 stage.addEventListener('click',e=>{
  if(ignoreClick && e.detail>0){e.preventDefault();e.stopPropagation();ignoreClick=false}
 },true)
 stage.addEventListener('dragstart',e=>e.preventDefault())
 stage.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return
  ignoreClick=false
  grip={x:e.clientX,y:e.clientY,t:e.timeStamp,id:e.pointerId}
  const target=e.target.closest('a,button')||stage
  target.setPointerCapture(e.pointerId)
 })
 stage.addEventListener('pointermove',e=>{
  if(!grip||grip.id!==e.pointerId)return
  const dx=e.clientX-grip.x,dy=e.clientY-grip.y
  if(preview===null){
   if(Math.abs(dy)>6&&Math.abs(dy)>Math.abs(dx)){grip=null;return}
   if(Math.abs(dx)<6||Math.abs(dx)<Math.abs(dy)*1.12)return
   stage.classList.add('dragging')
   ignoreClick=true
  }
  scrub(dx)
 })
 function finish(e){
  if(!grip||e.pointerId!==grip.id)return
  const dist=Math.abs(e.clientX-grip.x)
  if(preview!==null&&e.type==='pointerup'&&dist>4)scrub(e.clientX-grip.x)
  const quick=dist>12&&dist/(e.timeStamp-grip.t)>.28
  settle(e.type==='pointerup'&&(dist>Math.min(50,stage.offsetWidth*.1)||quick))
  stage.classList.remove('dragging')
  grip=null
 }
 ;['pointerup','lostpointercapture','pointercancel'].forEach(t=>stage.addEventListener(t,finish))
 // Group horizontal trackpad momentum into one selection, leave vertical scrolling native.
 let total=0,locked=false,reset
 stage.addEventListener('wheel',e=>{
  if(e.ctrlKey||!e.deltaX||Math.abs(e.deltaX)<Math.abs(e.deltaY)*1.35||grip)return
  // Consume only a horizontal gallery gesture so Chrome releases the next vertical one.
  if(e.cancelable)e.preventDefault()
  clearTimeout(reset)
  reset=setTimeout(()=>{total=0;locked=false},155)
  if(Math.sign(total)!==Math.sign(e.deltaX)&&Math.abs(e.deltaX)>14){locked=false;total=0}
  if(locked)return
  total+=e.deltaX
  if(Math.abs(total)>32){select(current+Math.sign(total));locked=true}
 },{passive:false})
}
if(one('.scene'))gallery()

const copy=one('#copy')
if(copy)copy.onclick=async()=>{
 const address=one('a[href^="mailto:"]').textContent
 try{await navigator.clipboard.writeText(address);copy.textContent='Copied'}
 catch{getSelection().selectAllChildren(one('a[href^="mailto:"]'));copy.textContent='Email selected'}
 setTimeout(()=>copy.textContent='Copy email',2100)
}
const film=one('.workspace .film')
if(film){
 const items=all('figure',film)
 const buttons=all('.switch button')
 const step=()=>items[1].offsetLeft-items[0].offsetLeft
 buttons.forEach((b,i)=>b.onclick=()=>film.scrollTo({left:i*step(),behavior:reduced.matches?'instant':'smooth'}))
 const mark=()=>{
  const i=Math.round(film.scrollLeft/step())
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 }
 film.addEventListener('scroll',mark,{passive:true})
 const zoom=one('#zoom')
 items.forEach(item=>one('.zoom',item).onclick=()=>{
  const big=one('img',zoom),thumb=one('img',item)
  big.src=thumb.src
  big.alt=thumb.alt
  zoom.showModal()
  one('div',zoom).scrollLeft=(big.offsetWidth-zoom.clientWidth)/2
 })
 one('button',zoom).onclick=()=>zoom.close()
}
for(const box of all('.scaled,#editor')){
 const frame=one('iframe',box)
 if(box.id==='editor'){
  function resize(){
   const body=frame.contentDocument?.body
   if(body)new ResizeObserver(()=>{frame.style.height=Math.ceil(body.getBoundingClientRect().height)+2+'px'}).observe(body)
  }
  if(frame.contentDocument?.querySelector('main'))resize()
  else frame.addEventListener('load',resize)
 }else{
  const shell=box.closest('.device'),preview=one('.browser',shell),modes=all('button',shell)
  const scale=()=>{frame.style.transform='scale('+box.clientWidth/frame.offsetWidth+')'}
  new ResizeObserver(scale).observe(box)
  modes.forEach((mode,i)=>mode.onclick=()=>{
   preview.classList.toggle('phone',!!i)
   modes.forEach(b=>b.setAttribute('aria-pressed',b===mode))
   scale()
  })
 }
}
// Move only the matching artwork between pages. Leave text at its natural size.
const caseKeys=['kronos','ime','motion','before-coffee','damascus']
function key(url){
 if(!url)return ''
 return new URL(url).pathname.split('/').pop().replace(/\.html$/,'')||'index'
}
function transfer(event,other){
 const vt=event.viewTransition
 if(!vt||reduced.matches)return
 const here=key(location.href)
 if(!caseKeys.includes(here)&&!caseKeys.includes(other))return
 const visible=el=>{
  const r=el?.getBoundingClientRect()
  return r&&r.bottom>innerHeight*.13&&r.top<innerHeight*.87&&r.width>innerWidth*.18
 }
 const groups=[]
 if(caseKeys.includes(here)){
  if(caseKeys.includes(other)&&visible(one('.next .'+other))){
   groups.push([one('.next img'),'art'],[one('.next div'),'legend'])
  }else if(visible(one('.caseHero .cover'))){
   groups.push([one('.caseHero .cover'),'art'],[one('.caseIntro'),'caption'])
  }
 }else if(caseKeys.includes(other)){
  const art=all('.stage .shown.'+other+',.rows.grid .'+other+',.tile .'+other+',.showcase-'+other+' .scenery').find(visible)
  if(art){
   groups.push([art,'art'])
   if(art.closest('.stage'))groups.push([one('.identity'),'caption'],[one('.rail'),'strip'])
  }
 }
 if(!groups.length)return
 for(const [el,tag] of groups)el.style.viewTransitionName=tag
 const release=()=>groups.forEach(([el])=>el.style.removeProperty('view-transition-name'))
 vt.ready.catch(()=>{})
 vt.finished.then(release,release)
}
addEventListener('pageswap',e=>transfer(e,key(e.activation?.entry?.url)))
addEventListener('pagereveal',e=>transfer(e,key(window.navigation?.activation?.from?.url)))

// Warm up local pages only for a link that's about to be followed.
const warmed=new Set()
function prepare(e){
 const a=e.target.closest('a')
 if(!a||a.origin!==location.origin||!a.pathname.endsWith('.html')||a.pathname===location.pathname||warmed.has(a.pathname)||navigator.connection?.saveData)return
 const hint=document.createElement('link')
 hint.rel='prefetch'
 hint.href=a.pathname
 document.head.append(hint)
 warmed.add(a.pathname)
}
document.addEventListener('pointerover',prepare,{passive:true})
document.addEventListener('focusin',prepare)
