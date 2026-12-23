// The bilingual form holds the unsaved copy, including when a reader is open.
let studio=null
function closeStudio(){
 if(!studio)return
 studio.bar.remove()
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
 studio={p,form,bar,cache,active:false,preview:false,dirty:false,saving:false}
 form.oninput=()=>studio.dirty=true
 form.querySelector('#visual').onclick=()=>showStudio(false)
 for(const l of ['sv','en'])form.querySelector('#preview'+l.toUpperCase()).onclick=()=>{
  lang=l
  showStudio(true)
 }
 showStudio(false)
}
function showColumns(){
 const {cache,bar}=studio
 studio.active=false
 pageObserver.disconnect()
 shortWindow.close()
 document.body.classList.remove('composing','reading','writingNote')
 bar.hidden=true
 main.replaceChildren(...cache.childNodes)
 $('#layout').classList.add('wide')
 chromeText()
 window.scrollTo(0,0)
}
function switchStudio(l){
 if(l===lang)return
 lang=l
 showStudio(studio.preview)
}
function showStudio(preview,page=0){
 const {form,bar,cache,p}=studio
 const data=Object.fromEntries(new FormData(form))
 data.topic=Number(data.topic)
 if(!studio.active)cache.append(...main.childNodes)
 studio.active=true
 studio.preview=preview
 document.documentElement.lang=lang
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
  back.title=t('Tillbaka till redigering','Back to editing')
  back.setAttribute('aria-label',back.title)
  if(long)back.textContent=t('← Redigera','← Edit')
  return
 }
 bar.innerHTML=`
 <button id="columns">← Inställningar &amp; kolumner</button>
 <select aria-label="Inläggstyp" id="type"><option value="short">Kort</option><option value="long">Långt</option></select>
 <nav>${languages()}</nav>
 ${long?'<button id="addSheet">+ Ny sida</button><button id="dropSheet" title="Ta bort sista manuella sidan">− Sista sidan</button>':''}
 <button id="preview">Förhandsgranska</button>
 <button id="saveDraft">${p?.published_at?'Avpublicera':'Spara utkast'}</button>
 <button id="publish">${p?.published_at?'Uppdatera':'Publicera'}</button>`
 $('#columns').onclick=showColumns
 $('#type').value=data.format
 $('#type').onchange=e=>{
  form.elements.format.value=e.target.value
  studio.dirty=true
  showStudio(false)
 }
 $('#preview').onclick=()=>showStudio(true,long?bookView.index:0)
 $('#saveDraft').onclick=()=>{
  if(p?.published_at&&!confirm('Avpublicera inlägget och spara det som utkast?'))return
  submitCopy('draft')
 }
 $('#publish').onclick=()=>submitCopy('publish')
 editable($(long?'.byline h1':'#noteTitle'),'title',t('Rubrik','Title'))
 editable($(long?'.intro':'.question p'),'lead',t('Ingress','Introduction'))
 if(long){
  const sheets=Array.from(main.querySelectorAll('.sheet'))
  sheets.forEach((el,i)=>editable(el,'body',t('Brödtext','Body')+(i?' · '+(i+1):''),i))
  $('#dropSheet').hidden=sheets.length===1
  $('#addSheet').onclick=()=>{
   const area=form.elements['body_'+lang]
   area.value+='\n\n---\n\n'
   studio.dirty=true
   showStudio(false)
   const last=$('.sheet:last-child')
   last.focus({preventScroll:true})
   bookView.layout(last)
   if(matchMedia('(max-width:919px)').matches)last.scrollIntoView({block:'center'})
  }
  $('#dropSheet').onclick=()=>{
   const area=form.elements['body_'+lang]
   const sheets=splitSheets(area.value)
   if(sheets.pop()&&!confirm('Ta bort sista manuella sidan och dess text på '+lang.toUpperCase()+'?'))return
   area.value=sheets.join('\n\n---\n\n')
   studio.dirty=true
   showStudio(false)
  }
  bookView.layout()
 }else editable($('.answer'),'body',t('Brödtext','Body'))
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
 const area=studio.form.elements[key+'_'+lang]
 el.contentEditable='true'
 el.setAttribute('role','textbox')
 el.setAttribute('aria-label',label)
 el.dataset.hint=label
 if(!el.textContent.trim()){
  if(key==='body')el.innerHTML='<p><br></p>'
  else el.replaceChildren()
 }
 if(key==='body')el.onfocus=()=>document.execCommand('defaultParagraphSeparator',false,'p')
 el.onpaste=e=>{
  e.preventDefault()
  const text=e.clipboardData.getData('text/plain')
  document.execCommand('insertText',false,key==='body'?text:text.replace(/\s*\n\s*/g,' '))
 }
 el.ondrop=e=>e.preventDefault()
 el.onbeforeinput=e=>{
  if(e.inputType.startsWith('format')&&e.inputType!=='formatItalic')e.preventDefault()
  if(key!=='body'&&['insertParagraph','insertLineBreak'].includes(e.inputType))e.preventDefault()
 }
 el.oninput=()=>{
  studio.dirty=true
  const value=readCopy(el)
  if(index==null)area.value=value
  else{
   const pages=splitSheets(area.value)
   pages[index]=value
   area.value=pages.join('\n\n---\n\n')
  }
  if(key==='title'&&$('.verso figcaption p:last-child span:last-child')){
   $('.verso figcaption p:last-child span:last-child').innerHTML=fmt(value)+' · '+topics()[studio.form.elements.topic.value]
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
