import { NodeIO, getBounds } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { flatten, join, meshopt, prune, weld } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import sharp from 'sharp'
import { stat } from 'node:fs/promises'
import assert from 'node:assert/strict'

await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder
})
const input='assets/models/2023_porsche_911_gt3_rs.glb', output='public/gt3.glb'
const doc=await io.read(input), root=doc.getRoot()
const triangles=r=>r.listMeshes().flatMap(m=>m.listPrimitives()).reduce((s,p)=>s+p.getIndices().getCount()/3,0)
const initial=triangles(root)
const paint=root.listMaterials().find(m=>m.getName().endsWith('2023Paint_Material'))
paint.setBaseColorTexture(null).setBaseColorFactor([.008,.009,.012,1]).setMetallicFactor(.38).setRoughnessFactor(.21)
paint.getExtension('KHR_materials_clearcoat').setClearcoatRoughnessFactor(.095)
// Keep all paint sections individually addressable. Batch only wheel and brake fragments.
await doc.transform(flatten(), join({filter:n=>/Wheel1G|CalliperA/.test(n.getMesh()?.getName()??'')}),prune({keepAttributes:true}))
// The invisible manufacturer plate accounts for most of the PNG bytes.
for(const t of root.listTextures()){
  const [w,h]=t.getSize()
  if(w>1024)t.setImage(await sharp(t.getImage()).resize(512).png().toBuffer())
  else if(w>=256) {
    const png=await sharp(t.getImage()).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer()
    if(png.length<t.getImage().length)t.setImage(png)
  }
}
await doc.transform(weld(),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16,quantizeNormal:14,quantizeTexcoord:16,quantizationVolume:'scene'}))
await io.write(output,doc)
const result=(await io.read(output)).getRoot()
assert.equal(triangles(result),initial)
assert.equal(result.listMaterials().length,23)
console.log({bytes:(await stat(output)).size,triangles:initial,nodes:result.listNodes().length,meshes:result.listMeshes().length,bounds:getBounds(result.listScenes()[0]),asset:result.getAsset()})
for(const n of result.listNodes())if(n.getMesh())console.log(n.getName().slice(0,22),Object.values(getBounds(n)).flat().map(x=>x.toFixed(3)).join(' '))
