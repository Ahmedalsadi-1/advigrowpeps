import {zoom,wire,bounds} from './graph.mjs'
const $=s=>document.querySelector(s)
const svg=$('svg'), scene=$('#scene')
import {workspace,serialize,appendEdge} from './workspace.mjs'
const storageKey='canvas-wires.v1'
const picker=$('select')
const status=$('#status')
const initial={version:1,nodes:['Browser','Agent','Terminal','Notebook'].map((title,i)=>({
  id:String(i),shapeid:'shape:'+i,type:'text',title,
  meta:{canvasWires:{x:[0,300,600,300][i],y:[0,-90,0,100][i]}}
})),edges:[[0,1],[1,2],[1,3],[0,3]].map(([a,b],i)=>({
  id:'wire-'+i,fromnode:String(a),tonode:String(b)
}))}
let library={active:0,items:[{name:'Workspace 1',doc:initial}]}
let state,nodes,edges,previous
function load(doc){
  state=workspace(structuredClone(doc))
  ;({nodes,edges}=state)
  if(linking) toggle()
  fit()
}
function persist(){
  const doc=serialize(state)
  const item=library.items[library.active]
  if(JSON.stringify(item.doc)!==JSON.stringify(doc)){
    previous=item.doc
    item.doc=structuredClone(doc)
    $('#undo').disabled=false
  }
  try{
    localStorage.setItem(storageKey,JSON.stringify(library))
    status.textContent='Saved locally'
  }catch{status.textContent='Storage unavailable · Export JSON'}
}
function choose(i){
  library.active=i
  picker.replaceChildren(...library.items.map(({name},j)=>new Option(name,j)))
  picker.value=String(i)
  load(library.items[i].doc)
  persist()
  $('#undo').disabled=true
}
function create(name,doc){
  workspace(doc)
  library.items.push({name,doc})
  choose(library.items.length-1)
}
picker.onchange=()=>choose(+picker.value)
$('#new').onclick=()=>{
  const name=prompt('Workspace name','Workspace '+(library.items.length+1))?.trim()
  if(name) create(name,{version:1,nodes:[],edges:[]})
}
$('#undo').onclick=()=>{
  load(previous)
  persist()
  $('#undo').disabled=true
}
$('#open').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{
  const file=e.target.files[0]
  if(!file) return
  e.target.value=''
  try{
    if(file.size>8*1024*1024) throw Error('Choose a file under 8 MiB.')
    const imported=workspace(JSON.parse(await file.text()))
    create(file.name,serialize(imported))
  }catch(error){status.textContent=error instanceof SyntaxError?'Invalid JSON':error.message}
}
$('#json').onclick=()=>download(JSON.stringify(serialize(state)),'application/json','canvas.json')
let view, drag, linking=false, source=null
function shape(parent,name,attrs,text=''){
  const el=document.createElementNS(svg.namespaceURI,name)
  for(const [key,val] of Object.entries(attrs)) el.setAttribute(key,val)
  el.textContent=text
  parent.append(el)
  return el
}
function render(){
  scene.replaceChildren()
  scene.setAttribute('transform',`translate(${view.x} ${view.y}) scale(${view.k})`)
  $('pattern').setAttribute('patternTransform',scene.getAttribute('transform'))
  $('output').value=Math.round(view.k*100)+'%'
  const marker=shape(scene,'marker',{id:'arrow',markerWidth:7,markerHeight:7,refX:7,refY:3.5,orient:'auto'})
  shape(marker,'polygon',{points:'0,0 7,3.5 0,7',fill:'#8076cf'})
  edges.forEach(([a,b],i)=>{
    const line=shape(scene,'path',{d:wire(nodes[a],nodes[b]),fill:'none',stroke:'#8076cf','stroke-width':3,'marker-end':'url(#arrow)'})
    shape(line,'title',{},state.doc.edges[i].label||nodes[a].label+' → '+nodes[b].label)
  })
  for(const {id,x,y,label} of nodes){
    const g=shape(scene,'g',{'data-id':id,transform:`translate(${x} ${y})`,'font-family':'monospace'})
    shape(g,'rect',{x:-90,y:-45,width:180,height:90,rx:15,fill:'#fff',stroke:id===source?'#5044cc':'#dcdde5','stroke-width':2})
    shape(g,'circle',{cx:-66,cy:-20,r:6,fill:['#5146cc','#02a884','#f28a53','#d45a93'][id%4]})
    shape(g,'text',{x:-52,y:-16,'font-size':12,fill:'#62627c'},String(state.doc.nodes[id].type||'text').slice(0,10).toUpperCase()+' / '+String(id+1).padStart(2,'0'))
    shape(g,'text',{x:-72,y:18,'font-size':16,fill:'#252940'},Array.from(label).slice(0,14).join(''))
    shape(g,'title',{},label)
  }
}
function fit(){
  const [x,y,w,h]=bounds(nodes)
  const k=Math.max(.2,Math.min(1.25,innerWidth/w,(innerHeight-160)/h))
  view={k,x:innerWidth/2-(x+w/2)*k,y:innerHeight/2-(y+h/2)*k}
  render()
}
function toggle(){
  linking=!linking
  source=null
  $('#link').setAttribute('aria-pressed',linking)
  $('span').textContent=linking?'Choose two widgets':'Drag to move · Double-click to rename'
  render()
}
$('#link').onclick=toggle
$('#fit').onclick=fit
$('#add').onclick=()=>{
  const id=nodes.length
  if(id>=500){status.textContent='500 node limit';return}
  const key=crypto.randomUUID()
  state.doc.nodes.push({id:key,shapeid:'shape:'+key,type:'text',title:'Widget '+(id+1)})
  nodes.push({id,label:'Widget '+(id+1),x:(innerWidth/2-view.x)/view.k+20*(id%5),y:(innerHeight/2-view.y)/view.k+20*(id%5)})
  persist()
  render()
}
const target=e=>nodes[e.target.closest('[data-id]')?.dataset.id]
svg.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0) return
  const n=target(e)
  if(linking && n){
    if(source===null){source=n.id;render()}
    else {
      if(edges.length>=2000) status.textContent='2,000 edge limit'
      else if(appendEdge(state,source,n.id,crypto.randomUUID())) persist()
      toggle()
    }
    return
  }
  drag={n,x:e.clientX,y:e.clientY}
  svg.setPointerCapture(e.pointerId)
}
svg.onpointermove=e=>{
  if(!drag || !e.isPrimary) return
  const obj=drag.n??view, scale=drag.n?view.k:1
  obj.x+=(e.clientX-drag.x)/scale
  obj.y+=(e.clientY-drag.y)/scale
  drag.x=e.clientX
  drag.y=e.clientY
  render()
}
svg.onlostpointercapture=()=>{if(drag?.n) persist();drag=null}
svg.ondblclick=e=>{
  // Pointer capture retargets clicks to the root.
  const n=target({target:document.elementFromPoint(e.clientX,e.clientY)})
  if(!n || linking) return
  const value=prompt('Widget name',n.label)?.trim()
  if(value){n.label=state.doc.nodes[n.id].title=value;persist();render()}
}
function scale(f,x=innerWidth/2,y=innerHeight/2){
  view=zoom(view,x,y,f)
  render()
}
svg.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.001),e.clientX,e.clientY)}
$('#plus').onclick=()=>scale(1.2)
$('#minus').onclick=()=>scale(1/1.2)
$('#save').onclick=()=>{
  const doc=svg.cloneNode(false)
  doc.setAttribute('viewBox',bounds(nodes).join(' '))
  const group=scene.cloneNode(true)
  group.removeAttribute('transform')
  doc.append(group)
  download(new XMLSerializer().serializeToString(doc),'image/svg+xml','canvas.svg')
}
function download(text,type,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([text],{type}))
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
try{
  const saved=JSON.parse(localStorage.getItem(storageKey))
  if(saved){
    saved.items.forEach(item=>workspace(item.doc))
    if(saved.items[saved.active]) library=saved
  }
  choose(library.active)
}catch{
  load(initial)
  status.textContent='Storage unreadable · Export JSON'
}
