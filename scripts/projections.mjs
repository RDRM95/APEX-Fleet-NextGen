import { MeshoptSimplifier as meshopt } from 'meshoptimizer'

// Score each candidate by rendered silhouette, not vertex count. Deck,
// broadside and bow masks are all in the same unit-length projection.
function masks({vertices,indices},resolution) {
  const masks=Array.from({length:3},()=>new Uint8Array(resolution*resolution))
  const scale=resolution*.8
  const p=vertices.map(v=>v.slice(0,3).map(c=>resolution*.5+scale*c))
  for(let i=0;i<indices.length;i+=3) {
    const a=p[indices[i]], b=p[indices[i+1]], c=p[indices[i+2]]
    for(const [axis,x,y] of [[0,0,2],[1,2,1],[2,0,1]]){
      let left=a,mid=b,right=c
      if(left[y]>mid[y]) [left,mid]=[mid,left]
      if(mid[y]>right[y]) [mid,right]=[right,mid]
      if(left[y]>mid[y]) [left,mid]=[mid,left]
      for(let row=Math.ceil(left[y]-.5);row<right[y]-.5;row++){
        const h=row+.5
        const u=h<mid[y]?left:mid,v=h<mid[y]?mid:right
        const x0=left[x]+(right[x]-left[x])*(h-left[y])/(right[y]-left[y])
        const x1=u[x]+(v[x]-u[x])*(h-u[y])/(v[y]-u[y])
        const start=Math.ceil(Math.min(x0,x1)-.5),end=Math.ceil(Math.max(x0,x1)-.5)
        if(end>start) masks[axis].fill(1,row*resolution+start,row*resolution+end)
      }
    }
  }
  return masks
}
export function coverage(reference,resolution) {
  const ref=masks(reference,resolution)
  return model=>masks(model,resolution).map((mask,i)=>{
    let union=0,intersection=0
    for(let p=0;p<mask.length;p++){union+=mask[p]|ref[i][p];intersection+=mask[p]&ref[i][p]}
    return intersection/union
  })
}

function compact(base,indices) {
  const order=new Map(),vertices=[]
  indices=indices.map(index=>{
    if(!order.has(index)){
      order.set(index,vertices.length)
      vertices.push(base.vertices[index].slice())
    }
    return order.get(index)
  })
  const z=vertices.map(v=>v[2]),min=Math.min(...z),max=Math.max(...z)
  if(max-min<.65) return
  // Only the lower detail meshes may lose their last tiny extremity.
  // Preserve exact model length and the original world-space engine anchors.
  for(const v of vertices) v[2]=(v[2]-min)/(max-min)-.5
  return {vertices,indices}
}

export function chooseLod(base,budget) {
  if(base.indices.length<=budget*3) return base
  const xyz=Float32Array.from(base.vertices.flatMap(v=>v.slice(0,3)))
  const remap=meshopt.generatePositionRemap(xyz,3)
  const welded=base.indices.map(i=>remap[i])
  const score=coverage(base,budget>80?144:76)
  let best=-1,chosen
  function consider(indices){
    if(!indices.length||indices.length>budget*3)return
    const model=compact(base,indices)
    if(!model)return
    const [deck,side,bow]=score(model)
    const value=deck*.42+side*.35+bow*.23
    if(value>best) {best=value;chosen=model}
  }
  // Test both split material seams and position-only welds. Smooth shells
  // and multi-deck lofts have quite different behaviour at distant LODs.
  for(const input of [base.indices,welded]) {
    for(const flags of [['Permissive','Prune'],['Permissive','Prune','RegularizeLight']]){
      const [simplified]=meshopt.simplify(input,xyz,3,3*budget,1,flags)
      consider(simplified)
      if(best>.989) return chosen
    }
  }
  if(!chosen||best<.88){
    for(const s of [1,1.25,1.65,2.5,3.5]){
      const points=xyz.map((v,i)=>i%3===1?v*s:v)
      const [simplified]=meshopt.simplifySloppy(welded,points,3,null,budget*3,1)
      consider(simplified)
    }
  }
  if(!chosen) throw Error('No reduction within budget')
  if(!chosen.vertices.some(v=>v[9]+v[10]+v[11]>0)) {
    const brightest=base.vertices.reduce((a,b)=>a[9]+a[10]+a[11]>b[9]+b[10]+b[11]?a:b)
    const d=v=>(v[0]-brightest[0])**2+(v[1]-brightest[1])**2+(v[2]-brightest[2])**2
    const nearest=chosen.vertices.reduce((a,b)=>d(a)<d(b)?a:b)
    for(let j=9;j<12;j++) nearest[j]=brightest[j]*.24
  }
  return chosen
}
