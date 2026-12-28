import React,{useState as state} from 'react'
import {RefreshCw,ArrowLeftRight,Check} from 'lucide-react'
import {pairs,gaps,plan,modes,modeFor,wet} from './style-engine.mjs'
function Temple({code,set}){
 return <label>Temple dress code<select value={code} onChange={e=>set(e.target.value)}><option value="">Check with the temple first</option><option value="trousers">Shirt and trousers permitted</option><option value="mundu">Mundu required</option></select>{code!=='trousers'&&<p>{code==='mundu'?'Pack your mundu separately. Check whether a shirt is allowed.':'Confirm the temple’s rules before choosing a look.'}</p>}</label>
}
function Piece({i,swap,options}){
 return <div className="piece"><img src={'/photo/'+i.id} alt={i.name}/><small>{i.category.toUpperCase()}</small><strong>{i.name}</strong>
 {swap&&<label className="switcher"><ArrowLeftRight/> Swap<select aria-label={'Swap '+i.category} value={i.id} disabled={options.length<2} onChange={e=>swap(e.target.value)}>{options.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>}</div>
}
function FitCard({look,pool,n}){
 const [selected,select]=state(look)
 const x=pool.find(v=>v.t.id===selected.t.id&&v.b.id===selected.b.id)||look
 return <article className="fitcard">
 <small>LOOK {String(n+1).padStart(2,'0')}</small>
 <div className="duo">{[x.t,x.b].map(i=><div key={i.id} className="piece"><img loading="lazy" decoding="async" src={'/photo/'+i.id} alt={i.name}/><strong>{i.name}</strong></div>)}</div>
 <details><summary>Styling & swaps</summary><p>{x.why}</p><p>{x.tip}</p>
 {['t','b'].map(k=>{
 const other=k==='t'?'b':'t',list=pool.filter(z=>z[other].id===x[other].id)
 return <label key={k}>{k==='t'?'Top':'Bottom'}<select value={x[k].id} disabled={list.length===1} onChange={e=>select(list.find(z=>z[k].id===e.target.value))}>{list.map(z=><option key={z[k].id} value={z[k].id}>{z[k].name}</option>)}</select></label>
 })}
 {x!==look&&<button onClick={()=>select(look)}>Reset pairing</button>}
 </details></article>
}
function Looks({items}){
 const [tab,pick]=state('Office'),[s,type]=state(''),[code,setCode]=state('')
 const temple=modeFor(s)==='Temple'
 const occasion=modeFor(s)
 const mode=temple?'Temple':tab==='Office'?(occasion==='Formal'?'Formal':'Office'):tab==='Traditional'?'Social':['Movies','Travel','Social'].includes(occasion)?occasion:'Everyday'
 const pool=pairs(items,mode,s,code).filter(({t,b})=>{
 if(temple)return true
 if(tab==='Traditional')return /band.collar|kurta|mandarin|traditional|ethnic/i.test(t.name+' '+t.occasions)&&!/jean|drawstring|cargo|shorts/i.test(b.name)
 if(tab==='Casual')return !/formal/i.test(b.occasions||'')||/social|everyday/i.test(t.occasions||'')
 return true
 })
 const ordered=[],left=pool.slice(),seen=new Set()
 while(left.length){
 let j=left.findIndex(v=>!seen.has(v.t.id)&&v.b.id!==ordered.at(-1)?.b.id)
 if(j<0)j=left.findIndex(v=>!seen.has(v.t.id))
 if(j<0){seen.clear();continue}
 const [v]=left.splice(j,1);ordered.push(v);seen.add(v.t.id)
 }
 return <><h1>Outfits</h1>
 <nav className="looktabs">{['Office','Traditional','Casual'].map(m=><button key={m} aria-pressed={tab===m} onClick={()=>{pick(m);type('');setCode('')}}>{m}</button>)}</nav>
 <div className="lookbar"><small>{ordered.length} LOOKS</small><input type="search" aria-label="Prioritise looks" placeholder="Prefer a colour, weather or occasion…" value={s} onChange={e=>type(e.target.value)}/></div>
 {temple?<Temple code={code} set={setCode}/>:tab==='Traditional'&&<p>Band-collar shirts with trousers for gatherings. For temple visits, confirm the dress code and wear your mundu where required.</p>}
 {!ordered.length&&!temple&&<p>No matching looks. Try clearing your preferences.</p>}
 <div className="fitgallery" key={tab+mode}>{ordered.map((x,i)=><FitCard key={x.t.id+x.b.id} n={i} look={x} pool={pool}/>)}</div>
 </>
}
function Day({day,byId,n}){
 const t=byId[day.t],b=byId[day.b]
 return <article><small>DAY {n}　 /　 {day.date}</small><h3>{day.line||day.mode}</h3>
 {t&&b?<><div className="duo"><Piece i={t}/><Piece i={b}/></div><p>{day.tip}</p></>:<p>{day.issue||'An item was removed. Rebuild this plan.'}</p>}</article>
}
function date(n){const d=new Date();d.setDate(d.getDate()+n);return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
function Trips({items,saved,save}){
 const [f,update]=state(saved?.f||{destination:'',start:date(0),end:date(2),plans:'',weather:'',code:''}),[days,result]=state(saved?.days||[]),[packed,pack]=state(saved?.packed||[]),[msg,say]=state(''),[working,wait]=state(false)
 const byId=Object.fromEntries(items.map(i=>[i.id,i]))
 const used=Array.from(new Set(days.flatMap(d=>[d.t,d.b]).filter(id=>byId[id])))
 function set(k,v){update({...f,[k]:v});result([]);pack([]);say('')}
 const field=(k,title,type='text')=><label>{title}<input type={type} required={k!=='weather'} value={f[k]} placeholder={k==='weather'?'Humid, light rain':'Destination'} onChange={e=>set(k,e.target.value)}/></label>
 async function store(value){wait(true);try{await save(value);say(value?'Trip and checklist saved.':'Saved trip removed.');if(!value){result([]);pack([]);update({...f,destination:'',plans:'',weather:'',code:''})}}catch{say('Save failed. Please retry.')}finally{wait(false)}}
 return <><h1>Trips</h1><div className="trip"><form onSubmit={e=>{e.preventDefault();try{result(plan(items,f));pack([]);say('')}catch(e){say(e.message)}}}>
 <fieldset disabled={working}>{field('destination','Destination')}<div className="fields">{field('start','Departure','date')}{field('end','Return','date')}</div>{field('weather','Expected weather')}
 <label>Plans · one line per day, or one for all days<textarea rows={4} value={f.plans} placeholder={'Travel and sightseeing\nTeam dinner\nMovies and shopping'} onChange={e=>set('plans',e.target.value)}/></label>
 {/temple|darshan|mandir/i.test(f.plans)&&<Temple code={f.code} set={v=>set('code',v)}/>}
 <button className="solid">Build packing list</button></fieldset>
 <p>One look per day. Dates include the return day. Weather comes from your notes.</p>
 {saved&&<button type="button" disabled={working} onClick={()=>confirm('Remove the saved trip?')&&store(null)}>Remove saved trip</button>}
 </form><div>{days.length>0?<><small>{days.length} DAYS　 /　 {used.length} PIECES</small><h2>{f.destination}</h2>
 <h3>Packing checklist</h3>
 {used.map(id=><label className="tick" key={id}><input type="checkbox" disabled={working} checked={packed.includes(id)} onChange={e=>{pack(e.target.checked?[...packed,id]:packed.filter(v=>v!==id));say('Unsaved changes')}}/>{byId[id].name}<span>×{days.filter(d=>d.t===id||d.b===id).length}</span></label>)}
 <p>Pack each piece once. Rewear bottoms only when clean and dry. Add footwear, underwear and toiletries separately.{wet(f.weather+f.plans)&&' Remember an umbrella.'}{days.some(d=>d.mode==='Temple')&&' Check the temple code and bring your mundu if needed.'}</p>
 <button className="solid" disabled={working} onClick={()=>store({f,days,packed})}><Check/>{working?'Saving…':saved?'Update saved trip':'Save trip'}</button><p>One private trip slot. Save again to keep checklist changes.</p></>:<h2>Where to next?</h2>}<div role="status">{msg}</div></div></div>
 <div className="days">{days.map((d,i)=><Day key={d.date} n={i+1} day={d} byId={byId}/>)}</div></>
}
function Gaps({items}){
 const list=gaps(items)
 return <><h1>Wardrobe gaps</h1><p>Purchase suggestions only. Counts estimate new top and bottom combinations with your closet, favouring contrasting shades and complementary colours. Office matches break ties. Tap a suggestion to see its matches.</p>
 {list.map((g,i)=><details key={g.name}><summary><span>{String(i+1).padStart(2,'0')}</span><i style={{background:g.swatch}}/><div>{g.name}<span>{g.officeCount} office matches</span></div><strong>+{g.matches.length} looks</strong></summary>
 <p>{g.category==='Bottoms'?'Look for full-length, relaxed trousers in lightweight cotton or a linen blend.':'Choose a breathable knit with a clean shoulder and a hem around mid-fly.'}</p><div className="matches">{g.matches.map(m=><Piece key={m.id} i={m}/>)}</div></details>)}
 {!list.length&&<p>No additional matches from the current shortlist.</p>}</>
}
export default function Studio({page,items,saved,save}){
 return <div className="studio">{page==='Outfits'?<Looks items={items}/>:page==='Trips'?<Trips items={items} saved={saved} save={save}/>:<Gaps items={items}/>}</div>
}
