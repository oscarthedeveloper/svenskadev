const tones={sol:'255, 227, 125',mint:'114, 230, 199',lavendel:'204, 184, 255',himmel:'152, 211, 255',persika:'255, 172, 142'}
function webURL(s){
 try{return /^https?:\/\//i.test(s)&&!!new URL(s).hostname}catch{return false}
}
function cleanHTML(html,inline=false){
 const fragment=DOMPurify.sanitize(String(html||''),{
  RETURN_DOM_FRAGMENT:true,
  ALLOWED_TAGS:inline?'b i em strong u s strike a span mark sub sup'.split(' '):'p div br b i strong em u s strike a h1 h2 h3 blockquote ul ol li table tr td th thead tbody tfoot hr span mark sub sup'.split(' '),
  ALLOWED_ATTR:['href','style','data-tone'],ALLOW_DATA_ATTR:false,ALLOW_ARIA_ATTR:false
 })
 for(const el of fragment.querySelectorAll('*')){
  const bg=el.style.backgroundColor
  const tone=Object.keys(tones).find(k=>bg==='rgb('+tones[k]+')'||k===el.dataset.tone)
  const href=el.getAttribute('href')
  for(const a of Array.from(el.attributes))el.removeAttribute(a.name)
  if(el.tagName==='A'&&webURL(href)){
   el.setAttribute('href',href)
   el.target='_blank'
   el.rel='noopener noreferrer'
  }
  if(tone)el.dataset.tone=tone
 }
 const root=document.createElement('div')
 root.append(fragment)
 return root.innerHTML
}
function plainText(html){
 const el=document.createElement('div')
 el.innerHTML=cleanHTML(html)
 for(const node of el.querySelectorAll('p,div,br,h1,h2,h3,blockquote,li,tr,td,th'))node.after('\n')
 return el.textContent.trim()
}
function inlineText(p,key){
 const rich=p.data[key+'HTML']
 return rich?cleanHTML(rich,true):field(p,key)
}
function pagesOf(data){
 if(Array.isArray(data.rich_sv)&&data.rich_sv.length)return data.rich_sv.map(cleanHTML)
 return splitSheets(data.body_sv||'').map(sheet=>bodyHTML(sheet).replace(/(<p>)(https?:\/\/[^<\s]+)(<\/p>)/g,'$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>$3'))
}
function askTool(title,fields,accept){
 const dialog=studio.popup
 dialog.innerHTML='<form><h2>'+title+'</h2>'+fields+'<output role="alert"></output><div class="actions"><button type="button">Avbryt</button><button class="primary">Klar</button></div></form>'
 dialog.querySelector('button').onclick=()=>dialog.close()
 dialog.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const values=Object.fromEntries(new FormData(e.target))
  const error=accept(values)
  if(error)dialog.querySelector('output').textContent=error
  else dialog.close()
 }
 dialog.showModal()
}
function mountFormatBar(long){
 const {tools}=studio
 tools.setAttribute('role','toolbar')
 tools.setAttribute('aria-label','Formatera text')
 const icons={
  link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7L11 5M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
  table:'M2 3h20v18H2zM2 9h20M2 15h20M9 9v12M16 9v12',
  works:'M5 3h14v19l-7-5-7 5z',
  list:'M8 5h14M8 12h14M8 19h14M2 5h1M2 12h1M2 19h1',
  clear:'M4 5h15M12 5l-4 14M5 19h6M16 14l6 6M16 20l6-6'
 }
 const btn=(key,label,symbol)=>tool(label,symbol||'<svg viewBox="0 0 24 24"><path d="'+icons[key]+'"/></svg>','data-cmd="'+key+'"')
 tools.innerHTML=[
  btn('bold','Fetstil','<b>B</b>'),btn('italic','Kursiv','<i>K</i>'),btn('underline','Understrykning','<u>U</u>'),
  '<hr>',...[1,2,3].map(n=>btn('h'+n,'Rubrik '+n,'H'+n)),btn('p','Brödtext','¶'),
  '<hr>',btn('link','Infoga eller ändra länk'),btn('table','Infoga tabell'),btn('blockquote','Citat','<b class="quotes">“</b>'),btn('list','Punktlista'),
  '<hr>',...Object.keys(tones).map(k=>btn(k,'Markera med '+k,'<span data-tone="'+k+'"></span>')),
  btn('clear','Rensa formatering'),long?'<hr>'+btn('works','Uppmärksammade verk'):''
 ].join('')
 tools.onmousedown=e=>e.preventDefault()
 tools.onclick=e=>{
  const cmd=e.target.closest('button')?.dataset.cmd
  if(cmd==='works'){
   const field=studio.form.elements.works
   askTool('Uppmärksammade verk','<label>En titel per rad. En valfri länk anges efter |<textarea name="works" rows="5" placeholder="Från person till person">'+esc(field.value)+'</textarea></label>',v=>{
    if(!validWorks(v.works))return 'Kontrollera titeln och länkens webbadress.'
    field.value=v.works.trim()
    studio.dirty=true
    const box=$('.leftCopy')
    box.querySelector('.works')?.remove()
    box.insertAdjacentHTML('beforeend',references(field.value))
   })
  }else if(cmd)applyTool(cmd,long)
 }
}
function applyTool(cmd,long){
 const sel=window.getSelection()
 const range=sel.rangeCount&&sel.getRangeAt(0).cloneRange()
 const parent=range&&(range.commonAncestorContainer.nodeType===1?range.commonAncestorContainer:range.commonAncestorContainer.parentElement)
 const field=parent&&parent.closest('[data-rich]')
 const inline=field?.dataset.rich==='inline'
 const blocks=['p','h1','h2','h3','table','blockquote','list']
 if(!field||(inline&&blocks.includes(cmd))){
  const area=$(long?'.sheet':'.answer')
  area.focus()
  const tip=document.createElement('div')
  tip.className='formatHint'
  tip.textContent='Placera markören i brödtexten eller markera text först.'
  document.body.append(tip)
  setTimeout(()=>tip.remove(),2800)
  return
 }
 function run(name,value){
  field.focus({preventScroll:true})
  sel.removeAllRanges()
  sel.addRange(range)
  document.execCommand(name,false,value)
  field.dispatchEvent(new Event('input',{bubbles:true}))
 }
 if(cmd==='link'){
  const existing=parent.closest('a')
  if(existing)range.selectNodeContents(existing)
  const label=range.toString()
  askTool('Infoga länk','<label>Länktext<input name="label" value="'+esc(label)+'"></label><label>Webbadress<input type="url" required name="url" placeholder="https://" value="'+esc(existing?.getAttribute('href'))+'"></label>',v=>{
   if(!webURL(v.url))return 'Ange en webbadress med https:// eller http://.'
   studio.popup.close()
   if(existing){
    existing.href=v.url
    existing.textContent=v.label||v.url
    field.dispatchEvent(new Event('input'))
   }else if(label&&label===v.label)run('createLink',v.url)
   else run('insertHTML','<a href="'+esc(v.url)+'">'+esc(v.label||v.url)+'</a>')
  })
 }else if(cmd==='table'&&parent.closest('table')){
  const cell=parent.closest('th,td')
  const table=parent.closest('table')
  askTool('Ändra tabell','<label>Åtgärd<select name="action"><option value="row">Lägg till rad nedanför</option><option value="col">Lägg till kolumn till höger</option><option value="delRow">Ta bort rad</option><option value="delCol">Ta bort kolumn</option><option value="del">Ta bort tabell</option></select></label>',v=>{
   const col=cell?.cellIndex??0
   if(v.action==='del')table.remove()
   if(v.action==='row'){
    const row=(table.tBodies[0]||table.createTBody()).insertRow(cell?.closest('tbody')?cell.parentElement.sectionRowIndex+1:0)
    for(let i=0;i<table.rows[0].cells.length;i++)row.insertCell().innerHTML='<br>'
   }
   if(v.action==='col')for(const row of table.rows){
    const c=document.createElement(row.closest('thead')?'th':'td')
    c.innerHTML='<br>'
    row.insertBefore(c,row.cells[col+1]||null)
   }
   if(v.action==='delRow'&&cell&&table.rows.length>1)cell.parentElement.remove()
   if(v.action==='delCol'&&table.rows[0].cells.length>1)for(const row of table.rows)row.cells[col]?.remove()
   field.dispatchEvent(new Event('input'))
  })
 }else if(cmd==='table'){
  askTool('Infoga tabell','<label>Kolumner<input name="cols" type="number" min="1" max="8" value="2" required></label><label>Rader inklusive rubrikrad<input name="rows" type="number" min="2" max="40" value="3" required></label>',v=>{
   const cols=Number(v.cols),rows=Number(v.rows)
   if(!(cols>=1&&cols<=8&&rows>=2&&rows<=40))return 'Kontrollera antalet rader och kolumner.'
   const head=Array.from({length:cols},(_,i)=>'<th>Rubrik '+(i+1)+'</th>').join('')
   const row='<tr>'+'<td><br></td>'.repeat(cols)+'</tr>'
   studio.popup.close()
   range.collapse(false)
   run('insertHTML','<table><thead><tr>'+head+'</tr></thead><tbody>'+row.repeat(rows-1)+'</tbody></table><p><br></p>')
  })
 }else if(cmd in tones){
  const original=parent.closest('[data-tone]')
  if(original&&range.toString()===original.textContent){
   original.dataset.tone=cmd
   field.dispatchEvent(new Event('input'))
  }else run('hiliteColor','rgb('+tones[cmd]+')')
 }
 else if(['h1','h2','h3','p','blockquote'].includes(cmd))run('formatBlock',cmd)
 else if(cmd==='list')run('insertUnorderedList')
 else if(cmd==='clear'){
  for(const node of field.querySelectorAll('[data-tone]'))if(range.intersectsNode(node))node.removeAttribute('data-tone')
  run('unlink')
  run('removeFormat')
  if(parent.closest('blockquote,h1,h2,h3'))run('formatBlock','p')
 }else run(cmd)
}
