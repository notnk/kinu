import {build} from 'esbuild'
import {copyFile,writeFile,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const path='public/model.onnx'
let model=await readFile(path).catch(()=>null)
if(!model){
 const r=await fetch('https://huggingface.co/louisJLN/yolo8-fashionpedia/resolve/main/results/yolov8n-fashionpedia-1.onnx')
 if(!r.ok)throw Error('Unable to fetch public model')
 model=Buffer.from(await r.arrayBuffer())
}
if(createHash('sha256').update(model).digest('hex')!=='6b581af3abe2b4ae97a84cbe9aef5ae37207a68ee966d22b0b8d7969d79e6920')throw Error('Unexpected model checksum')
await writeFile(path,model)
for(const file of ['ort.wasm.min.mjs','ort-wasm-simd-threaded.mjs','ort-wasm-simd-threaded.wasm']){
 await copyFile('node_modules/onnxruntime-web/dist/'+file,'public/'+file)
}
await build({entryPoints:{app:'hosted.tsx'},bundle:true,minify:true,external:['/recognize.mjs'],loader:{'.woff2':'file','.woff':'file'},outdir:'public'})
