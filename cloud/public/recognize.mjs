// Fashionpedia detector and pixel sampling run on the device.
import * as ort from './ort.wasm.min.mjs'
ort.env.wasm.numThreads=1
ort.env.wasm.wasmPaths=location.origin+'/'
let session
const types='shirt|T-shirt|sweater|cardigan|jacket|vest|trousers|shorts|skirt|coat|dress|jumpsuit|cape|glasses|hat|headband|tie|gloves|watch|belt|leg warmers|tights|socks|shoes|bag|scarf|umbrella'.split('|')
const groups='000220111233244444444445444'
const labels=['Tops','Bottoms','Outerwear','Dresses','Accessories','Footwear']
function colour(r,g,b){
 const hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo
 if(hi<42)return 'Black'
 if(d<Math.max(12,hi*.1))return hi>211?'White':hi<90?'Charcoal':'Grey'
 const h=((hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360
 if(h<14||h>=342)return hi<125?'Burgundy':lo>125?'Pink':'Red'
 if(h<46)return hi<155?'Brown':d<85?'Beige':'Orange'
 if(h<75)return d<60?'Cream':hi<155?'Olive':'Yellow'
 if(h<163)return h<95&&hi<165?'Olive':'Green'
 if(h<195)return 'Teal'
 if(h<258)return hi<125?'Navy':lo>120?'Light blue':'Blue'
 return h<317?'Purple':'Pink'
}
export async function analyze(src){
 const c=document.createElement('canvas');c.width=c.height=640
 const ctx=c.getContext('2d'),k=640/Math.max(src.width,src.height),w=k*src.width,h=k*src.height
 ctx.fillStyle='#727272';ctx.fillRect(0,0,640,640)
 ctx.drawImage(src,(640-w)/2,(640-h)/2,w,h)
 const p=ctx.getImageData(0,0,640,640).data,N=640*640,f=new Float32Array(N*3)
 for(let i=0;i<N;i++)for(let j=0;j<3;j++)f[i+j*N]=p[i*4+j]/255
 let best=0,id=-1,box=[320,320,w*.65,h*.65]
 try{
 session??=ort.InferenceSession.create('/model.onnx',{executionProviders:['wasm']})
 const m=await session,r=await m.run({images:new ort.Tensor('float32',f,[1,3,640,640])})
 const a=r.output0.data,n=r.output0.dims[2]
 for(let j=0;j<types.length;j++)for(let i=0;i<n;i++){
 const score=a[(4+j)*n+i]*Math.pow(Math.min(1,a[2*n+i]*a[3*n+i]/(w*h)),.22)
 if(score>best&&a[(4+j)*n+i]>.23){best=score;id=j;box=[a[i],a[n+i],a[2*n+i],a[3*n+i]]}
 }
 }catch{session=null}
 const [x,y,bw,bh]=box,votes={}
 for(let u=-32;u<=32;u++)for(let v=-32;v<=32;v++){
 const px=Math.round(x+u*bw/100),py=Math.round(y+v*bh/100)
 if(px<0||px>=640||py<0||py>=640)continue
 const i=4*(py*640+px),name=colour(p[i],p[i+1],p[i+2])
 votes[name]=(votes[name]||0)+1
 }
 const shade=Object.keys(votes).sort((a,b)=>votes[b]-votes[a])[0]||''
 const category=labels[Number(groups[id])]||'Other'
 const season=id<0?'':[2,3,4,9,12,20,25].includes(id)?'Cool weather':[1,5,7,8,10,14].includes(id)?'Warm weather':'All seasons'
 const occasions=id<0?'':[0,3,4,6,9,16,18,19].includes(id)?'Office, social':'Everyday, social'
 return {name:[shade,types[id]||'piece'].join(' ').trim(),colour:shade,category,season,occasions}
}
