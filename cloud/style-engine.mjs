export const modes=['Everyday','Office','Formal','Social','Movies','Travel','Temple']
export function modeFor(s,base='Everyday'){
 s=s.toLowerCase()
 return /temple|darshan|mandir/.test(s)?'Temple':/movie|cinema/.test(s)?'Movies':/dinner|party|date night|social|brunch|outing/.test(s)?'Social':/formal|interview/.test(s)&&!/informal/.test(s)?'Formal':/work|office|meeting|conference/.test(s)?'Office':/travel|flight|train|transit|drive/.test(s)?'Travel':base
}
const text=i=>[i.name,i.colour,i.notes].join(' ').toLowerCase()
const has=(i,r)=>r.test(text(i))
const pattern=i=>has(i,/check|plaid|print|stripe|botanical|geometric|floral|embroider|tile|jersey/)
const casual=i=>has(i,/jean|denim|drawstring|cargo|shorts|jersey|t-shirt|camp shirt|sweat/)
const formal=i=>/formal/i.test(i.occasions||'')||has(i,/dress shirt|dress trousers|tailored trousers/)
const office=i=>formal(i)||/office/i.test(i.occasions||'')
export const wet=s=>/rain|wet|monsoon|drizzle|showers/i.test(s)&&!/no rain|dry weather/i.test(s)
const hot=s=>/warm|heat|hot|humid|summer/i.test(s)
const short=i=>has(i,/short.sleeve|t-shirt|tee\b/)
const tone=(i,r)=>r.test((i.colour||i.name).toLowerCase())
const pale=i=>tone(i,/ivory|white|powder|light|cream|ice blue|sand|stone|pale|silver|ecru/)
const dark=i=>tone(i,/black|navy|charcoal|espresso|dark|midnight|chocolate/)
const green=i=>tone(i,/olive|green|sage|seafoam/)
const blue=i=>tone(i,/blue|navy|teal|indigo/)
export function pairs(items,mode,s='',code=''){
 const tops=items.filter(i=>i.category==='Tops')
 const temple=mode==='Temple'
 if(temple&&code!=='trousers')return []
 const bottoms=items.filter(i=>i.category==='Bottoms')
 const out=[]
 for(const t of tops)for(const b of bottoms){
 if(mode==='Formal'&&(!formal(t)||!formal(b)))continue
 if(mode==='Office'&&(!office(t)||!office(b)||casual(b)))continue
 if(temple&&(!office(t)||casual(t)||casual(b)||short(t)))continue
 if(pattern(t)&&pattern(b))continue
 if(green(t)&&green(b))continue
 if(blue(t)&&blue(b)&&dark(t)&&dark(b))continue
 if(/no jeans|avoid denim/i.test(s)&&has(b,/jean|denim/))continue
 if(/no print|plain shirt|solid shirt/i.test(s)&&pattern(t))continue
 if(/short.sleeve/i.test(s)&&!short(t))continue
 if(/long.sleeve/i.test(s)&&short(t))continue
 const contrast=pale(t)!==pale(b)
 let score=contrast?4:1
 if(blue(t)&&has(b,/sand|beige|khaki|chocolate|mocha/))score+=3
 if(green(t)&&has(b,/sand|grey|navy|ecru/))score+=3
 if(pattern(t))score+=1
 if(dark(t)&&dark(b))score-=2
 if(pale(t)&&pale(b))score-=2
 if(has(b,/mocha|chocolate|charcoal/)&&green(t))score+=2
 if(has(b,/mocha|chocolate/)&&tone(t,/brown|chocolate/))score-=3
 if(mode==='Social'&&/social/i.test(t.occasions)&&!office(t))score+=3
 if(mode==='Travel'&&/travel/i.test(t.occasions))score+=3
 if(mode==='Everyday'&&/everyday/i.test(t.occasions))score+=2
 if(mode==='Movies'&&/movies/i.test(t.occasions))score+=3
 if(temple&&pattern(t))score-=4
 if(mode==='Office'&&formal(b))score+=4
 if(mode==='Social'&&short(t))score+=7
 if(['Movies','Travel','Everyday'].includes(mode)&&casual(b))score+=5
 if(mode==='Movies'&&!short(t))score+=3
 if(wet(s))score+=dark(b)?9:pale(b)?-6:0
 if(wet(s)&&has(b,/jean|denim/))score-=6
 if(hot(s))score+=(short(t)?6:0)+(pale(t)?2:0)-(has(b,/jean|denim/)?4:0)
 for(const word of s.toLowerCase().match(/\b(navy|olive|green|blue|white|black|brown|grey|jeans|chinos|plaid|check|floral|striped|beige|cream|pink|red|teal)\b/g)||[]){
 if(text(t).includes(word)||text(b).includes(word))score+=10
 }
 const title=(t.colour||t.name).split(/ and |,| and$/)[0]+' & '+(b.colour||b.name).split(/ and |,/)[0]
 const why=(pattern(t)?'The solid bottom lets the shirt pattern stand out':contrast?'The contrast separates the shirt from the trousers':'The muted tones keep the pairing understated')+(wet(s)&&dark(b)?', and the dark bottom helps hide rain splashes.':hot(s)&&short(t)?', with short sleeves for humid weather.':'.')
 const tip=temple?'Follow the temple’s clothing and footwear rules at the entrance.':wet(s)?'Keep hems clear of puddles and carry an umbrella.':mode==='Office'||mode==='Formal'?'Tuck the shirt in neatly and smooth the sides at the waistband.':mode==='Movies'&&!short(t)?'Leave the sleeves down in the air conditioning.':short(t)?'Wear it untucked if the hem ends around mid-fly.':'Roll the cuffs twice and keep the trouser hem just above the ground.'
 out.push({t,b,score,title,why,tip})
 }
 return out.sort((a,b)=>b.score-a.score)
}
export function gaps(items){
 const candidates=[
 ['Ecru relaxed trousers','Ecru','Bottoms','Smart-casual office, social','#e9dfc9'],
 ['Charcoal relaxed trousers','Charcoal','Bottoms','Office, formal, social','#48494e'],
 ['Chocolate relaxed trousers','Chocolate brown','Bottoms','Office, social','#54372b'],
 ['Mocha relaxed trousers','Mocha','Bottoms','Office, social','#997458'],
 ['White polo','White','Tops','Office, everyday','#fff'],
 ['Plain cream T-shirt','Cream','Tops','Everyday, travel','#f6efd5']]
 return candidates.filter(([name,col,cat])=>!items.some(i=>i.category===cat&&text(i).includes(col.toLowerCase())&&(cat==='Bottoms'||text(i).includes(name.split(' ').pop().toLowerCase())))).map(([name,colour,category,occasions,swatch])=>{
 const candidate={name,colour,category,occasions,id:'new'}
 const all=[...items,candidate],matches=pairs(all,'Social').filter(x=>(x.t===candidate||x.b===candidate)&&((pale(x.t)!==pale(x.b))||blue(x.t)&&has(x.b,/mocha|chocolate|ecru/)&&!dark(x.t)||green(x.t)&&!green(x.b)||dark(x.t)&&!dark(x.b)))
 const officeCount=matches.filter(x=>office(x.t)&&office(x.b)&&!casual(x.b)).length
 return {name,swatch,category,officeCount,matches:matches.map(x=>x.t===candidate?x.b:x.t)}
 }).filter(g=>g.matches.length).sort((a,b)=>b.matches.length-a.matches.length||b.officeCount-a.officeCount)
}
export function plan(items,f){
 const count=1+(Date.parse(f.end)-Date.parse(f.start))/86400000
 if(!Number.isInteger(count)||count<1||count>31)throw Error('Choose 1 to 31 days, with the return date on or after departure.')
 const days=[],lines=f.plans.trim().split(/\n/),tops=new Set(),bottoms=new Set()
 for(let i=0;i<count;i++){
 const date=new Date(Date.parse(f.start)+86400000*i).toISOString().slice(0,10)
 const line=lines.length===1?lines[0]:lines[i]||'Everyday'
 const mode=modeFor(line)
 const pool=pairs(items,mode,line+' '+f.weather,f.code)
 const rank=x=>x.score+(bottoms.has(x.b.id)?(bottoms.size>=2?18:3):0)-(days.at(-1)?.b===x.b.id?5:0)
 const x=pool.filter(x=>!tops.has(x.t.id)).sort((a,b)=>rank(b)-rank(a))[0]
 if(!x){days.push({date,line,mode,issue:mode==='Temple'&&f.code!=='trousers'?'Check temple rules and pack a mundu if required.':pool.length?'No fresh matching top left. Plan laundry or change this day.':'No compatible pair in the closet for this plan.'});continue}
 tops.add(x.t.id);bottoms.add(x.b.id)
 days.push({date,line,mode,t:x.t.id,b:x.b.id,tip:x.tip})
 }
 return days
}
