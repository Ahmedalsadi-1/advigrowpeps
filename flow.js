(()=>{
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 const stage=document.querySelector('.stage')
 const panels=[...document.querySelectorAll('.sequence>*,.story-part>.caseHero')]
 const after=document.querySelector('.repo-section')
 const bar=document.createElement('div')
 bar.className='progress'
 bar.setAttribute('aria-hidden','true')
 document.body.append(bar)
 let raf=0
 const clamp=v=>Math.max(0,Math.min(1,v))
 const set=(node,p,v)=>{if(node&&node.style[p]!==v)node.style[p]=v}
 function measure(){
  raf=0
  const h=innerHeight
  const progress=clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-h))
  bar.style.scale=progress.toFixed(4)+' 1'
  if(!panels.length||media.matches)return
  // Read geometry before writing transforms. The scroll position is never set here.
  const frames=panels.map((panel,i)=>{
   const rect=panel.getBoundingClientRect()
   const next=stage?panels[i+1]||after:panel.nextElementSibling
   const top=next.getBoundingClientRect().top
   return {rect,top}
  })
  panels.forEach((panel,i)=>{
   const {rect,top}=frames[i]
   const last=panel.dataset.state
   const off=rect.top>=h?'below':top<=0?'above':''
   if(off&&last===off)return
   panel.dataset.state=off
   const enter=clamp(rect.top/h)
   const exit=clamp(1-top/h)
   panel.style.setProperty('--dim',String(.56*exit))
   const title=panel.querySelector('.identity,.folio-copy,.caseIntro')
   const visual=panel.querySelector('.scene,.folio-visual,.cover')
   set(title,'translate','0 '+(h*(.11*enter-.095*exit)).toFixed(2)+'px')
   set(title,'opacity',String(1-.72*clamp((enter-.32)/.68)))
   set(visual,'scale',(1+.12*enter+.11*exit).toFixed(4))
   if(panel.classList.contains('plaque')){
    const curve=Math.round(h*.095*enter)
    panel.style.borderRadius=curve+'px '+curve+'px 0 0'
    set(panel.querySelector('.swatch'),'translate','0 '+(h*.17*enter)+'px')
   }
  })
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(measure)}
 function resize(){
  for(const el of panels){
   el.style.setProperty('--stop',Math.min(0,innerHeight-el.offsetHeight)+'px')
   el.dataset.state=''
   if(media.matches){
    el.style.removeProperty('--dim')
    el.style.borderRadius=''
    el.querySelectorAll('.scene,.identity,.folio-copy,.folio-visual,.caseIntro,.cover,.swatch').forEach(child=>{child.style.scale='';child.style.opacity='';child.style.translate=''})
   }
  }
  schedule()
 }
 function rotate(){
  const offset=Number(stage.dataset.offset||0)
  const cards=panels.slice(1).sort((a,b)=>Number(a.dataset.number)-Number(b.dataset.number))
  panels.splice(1,cards.length,...cards.slice(offset),...cards.slice(0,offset))
  panels.forEach((item,n)=>{item.style.order=n;item.style.zIndex=n;item.dataset.state=''})
  stage.querySelector('.dive').href='#'+panels[1].id
  schedule()
 }
 if(stage){
  panels.forEach((item,i)=>item.dataset.number=i)
  rotate()
  new MutationObserver(rotate).observe(stage,{attributes:true,attributeFilter:['data-offset']})
 }
 const bounds=new ResizeObserver(resize)
 panels.forEach(p=>bounds.observe(p))
 addEventListener('scroll',schedule,{passive:true})
 addEventListener('resize',resize,{passive:true})
 addEventListener('pageshow',resize)
 media.addEventListener('change',resize)
 resize()
})()
