const shortWindow=document.querySelector('#note')
const formatOf=p=>p?.data.format || examples.find(x=>x.id===p?.id)?.data.format || 'short'
const splitSheets=s=>s.split(/(?:^|\n)[ \t]*---[ \t]*(?:\n|$)/).map(s=>s.trim())
const paragraphs=p=>bodyHTML(splitSheets(p.data['body_'+lang]).join('\n\n'))
const bodyHTML=s=>s.split(/\n\s*\n/).map(s=>'<p>'+fmt(s)+'</p>').join('')
function readerTitle(p){
 document.title=p.data['title_'+lang].replaceAll('*','')+' · svenska.dev'
}
function languages(){
 return ['sv','en'].map(l=>`<button lang="${l}" data-language="${l}" aria-pressed="${l===lang}">${l.toUpperCase()}</button>`).join('')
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
 const l=e.target.closest('[data-language]')?.dataset.language
 if(l&&l!==lang)document.getElementById(l).click()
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
  <div class="lights">${tool(t('Stäng','Close'),'×','data-exit')}${tool(t('Mindre fönster','Smaller window'),'−','data-mode="small"')}${tool(t('Större fönster','Larger window'),'+','data-mode="large"')}</div>
  <h1 id="noteTitle">${title(p)}</h1>
  <nav>${languages()}</nav>
 </div>
 <div class="tools">
  ${tool(t('Till brödtexten','Go to text'),'¶ ﹀','id="jump"')}
  <select id="font" aria-label="${t('Typsnitt','Font')}"><option>Helvetica</option><option>Georgia</option><option>Outfit</option></select>
  <select id="weight" aria-label="${t('Stil','Style')}"><option value="regular">Regular</option><option value="bold">Bold</option><option value="italic">Italic</option></select>
  <select id="size" aria-label="${t('Textstorlek','Font size')}">${[20,24,32,40,48,56,64].map(n=>`<option ${n===48?'selected':''}>${n}</option>`).join('')}</select>
  ${tool(t('Invertera färger','Invert colours'),'<span></span>','id="invert" aria-pressed="false"')}
  <div class="styles">${['bold','italic','underline'].map((k,i)=>tool([t('Fet','Bold'),t('Kursiv','Italic'),t('Understruken','Underline')][i],['<b>B</b>','<i>I</i>','<u>U</u>'][i],`data-style="${k}" aria-pressed="false"`)).join('')}</div>
  <div class="align">${['left','center','right','justify'].map((k,i)=>tool([t('Vänster','Left'),t('Centrera','Center'),t('Höger','Right'),t('Marginaljustera','Justify')][i],'<span></span>',`data-align="${k}" aria-pressed="${i===0}"`)).join('')}</div>
  <select id="spacing" aria-label="${t('Radavstånd','Line spacing')}"><option>1.0</option><option>1.2</option><option>1.5</option><option>2.0</option></select>
 </div>
 <div class="ruler" aria-hidden="true">${Array.from({length:18},(_,i)=>'<span>'+i+'</span>').join('')}</div>
 <article class="noteText" tabindex="0" autofocus><div class="question"><p>${field(p,'lead')}</p>${tool(t('Läs vidare','Continue reading'),'↓','id="continue"')}</div><div class="answer">${paragraphs(p)}</div></article>`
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
const captions={
 25:'Anders Zorn, <em>Midsommardans</em>, 1897.',
 43:'<em>Äldre Västgötalagen</em>, fol. 21.',
 50:'Carl Larsson, <em>August Strindberg</em>, 1899.',
 44:'<em>Gustav Vasas bibel</em>, 1541.',
 10:'Carl Larsson, <em>Blomsterfönstret</em>, 1894.',
 58:'August Strindberg, <em>Staden</em>, 1903.',
 14:'Carl Larsson, <em>Bron</em>, 1912.',
 70:'Bruno Liljefors, <em>Morgonstämning vid havet</em>, 1896.',
 67:'Bruno Liljefors, <em>Vinterlandskap med räv</em>.',
 13:'Carl Larsson, <em>Under kastanjen</em>.'
}
function book(p){
 readerTitle(p)
 document.body.classList.add('reading')
 const credit=captions[p.data.image.match(/^assets\/(\d+)\.webp$/)?.[1]]
 const topic=topics()[p.data.topic]
 main.innerHTML=`
 <div class="readerBar">
  ${tool(t('Tillbaka','Back'),'← <span>svenska.dev</span>','data-exit')}
  <nav>${languages()}${tool(t('Stäng','Close'),'×','data-exit')}</nav>
 </div>
 <article class="spread">
  <figure class="leaf verso">
   ${img(p)}
   <figcaption>
    ${credit?'<p><span>Fig. 1</span><span>'+credit+'</span></p>':''}
    <p><span>§</span><span>${title(p)} · ${topic}</span></p>
   </figcaption>
   <div class="folio">2</div>
  </figure>
  <div class="leaf recto">
   <div class="byline"><div class="number">3</div><h1>${title(p)}</h1><p>${topic}</p></div>
   <div class="folio">svenska.dev</div>
  </div>
  <section class="prose" tabindex="0" aria-label="${t('Artikel','Article')}">
   <p class="intro">${field(p,'lead')}</p>
   ${splitSheets(p.data['body_'+lang]).map(sheet=>'<div class="sheet">'+bodyHTML(sheet)+'</div>').join('')}
  </section>
 </article>
 <div class="turns" hidden>${tool(t('Föregående','Previous'),'←','id="prev"')}<span aria-live="polite"></span>${tool(t('Nästa','Next'),'→','id="next"')}</div>`
 const prose=$('.prose')
 const print=prose.innerText.slice(0,1600)
 for(const leaf of main.querySelectorAll('.leaf')){
  const bleed=document.createElement('div')
  bleed.className='bleed'
  bleed.setAttribute('aria-hidden','true')
  bleed.dataset.print=(print+'\n\n').repeat(4)
  leaf.prepend(bleed)
 }
 setupSpreads(prose)
}
document.addEventListener('keydown',e=>{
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

// One continuous flow. Its first column is reserved for the illustration.
let bookView
const pageObserver=new ResizeObserver(()=>bookView?.layout())
function setupSpreads(prose){
 const spread=$('.spread'), turns=$('.turns')
 let index=0, count=1, stride=0, busy=false
 function show(i){
  index=Math.max(0,Math.min(i,count-1))
  const more=index>0
  spread.classList.toggle('continued',more)
  $('.verso .folio').textContent=2+index*2
  $('.recto .folio').textContent=more?3+index*2:'svenska.dev'
  turns.hidden=count<2
  $('.turns span').textContent=(index+1)+' / '+count
  $('#prev').disabled=!index
  $('#next').disabled=index>=count-1
  prose.scrollLeft=index*stride
 }
 function layout(target){
  if(!prose.isConnected)return
  busy=true
  const css=getComputedStyle(prose)
  const gap=parseFloat(css.columnGap)||0
  stride=parseFloat(css.width)+gap
  prose.classList.remove('pad')
  const mobile=css.columnCount==='auto'
  if(!mobile){
   const columns=Math.round((prose.scrollWidth+gap)*2/stride)
   if(columns%2)prose.classList.add('pad')
   count=Math.ceil(columns/2)
  }else count=1
  if(target&&!mobile){
   const rect=target.getClientRects()[0]
   if(rect)index=Math.floor((rect.left-prose.getBoundingClientRect().left+prose.scrollLeft+1)/stride)
  }
  show(index)
  busy=false
 }
 $('#prev').onclick=()=>show(index-1)
 $('#next').onclick=()=>show(index+1)
 prose.onscroll=()=>{
  if(!busy&&Math.abs(prose.scrollLeft-index*stride)>1)show(Math.round(prose.scrollLeft/stride))
 }
 bookView={layout,show,get index(){return index}}
 pageObserver.observe(prose)
 document.fonts.ready.then(()=>layout())
 layout()
}
