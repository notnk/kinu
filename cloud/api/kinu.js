import {get,put,del,head} from '@vercel/blob'
import {createHmac,randomUUID,createCipheriv,createDecipheriv,randomBytes,timingSafeEqual} from 'node:crypto'
function mac(s){
 const secret=process.env.KINU_MASTER?.trim()
 if(!secret||secret.length!==64)throw Error('configuration')
 return createHmac('sha256',secret).update(s).digest()
}
function same(a,b){return timingSafeEqual(mac('check'+a),mac('check'+b))}
async function read(path){
 const b=await get(path,{access:'private',useCache:false})
 if(!b)return null
 const data=Buffer.from(await new Response(b.stream).arrayBuffer())
 const c=createDecipheriv('aes-256-gcm',mac('file:'+path),data.subarray(0,12))
 c.setAuthTag(data.subarray(12,28))
 return {data:Buffer.concat([c.update(data.subarray(28)),c.final()]),etag:b.blob.etag}
}
async function write(path,bytes,etag){
 const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',mac('file:'+path),iv)
 const body=Buffer.concat([c.update(bytes),c.final()])
 await put(path,Buffer.concat([iv,c.getAuthTag(),body]),{access:'private',addRandomSuffix:false,contentType:'application/octet-stream',...(etag?{allowOverwrite:true,ifMatch:etag}:{})})
}
function files(i){return Array.from({length:i.parts},(_,j)=>i.rev+'/'+j)}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const end=(status)=>{res.statusCode=status;res.end()}
 try{
 const path=req.query.path,method=req.method
 if(typeof path!=='string')return end(400)
 if(method!=='GET'&&req.headers['x-kinu']!=='1')return end(403)
 const cookie=(s,t)=>res.setHeader('Set-Cookie','__Host-kinu='+s+'; Path=/; Secure; SameSite=Strict; HttpOnly; Max-Age='+t)
 if(path==='login'&&method==='POST'){
  if(typeof req.body?.key!=='string'||!same(req.body.key,mac('login').toString('hex').slice(0,40)))return end(401)
  const ttl=60*86400,exp=Date.now()+ttl*1000
  cookie(exp+'.'+mac('session:'+exp).toString('hex'),ttl)
  return end(204)
 }
 const [expiry,sig]=(req.cookies['__Host-kinu']||'').split('.')
 if(!(Number(expiry)>Date.now())||!same(sig,mac('session:'+expiry).toString('hex')))return end(401)
 if(path==='logout'&&method==='POST'){cookie('',0);return end(204)}
 if(method==='POST'&&/^chunk\/[a-f0-9]{32}\/[0-9]{1,2}$/.test(path)){
  if(!Buffer.isBuffer(req.body)||req.body.length>3200000)return end(400)
  await write(path.slice(6),req.body);return end(204)
 }
 const record=await read('catalog')
 const catalog=record?JSON.parse(record.data.toString()):{profile:[],items:[]}
 const commit=async()=>{
 const tag=record?(await head('catalog')).etag:undefined
 const latest=await read('catalog')
 if(latest?.etag!==record?.etag||latest&&!latest.data.equals(record.data))throw Error('Concurrent edit')
 await write('catalog',Buffer.from(JSON.stringify(catalog)),tag)
 }
 if(path==='closet'&&method==='GET')return res.json(catalog)
 if(path==='trip'&&method==='POST'){
  const t=req.body.value
  if(t!==null&&(!t?.f?.destination||!Array.isArray(t.days)||!Array.isArray(t.packed)||t.days.length>31||JSON.stringify(t).length>100000))return end(400)
  catalog.trip=t;await commit();return end(204)
 }
 if(path==='profile'&&method==='POST'){
  catalog.profile=[JSON.stringify(req.body)];await commit();return end(204)
 }
 if(path==='save'&&method==='POST'){
  const {id,info,rev,parts,originals}=req.body
  const old=catalog.items.find(x=>x.id===id)
  if((id&&!old)||!JSON.parse(info).name?.trim())return end(400)
  let item={...old,id:id||randomUUID(),info}
  if(rev){
   if(!/^[a-f0-9]{32}$/.test(rev)||!Number.isInteger(parts)||!Number.isInteger(originals)||originals<1||parts<=originals||parts>20)return end(400)
   Object.assign(item,{rev,parts,originals})
  }else if(!old)return end(400)
  if(old)catalog.items[catalog.items.indexOf(old)]=item
  else catalog.items.unshift(item)
  await commit()
  if(old&&rev&&old.rev!==rev)await del(files(old))
  return end(204)
 }
 const item=catalog.items.find(x=>x.id===path.split('/')[1])
 if(!item)return end(404)
 if(method==='DELETE'&&path.startsWith('item/')){
  catalog.items=catalog.items.filter(i=>i!==item);await commit();await del(files(item));return end(204)
 }
 if(method==='GET'&&path.startsWith('photo/')){
  const raw=req.query.raw==='true'
  if(raw)res.setHeader('Content-Disposition','attachment')
  res.setHeader('Content-Type',raw?'application/octet-stream':'image/jpeg')
  for(const f of raw?files(item).slice(0,item.originals):files(item).slice(item.originals))res.write((await read(f)).data)
  return res.end()
 }
 return end(404)
 }catch(e){console.error('KINU operation failed',e.constructor.name);if(res.headersSent)res.destroy();else end(500)}
}
