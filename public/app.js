const $ = s => document.querySelector(s)
const main = $('main'), aside = $('aside'), dialog = $('dialog')
const local = !config.url && !config.key && ['localhost','127.0.0.1','[::1]',''].includes(location.hostname)
const db = config.url && config.key ? supabase.createClient(config.url,config.key) : null
let posts=[], sequence=0
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=s=>esc(s).replace(/\*([^*\n]+)\*/g,'<em>$1</em>').replaceAll('\n','<br>')
const topics=()=>['Språkvård','Språkhistoria','Grammatik']
const field=(p,k)=>fmt(p.data[k+'_sv'])
const link=p=>'#artikel/'+p.id
const img=p=>'<img alt="" src="'+esc(p.data.image)+'">'
const title=p=>field(p,'title')
const meta=p=>'<span class="meta">'+topics()[p.data.topic]+'</span>'
const row=p=>'<a class="row" href="'+link(p)+'"><strong>'+title(p)+'</strong></a>'
const card=p=>'<a class="card" href="'+link(p)+'">'+img(p)+meta(p)+'<h2>'+title(p)+'</h2><p>'+field(p,'lead')+'</p></a>'
function home(list){
 const [p,...rest]=list
 if(!p)return 'Inga publicerade inlägg.'
 return '<a class="hero" href="'+link(p)+'">'+img(p)+'<div><h1>'+title(p)+'</h1><u>'+'Läs mer'+'</u></div></a><div class="grid">'+
 [0,1,2,3].map(n=>'<div>'+rest.filter((_,i)=>i%4===n).map(card).join('')+'</div>').join('')+'</div>'
}
function chromeText(){
 document.documentElement.lang='sv'
 document.title='svenska.dev'
 $('#tag').textContent='Svenska språket, i går och i dag'
 for(const [id,label] of Object.entries({menu:'Meny',search:'Sök',pen:'Redaktion',close:'Stäng'})){
  $('#'+id).title=label
  $('#'+id).setAttribute('aria-label',label)
 }
 $('dialog div').innerHTML='<a href="#">'+'Startsidan'+'</a>'+topics().map((s,i)=>'<a href="#amne/'+i+'">'+s+'</a>').join('')+'<a href="#sok">'+'Sök i arkivet'+'</a><a href="#redaktion">'+'Redaktion'+'</a><a href="assets/bilder.txt">'+'Bildkällor'+'</a>'
}
function sidebar(list){
 aside.innerHTML='<p>'+'Svenska.dev handlar om svensk språkhistoria och språkvård. Här får du svar på vardagliga språkfrågor och kan följa ord och böjningsformer genom århundradena. Varifrån kommer våra uttryck? Och varför säger vi som vi gör?'+'</p>'
 const picks=list.filter(p=>p.data.pick)
 if(picks.length)aside.innerHTML+='<h2>'+'Utvalda inlägg'+'</h2>'+picks.map(p=>'<a class="pick" href="'+link(p)+'">'+img(p)+'<div><strong>'+title(p)+'</strong></div></a>').join('')
}
function search(list,query=''){
 main.innerHTML='<h1>'+'Sök i arkivet'+'</h1><input type="search" aria-label="'+'Sök'+'"><section></section>'
 const input=$('input')
 input.oninput=()=>{$('section').innerHTML=list.filter(p=>['title_sv','lead_sv','body_sv','opening_sv','works'].some(k=>String(p.data[k]||'').toLowerCase().includes(input.value.toLowerCase()))).map(row).join('')||'Inga träffar'}
 input.value=query
 input.oninput()
 input.focus()
}
async function load(edit){
 if(!db)return local?JSON.parse(localStorage.svenskaPosts||'null')||examples:examples
 let all=[]
 for(;;){
  let query=db.from('posts').select('*').order('published_at',{ascending:false}).order('id').range(all.length,all.length+199)
  if(!edit)query=query.not('published_at','is',null)
  const {data,error}=await query
  if(error)throw error
  all.push(...data)
  if(data.length<200)return all
 }
}
async function render(){
 closeStudio()
 const seq=++sequence
 dialog.close()
 shortWindow.close()
 pageObserver.disconnect()
 document.body.classList.remove("reading")
 chromeText()
 const [page,id]=location.hash.slice(1).split('/')
 const edit=page==='redaktion'
 $('#layout').classList.toggle('wide',edit)
 aside.hidden=edit
 main.textContent='Hämtar inlägg …'
 window.scrollTo(0,0)
 try{
  if(edit&&!local){
   if(!db){main.textContent='Konfigurera Supabase i config.js för att öppna redaktionen.';return}
   const {data:{session}}=await db.auth.getSession()
   if(seq!==sequence)return
   if(!session)return login()
   const {data,error}=await db.from('editors').select('id').maybeSingle()
   if(seq!==sequence)return
   if(error)throw error
   if(!data)return login('Kontot saknar redaktörsbehörighet.')
  }
  const loaded=await load(edit)
  if(seq!==sequence)return
  posts=loaded.sort((a,b)=>(b.published_at||'').localeCompare(a.published_at||''))
  if(edit)return desk(id)
  const list=posts.filter(p=>p.published_at)
  const post=page==='artikel' && list.find(p=>p.id===id)
  if(post && formatOf(post)==='long')return book(post)
  sidebar(list)
  const origin=post ? history.state?.origin : location.hash
  const [section,topic]=(origin||'').slice(1).split('/')
  if(page==='artikel'&&!post)main.textContent='Inlägget saknas.'
  else if(section==='sok')search(list,history.state?.query)
  else if(section==='amne')main.innerHTML='<h1>'+esc(topics()[topic])+'</h1>'+list.filter(p=>String(p.data.topic)===topic).map(row).join('')
  else main.innerHTML=home(list)
  if(history.state?.y)window.scrollTo(0,history.state.y)
  if(post)openShort(post)
 }catch(e){if(seq===sequence)main.textContent='Kunde inte hämta inläggen. '+e.message}
}
function login(message=''){
 main.innerHTML='<h1>Redaktion</h1><form id="login"><label>E-post<input required type="email" name="email"></label><label>Lösenord<input required type="password" name="password"></label><button>Logga in</button><output>'+esc(message)+'</output></form>'
 $('form').onsubmit=async e=>{
  e.preventDefault()
  const {error}=await db.auth.signInWithPassword(Object.fromEntries(new FormData(e.target)))
  if(error)$('output').textContent=error.message
  else render()
 }
}
function desk(id){
 const p=posts.find(p=>p.id===id)
 main.innerHTML='<h1>Redaktion</h1>'+(local?'<p>Lokalt demoläge. Ändringar sparas bara i den här webbläsaren.</p>':'')+
 '<div class="actions"><a href="#">Startsidan</a>'+(id?'<a href="#redaktion">Alla inlägg</a>':'<a class="primary" href="#redaktion/ny">Nytt inlägg</a>')+(db?'<button id="logout">Logga ut</button>':'')+'</div>'
 if(!id)main.innerHTML+=posts.map(p=>'<a class="row" href="#redaktion/'+p.id+'"><strong>'+field(p,'title')+'</strong><span>'+(formatOf(p)==='short'?'Kort':'Långt')+' · '+(p.published_at?'Publicerat':'Utkast')+'</span></a>').join('')
 else if(id==='ny'||p)editor(p)
 else main.append('Inlägget saknas.')
 if(db&&$('#logout'))$('#logout').onclick=async()=>{await db.auth.signOut();render()}
}
function editor(p){
 const d=p?.data||{}
 main.innerHTML+='<form><div class="actions"><button type="button" id="visual">Redigera i läsvyn</button><button type="button" id="previewSV">Förhandsgranska</button></div><div class="twins"><label>Inläggstyp<select name="format"><option value="short">Kort – fönster</option><option value="long" '+(formatOf(p)==='long'?'selected':'')+'>Långt – helsida</option></select></label><label>Ämne<select name="topic">'+topics().map((s,i)=>'<option value="'+i+'" '+(i===d.topic?'selected':'')+'>'+s+'</option>').join('')+'</select></label></div>'+
 '<label>Bildadress (https:// eller välj en lokal bild)<input list="images" name="image" value="'+esc(d.image||'assets/25.webp')+'"></label><datalist id="images">'+examples.map(x=>'<option value="'+x.data.image+'">').join('')+'</datalist>'+
 '<label><input type="checkbox" name="pick" '+(d.pick?'checked':'')+'>Visa bland utvalda inlägg</label><label>Rubrik<input name="title_sv" value="'+esc(d.title_sv)+'"></label>'+
 '<label>Ingress<textarea name="lead_sv" rows="3">'+esc(d.lead_sv)+'</textarea></label>'+
 '<label id="worksField">Uppmärksammade verk (valfritt)<textarea name="works" rows="3" placeholder="Från person till person">'+esc(d.works)+'</textarea>En titel per rad. Lägg till en länk genom att skriva titel | https://…</label>'+
 '<p>Brödtext och formatering ändrar du direkt i läsvyn.</p>'+
 '<textarea hidden name="body_sv">'+esc(d.body_sv)+'</textarea>'+
 '<div class="actions"><button class="primary" value="publish">'+(p?.published_at?'Uppdatera':'Publicera')+'</button><button value="draft">'+(p?.published_at?'Avpublicera till utkast':'Spara utkast')+'</button>'+(p?'<button value="delete">Radera</button>':'')+'</div><output role="alert"></output></form>'
 $('form').onsubmit=async e=>{
  e.preventDefault()
  const form=e.target, action=e.submitter?.value||'draft'
  const data=studioData()
  data.pick=!!data.pick
  data.topic=Number(data.topic)
  const publish=action==='publish', remove=action==='delete'
  if(remove&&!confirm('Radera inlägget permanent?'))return
  const out=form.querySelector('output')
  out.textContent=''
  requestAnimationFrame(()=>{if(out.textContent)out.scrollIntoView({block:'center'})})
  if(!remove&&!/^(https:\/\/[^\s]+|assets\/\d+\.webp)$/.test(data.image)){out.textContent='Välj en lokal bild eller ange en https-adress.';return}
  if(!remove&&!data.title_sv.trim()){out.textContent='Ange en rubrik.';return}
  if(!remove&&data.format==='long'&&!validWorks(data.works)){out.textContent='Ange en titel per rad och eventuellt | följt av en webbadress med https://.';return}
  if(publish&&(!data.lead_sv.trim()||splitSheets(data.body_sv).some(x=>!x.trim()))){
   out.textContent='Fyll i ingressen och skriv text på varje sida eller ta bort tomma sidor.'
   return
  }
  const record={id:p?.id||crypto.randomUUID(),data,published_at:publish?p?.published_at||new Date().toISOString():null}
  if(studio.saving)return
  studio.saving=true
  form.querySelectorAll('button').forEach(b=>b.disabled=true)
  try{
   if(db){
    const table=db.from('posts')
    const query=remove?table.delete().eq('id',p.id):p?table.update(record).eq('id',p.id):table.insert(record)
    const {error}=await query.select('id').single()
    if(error)throw error
   }else{
    const next=posts.filter(x=>x.id!==record.id)
    if(!remove)next.unshift(record)
    localStorage.svenskaPosts=JSON.stringify(next)
   }
   studio.dirty=false
   location.hash=publish?'':'redaktion'
  }catch(err){out.textContent=err.message;form.querySelectorAll('button').forEach(b=>b.disabled=false)}finally{if(studio)studio.saving=false}
 }
 startStudio(p,$('form'))
}
$('#menu').onclick=()=>dialog.showModal()
dialog.onclick=e=>{if(e.target.closest('a,button')||e.target===dialog)dialog.close()}
history.scrollRestoration='manual'
window.onhashchange=render
render()
