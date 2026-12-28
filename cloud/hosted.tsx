import Studio from './Studio'
import './studio.css'
import React,{useState as state,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Plus,UserRound,LogOut,Search,ChevronLeft,Camera,LockKeyhole,SlidersHorizontal,Trash2,Check} from 'lucide-react'
import {motion} from 'motion/react'
import '@fontsource/inter/latin-400.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import './base.css'
const phone=location.hostname!=='127.0.0.1'
const token=location.hash.slice(1)
history.replaceState(null,'','/')
const categories=['Tops','Bottoms','Footwear','Traditional','Dresses','Outerwear','Accessories','Other']
const profile=Object.fromEntries('Location,Height,Weight,Build,Waist,Shoe size,Feet,Skin,Tops,Trousers,Office,Mundu,Style,Climate'.split(',').map(k=>[k,'']))
async function api(path,body?,method=body?'POST':'GET'){
 const form=body instanceof FormData
 const r=await fetch('/api/kinu?path='+encodeURIComponent(path),{method,headers:form?{'X-Kinu':'1'}:{'Content-Type':'application/json','X-Kinu':'1'},body:form?body:JSON.stringify(body)})
 if(!r.ok)throw Error(r.status===401?'Enter your private access key.':'Could not complete this request. Check your connection and retry.')
 if(path==='closet')return r.json()
}
async function readBitmap(file){
 try{return await createImageBitmap(file)}catch{
 const image=new Image(),url=URL.createObjectURL(file)
 try{image.src=url;await image.decode();return image}finally{URL.revokeObjectURL(url)}
 }
}
async function decode(file){
 let bitmap
 try{bitmap=await readBitmap(file)}catch{
 const convert=(await import('heic2any')).default
 bitmap=await readBitmap(await convert({blob:file,toType:'image/jpeg',quality:.96}) as Blob)}
 const c=document.createElement('canvas'),k=Math.min(1,1600/Math.max(bitmap.width,bitmap.height))
 c.width=bitmap.width*k;c.height=bitmap.height*k
 const ctx=c.getContext('2d');ctx.fillStyle='#faf9f6';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bitmap,0,0,c.width,c.height);bitmap.close?.()
 return c
}
// Only replace regions connected to the edges and close to the corner colours.
function clean(source,t){
 const c=source.cloneNode(),ctx=c.getContext('2d'),w=c.width,h=c.height,n=w*h
 ctx.drawImage(source,0,0)
 if(t){
 const im=ctx.getImageData(0,0,w,h),p=im.data,seen=new Uint8Array(n),q=new Int32Array(n)
 let a=0,b=0
 const refs=[0,w-1,n-w,n-1].map(i=>p.slice(i*4,i*4+3))
 function push(i){
 if(seen[i])return;seen[i]=1
 const j=i*4
 if(refs.some(v=>Math.max(Math.abs(p[j]-v[0]),Math.abs(p[j+1]-v[1]),Math.abs(p[j+2]-v[2]))<=t))q[b++]=i
 }
 for(let x=0;x<w;x++){push(x);push(n-w+x)}
 for(let y=0;y<h;y++){push(y*w);push(y*w+w-1)}
 while(a<b){const i=q[a++];p.set([248,247,244],i*4)
 if(i%w)push(i-1);if(i%w<w-1)push(i+1);if(i>=w)push(i-w);if(i<n-w)push(i+w)}
 ctx.putImageData(im,0,0)}
 return c.toDataURL('image/jpeg',.95)
}
function App(){
 const [page,openPage]=state('Closet'),[trip,remember]=state(null)
 async function saveTrip(value){await api('trip',{value});remember(value)}
 const [items,setItems]=state(null),[person,setPerson]=state(profile),[edit,set]=state(null),[pic,show]=state(null),[tone,adjust]=state(0),[busy,wait]=state(false),[err,error]=state(''),[q,search]=state(''),[tab,select]=state('All'),[filters,toggle]=state(false),[occasion,choose]=state(''),[sort,order]=state('Newest')
 const [editing,change]=state(false),[reading,scan]=state(false)
 function go(value=null){change(false);set(value);show(null);adjust(0);error('');scrollTo(0,0)}
 async function run(fn){wait(true);error('');try{await fn()}catch(e){error(e.message)}finally{wait(false)}}
 async function load(){
 const data=await api('closet');remember(data.trip||null)
 setItems(data.items.map(i=>({...JSON.parse(i.info),id:i.id})))
 if(data.profile.length)setPerson(JSON.parse(data.profile[0]))
 go()
 }
 useEffect(()=>{run(async()=>{if(token)await api('login',{key:token});await load()})},[])
 const alert=err&&<p role="alert">{err}</p>
 if(!items)return <main className="login"><LockKeyhole/><h1>KINU</h1>{busy?'Opening your wardrobe…':<form onSubmit={e=>{e.preventDefault();const key=e.currentTarget.elements.key.value.trim();run(async()=>{await api('login',{key});await load()})}}><label>Private access key<input name="key" type="password" autoComplete="current-password" required/></label><button className="solid w-full mt-6">Open closet</button>{alert}</form>}</main>
 const isProfile=edit?.profile===true
 const visible=items.filter(i=>(tab==='All'||tab===i.category)&&(!occasion||i.occasions?.toLowerCase().includes(occasion.toLowerCase()))&&Object.values(i).join(' ').toLowerCase().includes(q.toLowerCase()))
 if(sort==='A–Z')visible.sort((a,b)=>a.name.localeCompare(b.name))
 if(sort==='Oldest')visible.reverse()
 const add=()=>go({name:'',category:tab==='All'?'Tops':tab})
 async function upload(file){
 if(!file)return
 run(async()=>{
 if(file.size>30*1024*1024)throw Error('Choose a photo under 30 MB.')
 let canvas
 try{canvas=await decode(file)}catch{throw Error('Cannot read this photo. Try exporting it as JPEG.')}
 if(!edit.id){
 scan(true)
 try{
 const suggestion=await Promise.race([import('/recognize.mjs').then(m=>m.analyze(canvas)),new Promise((_,reject)=>setTimeout(reject,45000))])
 set({...edit,...suggestion})
 }catch{set({...edit,name:'New piece',category:'Other'})}
 finally{scan(false);change(false)}
 }
 const original=clean(canvas,0);show({canvas,file,original,preview:original});adjust(0)
 })
 }
 function save(e){
 e.preventDefault()
 if(busy)return
 run(async()=>{
 const {profile,id,...info}=edit
 if(isProfile)await api('profile',info)
 else{
 const data:any={id}
 if(pic){
 info.filename=pic.file.name
 data.rev=crypto.randomUUID().replaceAll('-','')
 data.parts=0
 for(const file of [pic.file,await (await fetch(pic.preview)).blob()]){
 for(let pos=0;pos<file.size;pos+=3000000){
 const r=await fetch('/api/kinu?path=chunk/'+data.rev+'/'+data.parts++,{method:'POST',headers:{'X-Kinu':'1','Content-Type':'application/octet-stream'},body:file.slice(pos,pos+3000000)})
 if(!r.ok)throw Error('Upload interrupted. Check your connection and retry.')
 }
 if(file===pic.file)data.originals=data.parts
 }
 }
 data.info=JSON.stringify(info);await api('save',data)
 }
 search('');select('All');choose('');await load()
 })
 }
 return <><header><div className="flex items-center justify-between"><button className="logo" onClick={()=>{openPage("Closet");go()}}>KINU</button><div className="flex items-center gap-5"><button onClick={()=>go({...person,profile:true})}><UserRound/>Profile</button><button aria-label="Sign out" onClick={()=>run(async()=>{await api('logout',{});setItems(null)})}><LogOut/></button></div></div></header>
 <motion.main key={edit?isProfile?'profile':'edit':'grid'} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}}>
 {!edit&&<div className="sections">{['Closet','Outfits','Trips','Gaps'].map(p=><button key={p} className={p===page?'active':''} onClick={()=>openPage(p)}>{p}</button>)}</div>}
 {!edit&&page!=='Closet'?<Studio page={page} items={items} saved={trip} save={saveTrip}/>:!edit?<><div className="flex justify-between items-center"><h1>My closet</h1><button className="solid" onClick={add}><Plus/> Add item</button></div>
 <div className="flex gap-3 items-center mb-8"><span>{items.length} approved</span><span>· {items.filter(i=>i.category==='Tops').length} tops · {items.filter(i=>i.category==='Bottoms').length} bottoms</span></div>
 {alert}
 {!items.length?<section className="hero"><div><small>01　 /　 GETTING STARTED</small><h2>Start with a favourite.</h2><p>Choose a shirt, a pair of shoes or your mundu. One clear photo is all you need.</p><button className="solid" onClick={add}><Camera/> Add your first piece</button></div><img src="/rack.svg" alt="Illustration of three hanging shirts"/></section>:
 <><div className="flex gap-3"><label className="search"><Search/><input aria-label="Search" placeholder="Search name, colour, fabric…" value={q} onChange={e=>search(e.target.value)}/></label><button onClick={()=>toggle(!filters)}><SlidersHorizontal/> Filters{occasion?' •':''}</button></div>
 {filters&&<div className="fields my-4"><label>Occasion<input value={occasion} onChange={e=>choose(e.target.value)}/></label><label>Sort<select value={sort} onChange={e=>order(e.target.value)}>{['Newest','Oldest','A–Z'].map(s=><option key={s}>{s}</option>)}</select></label></div>}
 <nav>{['All',...categories].map(c=><button key={c} className={tab===c?'active':''} onClick={()=>select(c)}>{c}</button>)}</nav>
 {!visible.length&&<p>No matching pieces.</p>}
 {categories.map(c=>{const group=visible.filter(i=>i.category===c);return group.length>0&&<section key={c}><h2>{c} <span>{group.length}</span></h2><div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">{group.map(i=><button className="card" key={i.id} onClick={()=>go(i)}><img loading="lazy" src={'/photo/'+i.id}/>{i.name}<span>{[i.colour,i.fit].filter(Boolean).join(' · ')}</span></button>)}</div></section>})}</>}
 </>:<>
 <button onClick={()=>go()} disabled={busy}><ChevronLeft/> My closet</button>
 <h1>{isProfile?'Style profile':edit.id?'Your piece':pic?'Review your piece':'Add a piece'}</h1>
 <form onSubmit={save} className={isProfile?'':(!pic&&!edit.id?'uploadOnly':'grid md:grid-cols-2 gap-9')}>
 {!isProfile&&<div>
 {pic?<><div className="grid grid-cols-2 gap-2">{['original','preview'].map(k=><div key={k}><img className="photo" src={pic[k]}/><small>{k==='original'?'ORIGINAL':'CLOSET PREVIEW'}</small></div>)}</div>
 <label className="mt-5">Background cleanup · {tone||'Off'}<input type="range" value={tone} min="0" max="85" onChange={e=>{const t=+e.target.value;adjust(t);show({...pic,preview:clean(pic.canvas,t)})}}/></label>
 <p>Check edges, prints and logos. Set to zero to keep the full photo.</p></>:edit.id&&<><img className="photo" src={'/photo/'+edit.id}/><a href={'/photo/'+edit.id+'?raw=true'} download={edit.filename}>Download original</a></>}
 <label className={pic||edit.id?'replace':'drop'}><Camera/>{reading?'Identifying your piece…':pic||edit.id?'Replace photo':'Choose a garment photo'}<input className="sr-only" type="file" accept="image/*" disabled={busy} onChange={e=>{upload(e.target.files[0]);e.target.value=''}}/></label>
 {!pic&&!edit.id&&<p>I’ll suggest the details from your photo. You can edit them before saving. For best results, lay one piece flat on a plain surface. Up to 30 MB.</p>}</div>}
 {!isProfile&&!pic&&!edit.id?alert:<div>{!isProfile&&<div className="reviewTitle"><small>{edit.id?'PIECE DETAILS':'SUGGESTED DETAILS'}</small><button type="button" disabled={busy} onClick={()=>change(!editing)}>{editing?'Done editing':'Edit details'}</button></div>}
 {!isProfile&&!editing?<div className="suggest"><h2>{edit.name}</h2>{['category','colour','season','occasions','fabric','fit','brand','size','notes'].filter(k=>edit[k]).map(k=><div key={k}><span>{k[0].toUpperCase()+k.slice(1)}</span>{edit[k]}</div>)}
 {!edit.id&&<p>{edit.category==='Other'?'I couldn’t identify the type confidently. Tap Edit details to correct it.':'Check the colour and category. Season and occasions are suggestions.'} You can add any missing details later.</p>}</div>:<div className="fields">{(isProfile?Object.keys(person):['name','category','colour','fabric','fit','season','occasions','brand','size','notes']).map(k=><label key={k}>{k[0].toUpperCase()+k.slice(1)}{k==='name'?' *':''}
 {k==='category'?<select value={edit[k]} onChange={e=>set({...edit,[k]:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select>:<input required={k==='name'} maxLength={180} placeholder={k==='name'?'Navy leaf shirt':k==='occasions'?'Office, social':'Optional'} value={edit[k]||''} onChange={e=>set({...edit,[k]:e.target.value})}/>}</label>)}</div>}
 {alert}{(isProfile||editing||pic||edit.id)&&<button className="solid w-full mt-6" disabled={busy||(!isProfile&&!edit.id&&!pic)||(!isProfile&&!edit.name.trim())}><Check/>{busy?'Working…':isProfile?'Save profile':pic?'Approve & save':'Save changes'}</button>}
 {edit.id&&<button type="button" disabled={busy} className="mt-5" onClick={()=>confirm('Delete this garment and both images?')&&run(async()=>{await api('item/'+edit.id,undefined,'DELETE');await load()})}><Trash2/> Delete item</button>}</div>}</form></>}
 <footer><LockKeyhole/> Private wardrobe · Encrypted cloud storage</footer></motion.main></>
}
createRoot(document.getElementById('root')).render(<App/>)
