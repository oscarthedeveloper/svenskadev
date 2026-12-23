const shortWindow=document.querySelector('#note')
const formatOf=p=>p?.data.format || examples.find(x=>x.id===p?.id)?.data.format || 'short'
const splitSheets=s=>s.split(/(?:^|\n)[ \t]*---[ \t]*(?:\n|$)/).map(s=>s.trim())
const paragraphs=p=>pagesOf(p.data).join('')
const bodyHTML=s=>s.split(/\n\s*\n/).map(s=>'<p>'+fmt(s)+'</p>').join('')
function readerTitle(p){
 document.title=p.data.title_sv.replaceAll('*','')+' · svenska.dev'
}
// Keep the original search and scroll position when returning from either reader.
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#artikel/"]')
 if(a&&!e.defaultPrevented&&e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){
  e.preventDefault()
  const state={query:document.querySelector('input[type="search"]')?.value,y:scrollY}
  history.replaceState(state,'')
  history.pushState({...state,origin:location.hash},'',a.hash)
  render()
 }
 if(e.target.closest('[contenteditable] a'))e.preventDefault()
 if(e.target.closest('[data-exit]'))leaveArticle()
})
function leaveArticle(){
 if(studio?.active)return studio.preview ? showStudio(false,document.body.classList.contains('reading')?bookView.index:0) : showColumns()
 if(history.state?.origin!=null)history.back()
 else location.replace('#')
}
shortWindow.oncancel=e=>{e.preventDefault();leaveArticle()}
shortWindow.onclick=e=>{
 if(e.target===shortWindow){
  const r=shortWindow.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)leaveArticle()
 }
}
function tool(label,content,attrs=''){
 return `<button aria-label="${label}" title="${label}" ${attrs}>${content}</button>`
}
function openShort(p){
 readerTitle(p)
 shortWindow.className=''
 shortWindow.innerHTML=`
 <div class="topbar">
  <div class="lights">${tool('Stäng','×','data-exit')}${tool('Mindre fönster','−','data-mode="small"')}${tool('Större fönster','+','data-mode="large"')}</div>
  <h1 id="noteTitle">${inlineText(p,'title')}</h1>
  <span class="balance"></span>
 </div>
 <div class="tools">
  ${tool('Till brödtexten','¶ ﹀','id="jump"')}
  <select id="font" aria-label="${'Typsnitt'}"><option>Helvetica</option><option>Georgia</option><option>Outfit</option></select>
  <select id="weight" aria-label="${'Stil'}"><option value="regular">Regular</option><option value="bold">Bold</option><option value="italic">Italic</option></select>
  <select id="size" aria-label="${'Textstorlek'}">${[20,24,32,40,48,56,64].map(n=>`<option ${n===48?'selected':''}>${n}</option>`).join('')}</select>
  ${tool('Invertera färger','<span></span>','id="invert" aria-pressed="false"')}
  <div class="styles">${['bold','italic','underline'].map((k,i)=>tool(['Fet','Kursiv','Understruken'][i],['<b>B</b>','<i>I</i>','<u>U</u>'][i],`data-style="${k}" aria-pressed="false"`)).join('')}</div>
  <div class="align">${['left','center','right','justify'].map((k,i)=>tool(['Vänster','Centrera','Höger','Marginaljustera'][i],'<span></span>',`data-align="${k}" aria-pressed="${i===0}"`)).join('')}</div>
  <select id="spacing" aria-label="${'Radavstånd'}"><option>1.0</option><option>1.2</option><option>1.5</option><option>2.0</option></select>
 </div>
 <div class="ruler" aria-hidden="true">${Array.from({length:18},(_,i)=>'<span>'+i+'</span>').join('')}</div>
 <article class="noteText" tabindex="0" autofocus><div class="question"><p>${inlineText(p,'lead')}</p>${tool('Läs vidare','↓','id="continue"')}</div><div class="answer rich">${paragraphs(p)}</div></article>`
 const paper=$('.noteText')
 $('#continue').onclick=$('#jump').onclick=()=>{paper.scrollTop=$('.answer').offsetTop;paper.focus()}
 $('#font').onchange=e=>paper.style.fontFamily=e.target.value+',Arial,sans-serif'
 $('#size').onchange=e=>paper.style.setProperty('--scale',e.target.value/48)
 $('#spacing').onchange=e=>paper.style.setProperty('--space',e.target.value)
 $('#weight').onchange=e=>{
  for(const name of ['bold','italic'])setStyle(name,e.target.value===name)
 }
 function setStyle(name,on){
  paper.classList.toggle(name,on)
  $('[data-style="'+name+'"]').setAttribute('aria-pressed',on)
 }
 $('#invert').onclick=e=>e.currentTarget.setAttribute('aria-pressed',paper.classList.toggle('dark'))
 for(const b of shortWindow.querySelectorAll('[data-mode]'))b.onclick=()=>shortWindow.className=shortWindow.className===b.dataset.mode?'':b.dataset.mode
 for(const b of shortWindow.querySelectorAll('[data-style]'))b.onclick=()=>{
  setStyle(b.dataset.style,!paper.classList.contains(b.dataset.style))
  $('#weight').value=paper.classList.contains('bold')?'bold':paper.classList.contains('italic')?'italic':'regular'
 }
 for(const b of shortWindow.querySelectorAll('[data-align]'))b.onclick=()=>{
  paper.style.textAlign=b.dataset.align
  for(const other of shortWindow.querySelectorAll('[data-align]'))other.setAttribute('aria-pressed',other===b)
 }
 if(studio?.active&&!studio.preview)shortWindow.show()
 else shortWindow.showModal()
}
document.addEventListener('keydown',e=>{
 if(document.querySelector('#toolDialog[open]'))return
 if(studio?.active&&e.key==='Escape'){
  if(!shortWindow.open||!studio.preview)leaveArticle()
  return
 }
 if(!document.body.classList.contains('reading')||e.target.isContentEditable||e.target.closest('input,select,textarea'))return
 if(e.key==='Escape')leaveArticle()
 if(e.altKey||e.ctrlKey||e.metaKey||$('.turns').hidden)return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault()
  $(e.key==='ArrowRight'?'#next':'#prev').click()
 }
})


function worksList(value){
 return (value||'').split('\n').map(line=>line.trim()).filter(Boolean)
  .map(line=>{const [name,...url]=line.split('|');return {name:name.trim(),url:url.join('|').trim()}})
}
function validWorks(value){
 return worksList(value).every(w=>w.name&&(!w.url||webURL(w.url)))
}
function references(value){
 const items=worksList(value)
 if(!items.length)return ''
 return '<section class="works"><h2>Uppmärksammade verk</h2>'+items.map(w=>
  webURL(w.url)?'<a href="'+esc(w.url)+'" target="_blank" rel="noopener noreferrer">'+esc(w.name)+' ↗</a>':'<cite>'+esc(w.name)+'</cite>').join('')+'</section>'
}
function book(p){
 readerTitle(p)
 document.body.classList.add('reading')
 const {data}=p
 const topic=topics()[data.topic].replace('Språkhistoria','Språk&shy;historia')
 main.innerHTML=`
 <div class="readerBar">
  ${tool('Tillbaka','← <span>svenska.dev</span>','data-exit')}
  <nav>${tool('Stäng','×','data-exit')}</nav>
 </div>
 <article class="spread">
  <div class="pages">
   <section class="verso">
    <div class="mainArt">${img(p)}</div>
    <div class="leftCopy">
     <div class="vignette portrait" aria-hidden="true"><img src="assets/50.webp" alt=""></div>
     <div class="genre">${topic}</div>
     <div class="intro">${inlineText(p,'lead')}</div>
     <div class="vignette manuscript" aria-hidden="true"><img src="assets/43.webp" alt=""></div>
     <div class="opening rich">${cleanHTML(data.openingHTML||'')}</div>
     ${references(data.works)}
    </div>
   </section>
   ${pagesOf(data).map((html,i)=>`<section class="run">
    ${i===0?'<div class="byline"><h1>'+inlineText(p,'title')+'</h1></div>':''}
    <div class="sheet rich">${html}</div>
   </section>`).join('')}
   <div class="endpaper" hidden></div>
  </div>
  <div class="folio first"></div><div class="folio second"></div>
 </article>
 <div class="turns" hidden>${tool('Föregående','←','id="prev"')}<span aria-live="polite"></span>${tool('Nästa','→','id="next"')}</div>`
 setupSpreads($('.pages'))
}
let bookView
const pageObserver=new ResizeObserver(()=>bookView?.layout())
function setupSpreads(pages){
 const turns=$('.turns'),end=$('.endpaper')
 const runs=Array.from(pages.querySelectorAll('.run'))
 let index=0,count=1,stride=0
 function show(i){
  index=Math.max(0,Math.min(i,count-1))
  $('.folio.first').textContent=1+index*2
  $('.folio.second').textContent=2+index*2
  turns.hidden=count<2
  $('.turns span').textContent=(index+1)+' / '+count
  $('#prev').disabled=!index
  $('#next').disabled=index>=count-1
  pages.scrollLeft=index*stride
 }
 function layout(target){
  if(!pages.isConnected)return
  stride=pages.getBoundingClientRect().width
  const desktop=matchMedia('(min-width:920px)').matches
  let leaves=1
  for(const run of runs){
   const text=run.querySelector('.sheet')
   // Two equal columns per printed page. The column pitch is one quarter of a spread.
   const n=desktop?Math.max(1,Math.ceil((text.scrollWidth-text.clientWidth-1)/(stride/2))+1):1
   run.style.setProperty('--leaves',n)
   leaves+=n
  }
  end.hidden=!desktop||leaves%2===0
  count=desktop?Math.ceil(leaves/2):1
  if(target&&desktop){
   const rect=target.getClientRects()[0]
   if(rect)index=Math.floor((rect.left-pages.getBoundingClientRect().left+pages.scrollLeft+1)/stride)
  }
  show(index)
 }
 $('#prev').onclick=()=>show(index-1)
 $('#next').onclick=()=>show(index+1)
 pages.onscroll=()=>{
  if(Math.abs(pages.scrollLeft-index*stride)>1)show(Math.round(pages.scrollLeft/stride))
 }
 bookView={layout,show,get index(){return index}}
 pageObserver.observe(pages)
 pageObserver.observe($('.byline'))
 document.fonts.ready.then(()=>layout())
 layout()
}
