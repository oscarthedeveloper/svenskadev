// The form holds the unsaved copy, including when a reader is open.
let studio=null
function closeStudio(){
 if(!studio)return
 studio.bar.remove()
 studio.tools.remove()
 studio.popup.remove()
 studio.cache.remove()
 document.body.classList.remove('composing','writingNote')
 studio=null
}
function startStudio(p,form){
 const cache=document.createElement('div')
 cache.hidden=true
 const bar=document.createElement('div')
 bar.id='studioBar'
 bar.hidden=true
 document.body.append(cache,bar)
 const tools=document.createElement('div'),popup=document.createElement('dialog')
 tools.id='formatBar'
 popup.id='toolDialog'
 document.body.append(tools,popup)
 studio={p,form,bar,cache,tools,popup,active:false,preview:false,dirty:false,saving:false,
  inlines:{title:p?.data.titleHTML,lead:p?.data.leadHTML},pages:pagesOf(p?.data||{}),opening:cleanHTML(p?.data.openingHTML||'')}
 form.elements.format.onchange=()=>$('#worksField').hidden=form.elements.format.value!=='long'
 form.elements.format.onchange()
 form.oninput=e=>{
  studio.dirty=true
  if(e.target.name==='title_sv')studio.inlines.title=''
  if(e.target.name==='lead_sv')studio.inlines.lead=''
 }
 form.querySelector('#visual').onclick=()=>showStudio(false)
 $('#previewSV').onclick=()=>showStudio(true)
 showStudio(false)
}
function showColumns(){
 const {cache,bar}=studio
 studio.active=false
 pageObserver.disconnect()
 shortWindow.close()
 document.body.classList.remove('composing','reading','writingNote')
 bar.hidden=true
 studio.tools.hidden=true
 main.replaceChildren(...cache.childNodes)
 $('#layout').classList.add('wide')
 chromeText()
 window.scrollTo(0,0)
}
function studioData(){
 const {form,p,pages,opening}=studio
 const data={...p?.data,...Object.fromEntries(new FormData(form))}
 data.pick=form.elements.pick.checked
 data.topic=Number(data.topic)
 data.titleHTML=studio.inlines.title||''
 data.leadHTML=studio.inlines.lead||''
 data.rich_sv=pages
 data.body_sv=pages.map(plainText).join('\n\n---\n\n')
 data.openingHTML=opening
 data.opening_sv=plainText(opening)
 return data
}
function showStudio(preview,page=0){
 const {form,bar,cache,p}=studio
 const data=studioData()
 data.topic=Number(data.topic)
 if(!studio.active)cache.append(...main.childNodes)
 studio.active=true
 studio.preview=preview
 studio.tools.hidden=preview
 studio.range=null
 pageObserver.disconnect()
 shortWindow.close()
 $('#layout').classList.remove('wide')
 const long=data.format==='long'
 document.body.classList.toggle('composing',!preview)
 document.body.classList.toggle('writingNote',!long&&!preview)
 document.body.classList.remove('reading')
 bar.hidden=preview
 window.scrollTo(0,0)
 const copy={...p,data}
 if(long){
  book(copy)
  bookView.show(page)
 }else{
  main.innerHTML=home([copy,...posts.filter(x=>x.published_at&&x.id!==p?.id)])
  openShort(copy)
 }
 if(preview){
  const back=long?$('.readerBar [data-exit]'):$('.lights [data-exit]')
  back.title='Tillbaka till redigering'
  back.setAttribute('aria-label',back.title)
  if(long)back.textContent='← Redigera'
  return
 }
 bar.innerHTML=`
 <button id="columns">← Inställningar</button>
 <select aria-label="Inläggstyp" id="type"><option value="short">Kort</option><option value="long">Långt</option></select>

 ${long?'<button id="addSheet">+ Ny sida</button><button id="dropSheet" title="Ta bort sista manuella sidan">− Sista sidan</button>':''}
 <button id="preview">Förhandsgranska</button>
 <button id="saveDraft">${p?.published_at?'Avpublicera':'Spara utkast'}</button>
 <button id="publish">${p?.published_at?'Uppdatera':'Publicera'}</button>`
 $('#columns').onclick=showColumns
 $('#type').value=data.format
 $('#type').onchange=e=>{
  form.elements.format.value=e.target.value
  form.elements.format.onchange()
  studio.dirty=true
  showStudio(false)
 }
 $('#preview').onclick=()=>showStudio(true,long?bookView.index:0)
 $('#saveDraft').onclick=()=>{
  if(p?.published_at&&!confirm('Avpublicera inlägget och spara det som utkast?'))return
  submitCopy('draft')
 }
 $('#publish').onclick=()=>submitCopy('publish')
 editable($(long?'.byline h1':'#noteTitle'),'title','Rubrik')
 editable($(long?'.intro':'.question p'),'lead','Ingress')
 if(long){
  editable($('.opening'),'opening','Text under bilden')
  const sheets=Array.from(main.querySelectorAll('.sheet'))
  sheets.forEach((el,i)=>editable(el,'body','Brödtext '+(i+1),i))
  $('#dropSheet').hidden=sheets.length===1
  $('#addSheet').onclick=()=>{
   studio.pages.push('')
   studio.dirty=true
   showStudio(false)
   const last=Array.from(main.querySelectorAll('.sheet')).at(-1)
   last.focus({preventScroll:true})
   bookView.layout(last)
   if(matchMedia('(max-width:919px)').matches)last.scrollIntoView({block:'center'})
  }
  $('#dropSheet').onclick=()=>{
   if(plainText(studio.pages.at(-1))&&!confirm('Ta bort sista manuella sidan och dess text?'))return
   studio.pages.pop()
   studio.dirty=true
   showStudio(false)
  }
  bookView.layout()
 }else editable($('.answer'),'body','Brödtext')
 mountFormatBar(long)
}
function submitCopy(action){
 const {form}=studio
 showColumns()
 form.requestSubmit(form.querySelector('[value="'+action+'"]'))
}
function readCopy(el){
 function text(n){
  if(n.nodeType===3)return n.nodeValue
  if(n.nodeName==='BR')return '\n'
  const value=Array.from(n.childNodes,text).join('')
  if(n.matches('em,i')||n.style.fontStyle==='italic')return '*'+value+'*'
  return n.matches('p,div')?'\n\n'+value+'\n\n':value
 }
 return Array.from(el.childNodes,text).join('').replaceAll('\u00a0',' ').replace(/\n{3,}/g,'\n\n').trim()
}
function editable(el,key,label,index){
 const area=studio.form.elements[key+'_sv']
 const rich=key==='body'||key==='opening'
 el.dataset.rich=rich?'true':'inline'
 el.contentEditable='true'
 el.setAttribute('role','textbox')
 el.setAttribute('aria-label',label)
 el.dataset.hint=label
 if(!el.textContent.trim()&&!el.querySelector('table')){
  if(rich)el.innerHTML='<p><br></p>'
  else el.replaceChildren()
 }
 if(rich)el.onfocus=()=>document.execCommand('defaultParagraphSeparator',false,'p')
 el.onpaste=e=>{
  e.preventDefault()
  const text=e.clipboardData.getData('text/plain')
  document.execCommand('insertText',false,rich?text:text.replace(/\s*\n\s*/g,' '))
 }
 el.ondrop=e=>e.preventDefault()
 el.onbeforeinput=e=>{
  if(!rich&&['insertParagraph','insertLineBreak'].includes(e.inputType))e.preventDefault()
 }
 el.oninput=()=>{
  studio.dirty=true
  if(key==='opening')studio.opening=cleanHTML(el.innerHTML)
  else if(key==='body'){
   const html=cleanHTML(el.innerHTML)
   if(index==null)studio.pages=[html]
   else studio.pages[index]=html
  }else{
   area.value=readCopy(el)
   studio.inlines[key]=cleanHTML(el.innerHTML,true)
  }
  if(document.body.classList.contains('reading')){
   const selection=window.getSelection()
   const caret=selection.rangeCount?selection.getRangeAt(0).cloneRange():null
   caret?.collapse(false)
   bookView.layout(caret)
  }
 }
}
window.addEventListener('beforeunload',event=>{
 if(studio?.dirty){event.preventDefault();event.returnValue=''}
})
