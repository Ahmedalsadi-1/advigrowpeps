export function zoom(v, x, y, factor){
  const k=Math.min(3,Math.max(.2,v.k*factor))
  return {x:x-(x-v.x)*k/v.k,y:y-(y-v.y)*k/v.k,k}
}
export function wire(a,b){
  const dir=b.x>=a.x?1:-1
  const x=a.x+dir*90, end=b.x-dir*90
  const bend=dir*Math.max(72,Math.abs(end-x)/2)
  return `M${x} ${a.y} C${x+bend} ${a.y} ${end-bend} ${b.y} ${end} ${b.y}`
}
export function bounds(nodes){
  if(!nodes.length) return [-200,-100,400,200]
  const xs=nodes.map(n=>n.x),ys=nodes.map(n=>n.y)
  const x=Math.min(...xs)-180,y=Math.min(...ys)-90
  return [x,y,Math.max(...xs)+180-x,Math.max(...ys)+90-y]
}
