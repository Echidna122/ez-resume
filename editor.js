function pdfName(){
 const stem=d.name.normalize('NFC').trim().replace(/[^\p{L}\p{M}\p{N}-]+/gu,'_').replace(/^_+|_+$/g,'').slice(0,75)
 return stem?stem+'_Resume':'Resume'
}
function privacy(){
 modal('Privacy on this device','<p>Editing, photo cropping and PDF generation run in your browser. The editor does not send your resume or photo to a server.</p><p>The hosted site requests app files, fonts and an example from the host. The host can receive ordinary request data such as your IP address.</p><p>Autosave keeps personal details and cropped photos in this browser profile. Anyone using this profile can open them. Clearing site data removes local copies. Changing devices or site addresses does not transfer them.</p><p>JSON backups include hidden entries and photos. LaTeX exports include editable data for visible entries. Share the PDF when applying.</p>'+btn('close','Check','Got it','primary'))
}
function moveItem(s,i,j){
 if(s.excluded)move(s.excluded,i,j)
 return move(s.items,i,j)
}
function richField(path,label){
 const value=path.split('.').reduce((a,k)=>a[k],d)
 const html=segments(value).map(([v,style,url])=>{
  let text=esc(v)
  if(style&1)text='<b>'+text+'</b>'
  if(style&2)text='<i>'+text+'</i>'
  if(style&4)text='<u>'+text+'</u>'
  if(safeWeb(url))text='<a href="'+esc(url)+'">'+text+'</a>'
  return text
 }).join('')
 return '<div class="richBox wide"><div class=row><span class=grow>'+label+'</span><div class=inlineTools>'+
  btn('mark:bold','Bold','','','Bold')+btn('mark:italic','Italic','','','Italic')+btn('mark:underline','Underline','','','Underline')+btn('mark:link','Link2','','','Add or edit link')+btn('mark:clear','RemoveFormatting','','','Clear formatting')+
  '</div></div><div class=rich role=textbox aria-label="'+label+'" contenteditable=true spellcheck=true data-path="'+path+'">'+html+'</div></div>'
}
function readRich(el){
 let runs=[]
 function walk(node,bits,url){
  if(node.nodeType===3){
   let v=node.nodeValue.replace(/\u00a0/g,' '),last=runs.at(-1)
   if(last&&last[1]===bits&&last[2]===url)last[0]+=v
   else if(v)runs.push([v,bits,url])
   return
  }
  if(node.nodeType!==1)return
  let tag=node.tagName
  if(tag==='BR')return
  if(tag==='B'||tag==='STRONG'||node.style.fontWeight==='bold')bits|=1
  if(tag==='I'||tag==='EM'||node.style.fontStyle==='italic')bits|=2
  if(tag==='U'||node.style.textDecoration.includes('underline'))bits|=4
  if(tag==='A')url=node.getAttribute('href')||''
  node.childNodes.forEach(n=>walk(n,bits,url))
 }
 walk(el,0,'')
 if(!runs.length)return ''
 if(runs.length===1&&!runs[0][1]&&!runs[0][2]&&!/[*\[]/.test(runs[0][0]))return runs[0][0]
 return runPrefix+JSON.stringify(runs)
}
let linkEdit
function mark(button,cmd){
 const box=button.closest('.richBox').querySelector('.rich')
 let selection=getSelection()
 if(!box.contains(selection.anchorNode))box.focus()
 if(cmd==='link'){
  let range=selection.rangeCount?selection.getRangeAt(0).cloneRange():document.createRange()
  if(!box.contains(range.commonAncestorContainer)){range.selectNodeContents(box);range.collapse(false)}
  let node=range.startContainer,anchor=(node.nodeType===1?node:node.parentElement).closest('a')
  if(anchor)range.selectNode(anchor)
  linkEdit={box,range}
  modal('Add a link','<label>Display text<input id=linkText value="'+esc(range.toString())+'"></label><label>Web address<input id=linkURL type=url placeholder="https://example.com" value="'+esc(anchor?.getAttribute('href')||'')+'"></label><div id=linkHint role=alert></div><div class=buttons>'+btn('close',null,'Cancel')+btn('saveLink',null,'Apply','primary')+'</div>')
  return
 }
 box.focus()
 if(cmd==='clear'){document.execCommand('unlink');document.execCommand('removeFormat')}
 else document.execCommand(cmd)
 box.dispatchEvent(new Event('input',{bubbles:true}))
}
function saveLink(){
 let {box,range}=linkEdit,url=$('#linkURL').value.trim()
 if(!/^https?:\/\//i.test(url))url='https://'+url
 try{if(!safeWeb(url))throw Error()}
 catch{$('#linkHint').textContent='Use a valid http or https address.';return}
 let a=document.createElement('a');a.href=url;a.textContent=$('#linkText').value.trim()||url
 dialog.close();box.focus();range.deleteContents();range.insertNode(a);range.setStartAfter(a);range.collapse(true)
 getSelection().removeAllRanges();getSelection().addRange(range)
 box.dispatchEvent(new Event('input',{bubbles:true}));linkEdit=null
}
const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
let activeDate
function dateField(q){
 return '<div data-dates>'+field(q+2,'Dates',true,'Jan 2024 – Present')+btn('dates','CalendarDays','','','Choose dates')+'</div>'
}
function dates(b){
 activeDate=b.closest('[data-dates]').querySelector('input')
 let [from,to]=activeDate.value.trim().split(/\s*[–—-]\s*/)
 function part(label,id,v=''){
  let year=v.match(/\b\d{4}\b/)?.[0]||'',month=v.slice(0,3)
  return '<fieldset><legend>'+label+'</legend><div class=row><label class=grow>Month<select id='+id+'M><option value="">Year only</option>'+months.map(m=>'<option '+(m===month?'selected':'')+'>'+m+'</option>').join('')+'</select></label><label class=grow>Year<input type=number inputmode=numeric min=1000 max=9999 placeholder="YYYY" id='+id+'Y value="'+year+'"></label></div></fieldset>'
 }
 modal('Choose dates',part('Start','from',from)+part('End (optional)','to',to)+'<label class="row ongoing"><input type=checkbox id=current '+(/^present$/i.test(to)?'checked':'')+'> Present</label><p class=tiny>For a semester or custom date, type directly into the Dates field.</p><div id=dateHint role=alert></div><div class=buttons>'+btn('close',null,'Cancel')+btn('applyDates',null,'Apply dates','primary')+'</div>')
 $('#current').onchange=()=>{$('#toM').disabled=$('#toY').disabled=$('#current').checked}
 $('#current').onchange()
}
function applyDates(){
 const start=$('#fromY').value,end=$('#toY').value,now=$('#current').checked
 let m=$('#fromM').value,n=$('#toM').value
 if(!/^[1-9]\d{3}$/.test(start)||(!now&&(end||n)&&!/^[1-9]\d{3}$/.test(end))){$('#dateHint').textContent='Enter a four-digit year for each selected date.';return}
 if(!now&&end&&(end<start||end===start&&m&&n&&months.indexOf(m)>months.indexOf(n))){$('#dateHint').textContent='End date must be on or after the start date.';return}
 activeDate.value=[(m+' '+start).trim(),now?'Present':(n+' '+end).trim()].filter(Boolean).join(' – ')
 activeDate.dispatchEvent(new Event('input',{bubbles:true}));dialog.close();activeDate.focus()
}
function setupEditing(){
 document.addEventListener('mousedown',e=>{if(e.target.closest('.inlineTools'))e.preventDefault()})
 document.addEventListener('paste',e=>{
  if(!e.target.closest('.rich'))return
  e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain').replace(/[\r\n]+/g,' '))
 })
 document.addEventListener('keydown',e=>{if(e.target.closest('.rich')&&e.key==='Enter'&&!e.isComposing){e.preventDefault();e.target.blur()}})
 document.addEventListener('drop',e=>{if(e.target.closest('.rich'))e.preventDefault()},true)
 document.addEventListener('selectionchange',()=>{
  const node=getSelection()?.anchorNode
  const box=(node?.nodeType===1?node:node?.parentElement)?.closest('.richBox')
  if(box)for(const cmd of ['bold','italic','underline'])box.querySelector('[data-act="mark:'+cmd+'"]').setAttribute('aria-pressed',String(document.queryCommandState(cmd)))
 })
}

let watch,issue
function badCharacter(symbol){
 issue=null
 function check(v,path,title,section=-1,entry=-1){
  if(issue)return
  const char=symbol?(v.includes(symbol)?symbol:null):
   v.match(/[\p{Extended_Pictographic}\u200d]|[^\u0000-\uFFFF]/gu)?.find(c=>
    !Object.hasOwn(symbolSlots,c)&&!Object.hasOwn(substitutions,c))
  if(char)issue={char,path,title,section,entry}
 }
 for(const k of ['name','email','phone','website','location','linkedin','github'])check(d[k],k,'Personal details')
 d.sections.forEach((s,i)=>{
  if(s.hidden)return
  const p='sections.'+i+'.'
  check(s.title,p+'title','Section heading',i)
  s.items.forEach((a,j)=>{
   if(s.excluded?.[j])return
   a.forEach((v,k)=>{
    const q=p+'items.'+j+'.'+k,label=(s.title||'Section')+' · entry '+(j+1)
    // Check only text printed on the page. Link destinations are URL encoded.
    if(Array.isArray(v))v.forEach((text,l)=>check(plainText(text),q+'.'+l,label+' · bullet '+(l+1),i,j))
    else if(k!==5)check(s.type==='Summary'||(s.type==='Skills'&&k===1)?plainText(v):v,q,label,i,j)
   })
  })
 })
 return issue
}
function locateProblem(){
 const {path,section,entry,char}=issue
 tab='Content';open=section
 if(entry>=0)folds.set(d.sections[section].items[entry],false)
 document.body.classList.remove('full');$('.mobile').innerHTML=icon('Eye')
 paint()
 const el=document.querySelector('[data-path="'+path+'"]')
 if(!el)return
 el.scrollIntoView({block:'center'});el.focus()
 if(el.isContentEditable){
  const tree=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
  while(tree.nextNode()){
   const n=tree.currentNode,i=n.data.indexOf(char)
   if(i<0)continue
   getSelection().setBaseAndExtent(n,i,n,i+char.length);break
  }
 }else{const i=el.value.indexOf(char);if(i>=0)el.setSelectionRange(i,i+char.length)}
}
function explainFailure(reason){
 clearTimeout(statusTimer);previous=null
 pendingPDF=false
 $('#pdf').disabled=true
 $('#status').textContent='Preview paused';$('.dot').style.background='#b04b34'
 let message='Could not create the PDF. Check the most recent edit for unsupported symbols or a long link.'
 const match=String(reason).match(/Unicode character .*?\(U\+([0-9A-F]{4,6})\)/i)
 if(match)badCharacter(String.fromCodePoint(parseInt(match[1],16)))
 if(reason==='crash')message='The compiler stopped. Your edits are still here. Retry to start a new worker.'
 if(reason==='long')message='This resume is too large for the preview. Shorten it or hide some sections.'
 if(reason==='timeout')message='The compiler took too long. Retry to start a fresh compiler.'
 if(issue)message=issue.title+' contains an unsupported character ('+(issue.char.trim()||'space')+', U+'+issue.char.codePointAt(0).toString(16).toUpperCase()+'). Replace it to resume preview.'
 else if(/Unicode character/.test(String(reason)))message='This font cannot print one of your characters. Check the last edit or try a Latin spelling.'
 const html='<span>'+esc(message)+'</span>'+(issue?btn('locate','Search','Find character')+btn('removeChar','X','Remove character'):btn('retry','RefreshCw','Retry'))+(past.length?btn('undo','Undo2','Undo'):'')
 $('#error').hidden=false;$('#error').innerHTML=html
 if(tab==='Check')$('#form').innerHTML='<h2>Resume check</h2><p>Resolve the preview error to continue.</p>'
}



function repoFeedback(value){
 const url=repositoryURL(value)
 if(url)return '<a class="repoOpen row" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+icon('ExternalLink')+'Open repository</a>'
 return value.trim()?'<span class=repoError>Use github.com/owner/repo or owner/repo. This link will be omitted.</span>':'<span class=tiny>Leave blank to omit the link.</span>'
}
function repoField(q,value=''){
 return '<div class="wide repo"><label>GitHub repository (optional)<input type=text inputmode=url spellcheck=false autocapitalize=none autocomplete=off data-path="'+q+'5" placeholder="github.com/owner/repo" value="'+esc(value)+'"></label><div class=repoInfo aria-live=polite>'+repoFeedback(value)+'</div></div>'
}
async function annotations(page,viewport){
 const links=[]
 for(const a of await page.getAnnotations()){
  if(a.subtype!=='Link'||!a.url||!a.rect)continue
  const [x,y,r,b]=viewport.convertToViewportRectangle(a.rect)
  links.push({url:a.url,left:100*Math.min(x,r)/viewport.width,top:100*Math.min(y,b)/viewport.height,width:100*Math.abs(r-x)/viewport.width,height:100*Math.abs(b-y)/viewport.height})
 }
 return links
}
function previewPage(media,links=[]){
 const sheet=document.createElement('div')
 sheet.className='pdfPage';sheet.append(media)
 for(const item of links){
  if(!/^(mailto:|tel:)/i.test(item.url)&&!safeWeb(item.url))continue
  const a=document.createElement('a')
  a.className='pdfLink';a.href=item.url;a.target='_blank';a.rel='noopener noreferrer'
  if(/github\.com\/[^/]+\/[^/]+/i.test(item.url))a.classList.add('repoIcon');a.title=item.url;a.setAttribute('aria-label','Open '+item.url)
  for(const name of ['left','top','width','height'])a.style[name]=item[name]+'%'
  sheet.append(a)
 }
 return sheet
}


function removeProblem(){
 if(!issue)return
 const {path,char}=issue
 const parts=path.split('.'),key=parts.pop()
 const parent=parts.reduce((obj,k)=>obj[k],d)
 record()
 const v=parent[key]
 const remove=text=>text.replace(char,'').replace(/\uFE0F/g,'')
 if(v.startsWith(runPrefix)){
  const runs=segments(v)
  for(const span of runs){if(span[0].includes(char)){span[0]=remove(span[0]);break}}
  parent[key]=runs.some(r=>r[0])?runPrefix+JSON.stringify(runs):''
 }else parent[key]=remove(v)
 update()
}
async function offlineSettings(){
 if(!navigator.serviceWorker||!window.caches)return modal('Offline access','This browser does not support offline caching here. You can still use the standalone HTML version.')
 const reg=await navigator.serviceWorker.getRegistration('./')
 const enabled=reg?.active?.scriptURL===new URL('sw.js',location.href).href
 modal('Offline access','<p>'+(enabled?'App files are saved for offline use.':'Save the editor, compiler, fonts and PDF tools on this device to use without a connection.')+'</p><p class=tiny>This optional cache contains only app files. Clearing it keeps your saved resumes. Your browser may reclaim storage.</p>'+(enabled?btn('disableOffline','CloudOff','Remove offline files','border'):btn('enableOffline','CloudDownload','Save for offline use','primary')))
}
async function changeOffline(enable){
 modal('Offline access','<p>Updating offline files…</p>')
 try{
  if(enable){
   const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./'})
   const sw=reg.installing||reg.waiting||reg.active
   if(!sw)throw Error()
   if(sw.state!=='activated')await new Promise((resolve,reject)=>{
    const timeout=setTimeout(reject,60000)
    sw.onstatechange=()=>{
     if(sw.state==='activated'){clearTimeout(timeout);resolve()}
     if(sw.state==='redundant'){clearTimeout(timeout);reject()}
    }
   })
  }else{
   const reg=await navigator.serviceWorker.getRegistration('./')
   if(reg?.active?.scriptURL===new URL('sw.js',location.href).href)await reg.unregister()
   for(const name of await caches.keys())if(name.startsWith('ezresume-'))await caches.delete(name)
  }
  modal('Offline access',enable?'Ready to use offline in this browser.':'Offline files removed. Saved resumes are unchanged.')
 }catch{modal('Offline access','Could not update offline files. Check the connection and browser storage permissions, then try again.')}
}

