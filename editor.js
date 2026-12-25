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
  if(/^https?:\/\/[a-zA-Z0-9@./_?=+&:~-]+$/.test(url))text='<a href="'+esc(url)+'">'+text+'</a>'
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
 try{new URL(url);if(!/^https?:\/\/[a-zA-Z0-9@./_?=+&:~-]+$/.test(url))throw Error()}
 catch{$('#linkHint').textContent='Use a simple http or https address without spaces or encoded characters.';return}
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
function stopCompiler(){
 clearTimeout(watch)
 if(worker){worker.onmessage=null;worker.onerror=null;worker.terminate();worker=null}
}
function armWatch(id,delay){
 clearTimeout(watch)
 watch=setTimeout(()=>{
  if(id!==version)return
  stopCompiler()
  if(fitting){d=fitting.original;fitting=null;dialog.close();paint()}
  explainFailure('timeout')
 },delay)
}
function badCharacter(symbol){
 issue=null
 function check(v,path,title,section=-1,entry=-1){
  const hit=symbol?(v.includes(symbol)?[symbol]:null):v.match(/[\p{Extended_Pictographic}\u200b\u200d\u2028\u2029\uFE0F]|[^\u0000-\uFFFF]/u)
  if(hit&&!issue)issue={char:hit[0],path,title,section,entry}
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
    if(Array.isArray(v))v.forEach((text,l)=>check(text,q+'.'+l,label+' · bullet '+(l+1),i,j))
    else check(v,q,label,i,j)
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
 clearTimeout(watch)
 pendingPDF=false
 $('#pdf').disabled=true
 $('#status').textContent='Preview paused';$('.dot').style.background='#b04b34'
 let message='Could not create the PDF. Check the most recent edit for unsupported symbols or a long link.'
 const match=String(reason).match(/Unicode character (.)/u);if(match)badCharacter(match[1]);if(reason==='timeout')message='The compiler took too long. Retry to start a fresh compiler.'
 if(issue)message=issue.title+' contains an unsupported character ('+(issue.char.trim()||'space')+', U+'+issue.char.codePointAt(0).toString(16).toUpperCase()+'). Replace it to resume preview.'
 else if(/Unicode character/.test(String(reason)))message='This font cannot print one of your characters. Check the last edit or try a Latin spelling.'
 const html='<span>'+esc(message)+'</span>'+(issue?btn('locate','Search','Find character'):btn('retry','RefreshCw','Retry'))+(past.length?btn('undo','Undo2','Undo'):'')
 $('#error').hidden=false;$('#error').innerHTML=html
 if(tab==='Check')$('#form').innerHTML='<h2>Resume check</h2><p>Resolve the preview error to continue.</p>'
}


