const object = v => v && typeof v==='object' && !Array.isArray(v)
const invalid = message => { throw Error(message) }
const key = s => typeof s==='string' && s.trim().length>0
const coord = n => Number.isFinite(n) && Math.abs(n)<=1e7

// Accept CanvasLoadResponse, CanvasSnapshotResponse, or a raw CanvasDocument.
export function workspace(input){
  const raw=input?.document ?? input
  if(!object(raw)) invalid('Expected a canvas document.')
  const snapshot=typeof raw.summary==='string' && 'nodes' in raw
  if(raw.version!==1 && !snapshot) invalid('Expected a version 1 document or a wsh snapshot.')
  const doc=snapshot?{version:1,nodes:raw.nodes,edges:raw.edges}:{...raw}
  doc.nodes??=[]
  doc.edges??=[]
  if(!Array.isArray(doc.nodes)||doc.nodes.length>500) invalid('Expected up to 500 nodes.')
  if(!Array.isArray(doc.edges)||doc.edges.length>2000) invalid('Expected up to 2,000 edges.')
  const ids=new Map()
  const nodes=doc.nodes.map((node,id)=>{
    if(!key(node?.id)||ids.has(node.id)) invalid('Missing or duplicate node ID.')
    if(node.meta!=null&&!object(node.meta)) invalid('Invalid node metadata.')
    ids.set(node.id,id)
    const pos=node.meta?.canvasWires
    const placed=coord(pos?.x)&&coord(pos?.y)
    return {id,label:key(node.title)?node.title:node.id,
      x:placed?pos.x:(id%4)*260,y:placed?pos.y:Math.floor(id/4)*160}
  })
  const edges=doc.edges.map(edge=>{
    if(!ids.has(edge?.fromnode)||!ids.has(edge?.tonode)) invalid('Edge references a missing node.')
    return [ids.get(edge.fromnode),ids.get(edge.tonode)]
  })
  return {doc,nodes,edges}
}

export function serialize({doc,nodes}){
  return {...doc,nodes:nodes.map(({x,y},i)=>{
    const node=doc.nodes[i]
    return {...node,meta:{...node.meta,canvasWires:{x,y}}}
  })}
}

export function appendEdge(state,a,b,id){
  if(a===b || state.edges.some(([from,to])=>from===a&&to===b)) return false
  const {nodes,edges}=state.doc
  edges.push({id,shapeid:id,fromnode:nodes[a].id,tonode:nodes[b].id})
  state.edges.push([a,b])
  return true
}
