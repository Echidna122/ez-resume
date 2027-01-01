const $=s=>document.querySelector(s),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>'
document.querySelectorAll('[i]').forEach(el=>el.innerHTML=icon(el.getAttribute('i')))
const btn=(a,k,t='',cls='',title=t)=>'<button class="'+cls+'" data-act="'+a+'" title="'+esc(title)+'">'+(k?icon(k):'')+esc(t)+'</button>'
const types={Experience:'BriefcaseBusiness',Education:'GraduationCap',Projects:'FolderGit2',Skills:'Wrench',Summary:'AlignLeft',Custom:'LayoutList'},key='folio.v1',dialog=$('dialog')
const folds=new WeakMap()
let d=structuredClone(sample),open=-1,tab='Content',past=[],future=[],last='',stamp=0,zoom=1,drag,backup
function validate(x){
for(let k in sample)if(typeof x[k]!==typeof sample[k])throw Error()
if(!Array.isArray(x.sections)||x.sections.length>100||x.sections.reduce((n,s)=>n+s.items.length,0)>500||![9,10,11,12].includes(x.size)||![12,15,17,20,24].includes(x.margin)||![5,10,15].includes(x.space)||!['Letter','A4'].includes(x.paper)||!['Classic','Modern','Editorial','Compact'].includes(x.style))throw Error()
for(let s of x.sections){if(s.excluded!=null&&(!Array.isArray(s.excluded)||s.excluded.length!==s.items.length||s.excluded.some(v=>typeof v!=='boolean')))throw Error()
if(!Object.hasOwn(types,s.type)||typeof s.title!=='string'||!Array.isArray(s.items))throw Error()
for(let a of s.items)if(!Array.isArray(a)||(s.type==='Projects'?!([5,6].includes(a.length)&&(a.length===5||typeof a[5]==='string')):a.length!==(s.type==='Summary'?1:s.type==='Skills'?2:5))||!a.slice(0,4).every(v=>typeof v==='string')||a.length>=5&&(!Array.isArray(a[4])||a[4].some(v=>typeof v!=='string')))throw Error()}
if(x.photo!=null&&(typeof x.photo!=='string'||!/^\/9j\/[A-Za-z0-9+/=]+$/.test(x.photo)||x.photo.length>650000))throw Error()
if(x.side!=null&&!['Left','Right'].includes(x.side)||x.portraitSize!=null&&![19,24,29].includes(x.portraitSize))throw Error()
return x}
// Keep the last value we read or wrote so a stale tab cannot silently replace it.
let savedDraft=null,unreadable=false
const saveNotice=document.createElement('div')
saveNotice.id='saveNotice'
saveNotice.setAttribute('role','alert')
saveNotice.hidden=true
$('aside').prepend(saveNotice)
try{
 savedDraft=localStorage.getItem(key)
 if(savedDraft!==null)d=validate(JSON.parse(savedDraft))
}catch{unreadable=savedDraft!==null}
function saveWarning(message){
 $('#saved').textContent='Autosave paused'
 saveNotice.hidden=false
 saveNotice.innerHTML=message+' '+btn('json','Download','Back up edits')+
  (unreadable?btn('recoverDraft','FileJson','Download original'):'')
 return false
}
function currentDraft(){
 if(unreadable)return saveWarning('The saved draft could not be opened. The original is still stored.')
 if(localStorage.getItem(key)!==savedDraft)return saveWarning('Another tab changed this resume. Back up your edits before reloading.')
 return true
}
function saveDraft(next){
 try{
  if(!currentDraft())return false
  const data=JSON.stringify(next)
  if(data!==savedDraft)localStorage.setItem(key,data)
  savedDraft=data
  saveNotice.hidden=true
  $('#saved').innerHTML=icon('CloudCheck')+'Saved locally'
  return true
 }catch{return saveWarning('Browser storage is full or unavailable. Edits are only in this tab.')}
}
window.addEventListener('storage',e=>{
 if(e.key===key||e.key===null){
  try{currentDraft()}catch{saveWarning('Browser storage is unavailable. Back up your edits.')}
 }
})
function field(path,label,wide=false,placeholder='',lines=false){
if(lines)return richField(path,label)
let v=path.split('.').reduce((a,b)=>a[b],d)
let mark=({name:'UserRound',email:'Mail',phone:'Phone',location:'MapPin',website:'Globe',linkedin:'Link2',github:'CodeXml'})[path]
return '<label class="'+(wide?'wide':'')+'">'+label+(mark?'<span class=control>'+icon(mark):'')+(lines?'<textarea rows=3 data-path="'+path+'">'+esc(v)+'</textarea>':'<input data-path="'+path+'" placeholder="'+placeholder+'" value="'+esc(v)+'">')+(mark?'</span>':'')+'</label>'}
function select(k,label,opts,suffix=''){return '<label class=wide>'+label+'<select data-path="'+k+'">'+opts.map(v=>'<option '+(d[k]===v?'selected':'')+' value="'+v+'">'+v+suffix+'</option>').join('')+'</select></label>'}
const grip='<span class=grip title="Drag to reorder">'+icon('GripVertical')+'</span>'
function card(s,i){
let active=i===open,p='sections.'+i+'.',personal=i<0
let h='<div class=card '+(personal?'':'draggable=true data-drag="s:'+i+'"')+'><div class=head>'+(personal?'':grip)+'<button class=grow data-act="open:'+i+'"><span class=icon>'+icon(personal?'UserRound':types[s.type])+'</span><span class=truncate>'+esc(personal?'Personal details':s.title||'Untitled')+'</span>'+(personal?'':s.hidden?icon('EyeOff'):'<span class=count>'+s.items.filter((a,j)=>!s.excluded?.[j]).length+'</span>')+icon(active?'ChevronUp':'ChevronDown')+'</button></div>'
if(!active)return h+'</div>'
if(personal)return h+photoPanel()+'<div class=fields>'+field('name','Full name',true)+field('email','Email')+field('phone','Phone')+field('location','Location')+field('website','Website',false,'yourwebsite.com')+field('linkedin','LinkedIn')+field('github','GitHub')+'</div></div>'
let skill=s.type==='Skills'
h+='<div class=inner><div class=row><div class=grow>'+field(p+'title','Section title')+'</div>'+btn('up', 'ArrowUp','','','Move up')+btn('down','ArrowDown','','','Move down')+btn('hide',s.hidden?'EyeOff':'Eye','','','Toggle visibility')+btn('delete','Trash2','','danger','Remove section')+'</div><p class=tiny>Use the eye to hide an entry from exports. JSON backups keep all entries.</p>'
s.items.forEach((a,j)=>{
let q=p+'items.'+j+'.',l=({Education:['Institution','Degree'],Experience:['Job title','Company'],Projects:['Project','Technologies'],Skills:['Category','Skills']})[s.type]||['Heading','Subheading']
let folded=folds.get(a)??j>0
h+='<div class="entry '+(folded?'folded ':'')+(s.excluded?.[j]?'omitted':'')+'" draggable=true data-drag="e:'+j+'"><div class=row>'+grip+'<button class="fold grow" data-act="fold:'+j+'" aria-expanded="'+(!folded)+'">'+icon(folded?'ChevronRight':'ChevronDown')+'<strong>'+esc((s.type==='Summary'?plainText(a[0]):a[0])||'Entry '+(j+1))+'</strong></button>'+btn('visibility:'+j,s.excluded?.[j]?'EyeOff':'Eye','','visibility',s.excluded?.[j]?'Include in resume':'Hide from resume')+btn('duplicate:'+j,'Copy','','','Duplicate entry')+btn('earlier:'+j,'ArrowUp','','','Move up')+btn('later:'+j,'ArrowDown','','','Move down')+btn('remove:'+j,'Trash2','','danger','Remove entry')+'</div><div class=fields>'+(s.type==='Summary'?field(q+0,'Paragraph',true,'',true):field(q+0,l[0],true)+field(q+1,l[1],true,'',skill))
if(s.type==='Projects')h+=repoField(q,a[5])
if(!skill&&s.type!=='Summary')h+=dateField(q)+field(q+3,'Location')+a[4].map((v,k)=>bulletField(q,j,k)).join('')+btn('bullet:'+j,'Plus','Add bullet','link')
h+='</div></div>'})
return h+btn('entry','Plus','Add entry','add')+'</div></div>'}
function paint(){
$('#title').innerHTML='<span>'+esc(d.title)+'</span>'+icon('ChevronDown')
drawRail()
let body=tab==='Content'?card(null,-1)+'<div class=sectionLabel>Resume sections'+btn('add','Plus','Add section')+'</div>'+d.sections.map(card).join(''):tab==='Layout'?fitPanel()+templateChoices()+'<h3>Page layout</h3><div class="fields card" style="padding-top:18px">'+select('paper','Page size',['Letter','A4'])+select('size','Body font',[9,10,11,12],' pt')+select('margin','Margins',[12,15,17,20,24],' mm')+select('space','Section spacing',[5,10,15],' pt')+'</div>':'<div class=row><strong class=grow>Generated source</strong>'+btn('tex','Download',d.photo&&!d.noPhoto?'Save .zip':'Save .tex','border')+'</div><pre>'+esc(latex(d))+'</pre>'
renderPanel(body)
}
function record(path){
if(!path||last!==path||Date.now()-stamp>700){past.push(structuredClone(d));if(past.length>80)past.shift()}
future=[];last=path;stamp=Date.now()}
function update(redraw=true,typing=false){
if(redraw)paint()
$('#undo').disabled=!past.length;$('#redo').disabled=!future.length
saveDraft(d)
schedule(false,typing)}
$('#form').oninput=e=>{let target=e.target.closest('[data-path]');let path=target?.dataset.path;if(!path)return
record(path);let ar=path.split('.'),k=ar.pop(),v=target.isContentEditable?readRich(target):target.value
ar.reduce((a,b)=>a[b],d)[k]=typeof d[k]==='number'||k==='portraitSize'?Number(v):v
if(target.closest('.repo'))target.closest('.repo').querySelector('.repoInfo').innerHTML=repoFeedback(v)
if(path.endsWith('.0')&&path.split('.').length===5)document.querySelectorAll('.entry strong')[Number(path.split('.')[3])].textContent=(d.sections[open].type==='Summary'?plainText(v):v)||'Entry '+(1+Number(path.split('.')[3]))
if(k==='title')document.querySelectorAll('.head .truncate')[open+1].textContent=v
update(false,target.tagName!=='SELECT')}
function modal(title,body){dialog.innerHTML='<div class=row><h3 class=grow>'+title+'</h3>'+btn('close','X','','','Close')+'</div>'+body;dialog.showModal()}
function download(content,ext,type){let a=document.createElement('a');a.download=(ext==='pdf'?pdfName():(d.title||'Resume'))+'.'+ext;a.href=URL.createObjectURL(new Blob([content],{type}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
function move(list,i,j){if(j>=0&&j<list.length){list.splice(j,0,...list.splice(i,1));return j}return i}
const empty=type=>type==='Summary'?['']:type==='Skills'?['','']:['','','','',['']]
document.addEventListener('click',e=>{
let b=e.target.closest('[data-act]');if(fitting)return;if(!b){if(e.target===dialog&&!fitting)dialog.close();return}
let [a,x,y]=b.dataset.act.split(':'),j=Number(x),s=d.sections[open]
if(!['applyPhoto','applyDates','saveLink'].includes(a))dialog.close()
if(waiting&&(a==='full'||a==='check'||a==='autoFit'||(a==='tab'&&x==='Check')))schedule(true)
switch(a){
case 'close':return
case 'fold':{let entry=b.closest('.entry'),folded=entry.classList.toggle('folded');folds.set(s.items[j],folded);b.setAttribute('aria-expanded',!folded);b.querySelector('svg').outerHTML=icon(folded?'ChevronRight':'ChevronDown');return}
case 'collapse':open=-2;paint();return
case 'exports':return modal('Download',btn('pdf','FileText','PDF resume')+btn('tex','CodeXml',d.photo&&!d.noPhoto?'LaTeX and photo (.zip)':'LaTeX source (.tex)')+btn('json','FileJson','Editable JSON'))
case 'photo':case 'applyPhoto':case 'removePhoto':case 'togglePhoto':case 'library':case 'switch':case 'clone':case 'trash':case 'erase':case 'theme':case 'check':case 'autoFit':case 'texImport':case 'loadTex':return extraAction(a,x)
case 'reading':case 'preview':
$('section').classList.toggle('textmode',a==='reading')
document.querySelectorAll('.modes button').forEach(el=>el.classList.toggle('on',el.dataset.act===a))
$('#scroll').scrollTop=0;resize();return
case 'mark':return mark(b,x)
case 'saveLink':return saveLink()
case 'dates':return dates(b)
case 'applyDates':return applyDates()
case 'privacy':return privacy()
case 'tab':tab=x;paint();$('#form').scrollTop=0;return
case 'open':open=open===j?-2:j;paint();if(open===j)document.querySelectorAll('.card')[j+1].scrollIntoView({block:'start'});return
case 'full':document.body.classList.toggle('full');$('.mobile').innerHTML=icon(document.body.classList.contains('full')?'SquarePen':'Eye');resize();return
case 'fit':case 'plus':case 'minus':case 'reset':zoom=a==='fit'?0:a==='reset'?1:Math.max(.5,Math.min(2,(zoom||1)+(a==='plus'?.1:-.1)));resize();return
case 'file':return modal('Resume file',btn('library','Files','My resumes')+btn('check','ListChecks','Review resume')+btn('theme','Moon','Toggle dark mode')+btn('texImport','FileCode','Import LaTeX')+'<div class=mobileHistory>'+btn('undo','Undo2','Undo')+btn('redo','Redo2','Redo')+'</div>'+btn('blank','FilePlus2','Start blank')+btn('sample','RotateCcw','Restore example')+btn('import','Upload','Import JSON')+btn('json','FileJson','Save editable JSON')+btn('tex','CodeXml','Download LaTeX')+btn('rename','Pencil','Rename')+'<p class=tiny>Saved in this browser only. Save an editable JSON copy to keep a backup or switch devices.</p>')
case 'rename':modal('Rename resume','<input id=newname maxlength=70 value="'+esc(d.title)+'"><div class=buttons>'+btn('saveName',null,'Save','primary')+'</div>');$('#newname').select();return
case 'removeChar':return removeProblem()
case 'offline':return offlineSettings()
case 'enableOffline':return changeOffline(true)
case 'disableOffline':return changeOffline(false)
case 'locate':return locateProblem()
case 'retry':stopCompiler();return schedule(true)
case 'pdf':return savePDF()
case 'recoverDraft':if(unreadable)download(savedDraft,'json','application/json');return
case 'recoverLibrary':return download(librarySnapshot,'json','application/json')
case 'json':return download(JSON.stringify(d,null,2),'json','application/json')
case 'tex':return exportSource()
case 'import':return $('#import').click()
case 'blank':case 'sample':{
 const next=structuredClone(sample)
 if(a==='blank'){
  for(let k of ['name','phone','email','website','github','linkedin','location'])next[k]=''
  next.sections=[];next.title='Untitled Resume'
 }
 return startResume(next)
}
case 'add':return modal('Add section',Object.keys(types).map(k=>btn('new:'+k,types[k],k)).join(''))
case 'undo':case 'redo':{let undo=a==='undo',list=undo?past:future;if(!list.length)return;(undo?future:past).push(d);d=list.pop();last='';if(open>=d.sections.length)open=-1;update();return}
}
record()
switch(a){
case 'style':d.style=x;break
case 'visibility':s.excluded??=s.items.map(()=>false);s.excluded[j]=!s.excluded[j];folds.set(s.items[j],s.excluded[j]);break
case 'duplicate':s.excluded?.splice(j+1,0,false);s.items.splice(j+1,0,structuredClone(s.items[j]));break
case 'rise':case 'fall':move(s.items[j][4],+y,+y+(a==='rise'?-1:1));break
case 'saveName':d.title=$('#newname').value.trim()||'Resume';break
case 'new':open=d.sections.push({type:x,title:x,items:[empty(x)]})-1;break
case 'delete':d.sections.splice(open,1);open=-2;break
case 'hide':s.hidden=!s.hidden;break
case 'up':case 'down':open=move(d.sections,open,open+(a==='up'?-1:1));break
case 'earlier':case 'later':moveItem(s,j,j+(a==='earlier'?-1:1));break
case 'entry':s.excluded?.push(false);s.items.push(empty(s.type));folds.set(s.items.at(-1),false);break
case 'remove':s.excluded?.splice(j,1);s.items.splice(j,1);break
case 'bullet':s.items[j][4].push('');break
case 'cut':s.items[j][4].splice(Number(y),1);break
}
update()
if(a==='new'||a==='entry'||a==='bullet'){let el=a==='new'?$('.inner input'):a==='entry'?$('.entry:last-of-type input, .entry:last-of-type .rich'):Array.from(document.querySelectorAll('.entry')[j].querySelectorAll('.rich')).pop();el?.focus()}
})
document.onkeydown=e=>{if(dialog.open){if(e.key==='Enter')$('#newname')?.nextElementSibling.firstElementChild.click();return}
if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())&&!e.target.matches('input,textarea,[contenteditable]')){e.preventDefault();$(e.shiftKey||e.key==='y'?'#redo':'#undo').click()}}
$('#import').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
  if(file.size>2500000)throw Error()
  startResume(validate(JSON.parse(await file.text())))
 }catch{modal('Import failed','Choose a valid ez-resume or Folio JSON file.')}
}
document.ondragstart=e=>{if(e.target.closest('.rich')){e.preventDefault();return}drag=e.target.dataset.drag;if(!drag)return;e.dataTransfer.setData('text/plain',drag)}
document.ondragover=e=>{if(!drag)return;let t=e.target.closest('[data-drag^="'+drag[0]+'"]');document.querySelectorAll('.drop').forEach(el=>el.classList.remove('drop'));if(t){e.preventDefault();t.classList.add('drop')}}
document.ondragend=()=>{drag=null;$('.drop')?.classList.remove('drop')}
document.ondrop=e=>{if(!drag||!$('.drop'))return;e.preventDefault();let i=+drag.slice(2),j=+$('.drop').dataset.drag.slice(2),s=d.sections[open];record();if(drag[0]==='s'){move(d.sections,i,j);open=s?d.sections.indexOf(s):open}else moveItem(s,i,j);drag=null;update()}

const blobURL=code=>URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
let worker,lib,timer,version=0,ratio=1.294,exampleActive=false,waiting=false,pendingPDF=false
let port,pdfEngine,active=0,nextJob=null,previous=null,recoveries=0,lastTyped=0,statusTimer
const scripts=new Map()
// Short-lived undo/redo history. Never persist PDF content or reuse it across files.
const recentPDFs=[]
function rememberPDF(job,pdf,overflow){
 if(!job||pdf.byteLength>1024*1024)return
 const {source,photo}=job
 if(recentPDFs.some(item=>item.source===source&&item.photo===photo))return
 recentPDFs.unshift({source,photo,pdf,overflow})
 if(recentPDFs.length>3)recentPDFs.pop()
}
async function scriptURL(key){
 if(!scripts.has(key)){
  const task=(async()=>{
   if(!runtime)return blobURL(key==='compiler'?workerCode:key==='pdf'?pdfCode:pdfWorker)
   const response=await fetch(runtime[key])
   if(!response.ok)throw Error('Could not load '+key)
   const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
   return blobURL(bytes)
  })()
  scripts.set(key,task)
  task.catch(()=>scripts.delete(key))
 }
 return scripts.get(key)
}
function pdfLibrary(){
 if(!lib)lib=Promise.all([scriptURL('pdf'),scriptURL('renderer')]).then(async ([url,renderer])=>{
  const m=await import(url)
  m.GlobalWorkerOptions.workerSrc=renderer
  return m
 })
 return lib
}
function resetRenderer(){
 pdfEngine?.destroy();port?.terminate();pdfEngine=port=null
}
function crash(){
 const needed=!!active&&!exampleActive&&!issue
 const downloadAfterRecovery=pendingPDF
 stopCompiler();resetRenderer()
 if(!needed)return
 if(!recoveries++&&!fitting){pendingPDF=downloadAfterRecovery;schedule(true);return}
 if(fitting){d=fitting.original;fitting=null;dialog.close();paint()}
 explainFailure('crash')
}
function unavailable(reason){
 console.warn(reason)
 if(fitting){d=fitting.original;fitting=null;dialog.close();paint()}
 stopCompiler();resetRenderer();lib=null
 waiting=true;pendingPDF=false
 $('#status').textContent='Preview unavailable'
 $('#error').hidden=false
 $('#error').innerHTML='Could not load preview files. Check your connection. '+btn('retry','RefreshCw','Retry')
 $('#pdf').disabled=false
 if(tab==='Check')renderPanel('')
 $('.dot').style.background='#b04b34'
}
async function compileCurrent(job){
 if(job.id!==version)return
 if(active){nextJob=job;return}
 const {id,source,photo,force}=job
 active=id
 if(!force&&!fitting){
  const hit=recentPDFs.find(item=>item.source===source&&item.photo===photo)
  if(hit){
   armWatch(id,16000)
   return onResult({data:{id,pdf:hit.pdf,overflow:hit.overflow}})
  }
 }
 let archive,first=!worker
 armWatch(id,runtime&&first?45000:16000)
 try{
  pdfLibrary().catch(()=>{})
  if(!worker){
   const url=await scriptURL('compiler')
   if(active!==id)return
   worker=new Worker(url)
   worker.onerror=crash
   worker.onmessage=onResult
   if(runtime)archive={pack:new URL(runtime.pack,location.href).href,index:runtime.index}
  }
  worker.postMessage({source,assets:first?assets:null,id,photo,archive,fit:!!fitting})
 }catch(e){if(active===id)loadFailed(id,e)}
}
function loadFailed(id,error){
 if(id===version)return unavailable(error)
 // A failed initialization must not throw away a newer edit or its debounce timer.
 if(worker){worker.onmessage=null;worker.onerror=null;worker.terminate();worker=null}
 lib=null
 finishJob(id)
}
function finishJob(id){
 if(active!==id)return
 clearTimeout(watch);active=0
 const pending=nextJob;nextJob=null
 if(pending)compileCurrent(pending)
}
function stopCompiler(){
 clearTimeout(watch);clearTimeout(statusTimer);clearTimeout(timer)
 active=0;nextJob=null;previous=null
 if(worker){worker.onmessage=null;worker.onerror=null;worker.terminate();worker=null}
}
function armWatch(id,delay){
 clearTimeout(watch)
 watch=setTimeout(()=>{
  const stale=id!==version
  stopCompiler();resetRenderer()
  if(stale){if(!issue&&!exampleActive)schedule(true);return}
  if(fitting){d=fitting.original;fitting=null;dialog.close();paint()}
  explainFailure('timeout')
 },delay)
}

function showExample(){
 const {image,pdf,report:details}=runtime.sample
 exampleActive=true;waiting=false;backup=null;report=details
 const img=new Image()
 img.loading='lazy';img.alt='Example resume for '+sample.name
 img.onerror=()=>{if(exampleActive)schedule(true)}
 img.src=image
 $('#pages').replaceChildren(previewPage(img,report.links))
 $('#plain').innerHTML='<strong>Page 1</strong><pre>'+esc(report.text)+'</pre>'
 $('#status').textContent='Example'
 $('#count').textContent='1 page'
 $('#words').textContent=(report.text.match(/\S+/g)||[]).length+' words'
 $('#paper').textContent=d.paper
 $('#pdf').disabled=false;document.querySelector('[data-act=exports]').disabled=false
 $('.dot').style.background='';resize()
 if(tab==='Check')renderPanel('')
}
function savePDF(){
 if(exampleActive){
  const a=document.createElement('a')
  a.href=runtime.sample.pdf;a.download=pdfName()+'.pdf';a.click()
 }else if(waiting){pendingPDF=true;schedule(true)}
 else if(backup&&!$('#pdf').disabled)download(backup,'pdf','application/pdf')
}

function resize(){
let base=Math.min(740,$('#scroll').clientWidth-($('#scroll').clientWidth<600?24:80)),scale=zoom||Math.min(1,($('section').clientHeight-100)/ratio/base)
$('#pages').style.width=Math.max(0,base*scale)+'px';$('#percent').textContent=Math.round(scale*100)+'%'}
new ResizeObserver(resize).observe($('section'))
function schedule(force=false,typing=false){
 const photo=d.noPhoto?null:d.photo
 const source=latex(d)
 if(!force&&!fitting&&previous?.source===source&&previous.photo===photo)return
 const id=++version
 clearTimeout(timer);clearTimeout(statusTimer)
 nextJob=null;previous=null
 waiting=false;exampleActive=false
 $('#error').hidden=true
 if(!force)pendingPDF=false
 issue=null
 if(!fitting&&badCharacter())return explainFailure('unsupported')
 if(source.length>160000)return explainFailure('long')
 const job={source,photo,id,force}
 previous=job
 if(runtime?.sample&&!force&&JSON.stringify(d)===JSON.stringify(sample))return showExample()
 if(runtime&&!force&&!worker&&matchMedia('(max-width:760px)').matches&&!document.body.classList.contains('full')&&tab!=='Check'){
  waiting=true;$('#pdf').disabled=false;$('#status').textContent='Preview ready to load';return
 }
 const previewPending=$('#pdf').disabled
 $('#pdf').disabled=true;document.querySelector('[data-act=exports]').disabled=true
 if(tab==='Check')renderPanel('')
 const now=performance.now()
 // Start loading only after a real edit. Mobile still waits for an explicit preview.
 if(runtime&&!worker){
  scriptURL('compiler').catch(()=>{})
  pdfLibrary().catch(()=>{})
 }
 const delay=typing&&!force?(previewPending&&lastTyped&&now-lastTyped<220?200:75):0
 if(typing)lastTyped=now
 statusTimer=setTimeout(()=>{
  $('#status').textContent=runtime&&!worker?'Loading LaTeX…':'Updating preview…'
  $('.dot').style.background='#b18537'
 },delay+90)
 timer=setTimeout(()=>compileCurrent(job),delay)
}

matchMedia('(max-width:760px)').addEventListener('change',e=>{if(!e.matches&&waiting)schedule(true)})
function fail(e){return explainFailure(e)}
async function onResult(event){
 const {id}=event.data
 if(id!==active)return
 try{await processPDF(event.data)}finally{finishJob(id)}
}
// PDF.js returns our 7pt raised and lowered glyphs as separate text runs.
// Keep them on the baseline of the surrounding text and preserve numeric meaning.
function pageText(items){
 let line='',prev,baseline,bodyHeight
 for(const item of items){
  if(!item.str)continue
  const [,,,,x,y]=item.transform
  const small=Math.abs(item.height-7)<.1
  const offset=y-(baseline??y)
  const script=small&&baseline!=null&&Math.abs(offset)<=.5*bodyHeight
  if(prev&&Math.abs(offset)>3&&!script)line+='\n'
  else if(prev&&x-prev.transform[4]-prev.width>2)line+=' '
  if(!script){baseline=y;bodyHeight=item.height}
  if(small&&item.str==='◦')line+='°'
  else if(script&&offset)line+=item.str.replace(/\d/g,n=>(offset>0?superDigits:subDigits)[n])
  else line+=item.str
  prev=item
 }
 return line
}
async function processPDF({pdf,error,id,overflow,loadError,pageCount}){
if(loadError)return loadFailed(id,loadError)
if(id!==version)return
try{
if(error)throw Error(error)
if(fitting&&pageCount>1){continueFit(pageCount);return}
let pdfjs
try{pdfjs=await pdfLibrary()}catch(e){if(id===version)unavailable(e);return}
if(id!==version)return
if(runtime&&!pdfEngine){
 port=new Worker(pdfjs.GlobalWorkerOptions.workerSrc,{type:'module'})
 port.onerror=crash
 pdfEngine=new pdfjs.PDFWorker({port})
}
let doc=await pdfjs.getDocument({data:pdf.slice(),worker:pdfEngine,isEvalSupported:false}).promise
if(id!==version){await doc.destroy();return}
if(doc.numPages>24){await doc.destroy();if(fitting){d=fitting.original;fitting=null;dialog.close();paint()}return explainFailure('long')}
if(fitting&&doc.numPages>1){await doc.destroy();continueFit(doc.numPages);return}
let pages=[],textPages=[],pageLinks=[]
const scale=Math.min(2.6,Math.max(1.4,window.innerWidth<760?1.6:2.25),Math.sqrt(30000000/(520000*doc.numPages)))
try{for(let n=1;n<=doc.numPages;n++){
if(id!==version)return
let page=await doc.getPage(n),viewport=page.getViewport({scale}),c=document.createElement('canvas');c.width=viewport.width;c.height=viewport.height;ratio=c.height/c.width
const text=await page.getTextContent()
textPages.push(pageText(text.items));await page.render({canvasContext:c.getContext('2d'),viewport}).promise;const links=await annotations(page,viewport);pageLinks.push(links);pages.push(previewPage(c,links));page.cleanup()
}}finally{await doc.destroy()}
if(id!==version)return
rememberPDF(previous,pdf,overflow)
// Commit a successful trial only after the exact PDF has rendered. Its job is
// already current, so update() saves the layout without compiling it again.
if(fitting)continueFit(1)
report={overflow,links:pageLinks[0],pages:pages.length,text:textPages.join('\n')};$('#plain').innerHTML=textPages.map((v,i)=>'<strong>Page '+(i+1)+'</strong><pre>'+esc(v)+'</pre>').join('')
clearTimeout(statusTimer);recoveries=0;$('#pages').querySelectorAll('canvas').forEach(c=>{c.width=c.height=0});$('#pages').replaceChildren(...pages);resize();backup=pdf;waiting=false;$('.dot').style.background='';$('#pdf').disabled=false;document.querySelector('[data-act=exports]').disabled=false;$('#status').textContent='Compiled';$('#words').textContent=(report.text.match(/\S+/g)||[]).length+' words';$('#paper').textContent=d.paper;if(tab==='Check')renderPanel('');$('#count').textContent=pages.length+(pages.length===1?' page':' pages');if(pendingPDF){pendingPDF=false;savePDF()}
}catch(e){if(id===version){if(runtime&&/worker|fetch|import/i.test(String(e)))return unavailable(e);if(fitting){d=fitting.original;fitting=null;dialog.close();update()}else fail(e)}}}
let report={},fitting=null
setupEditing()
update()

function templateChoices(){
return '<h3>Template</h3><div class=choices>'+['Classic','Modern','Editorial','Compact'].map(v=>{
let selected=d.style===v
return '<button class="choice '+(selected?'on':'')+'" aria-pressed="'+selected+'" data-act="style:'+v+'"><span class="mock '+v.toLowerCase()+'">Alex Morgan'+'<i></i>'.repeat(6)+'</span><span class=row><span class=grow>'+v+'</span>'+icon(selected?'CircleCheck':'Circle')+'</span></button>'
}).join('')+'</div>'
}
function bulletField(q,j,k){
let suffix=':'+j+':'+k
return '<div class=wide>'+field(q+'4.'+k,'Bullet '+(k+1),true,'',true)+'<div class=format>'+
btn('rise'+suffix,'ArrowUp','','','Move bullet up')+btn('fall'+suffix,'ArrowDown','','','Move bullet down')+btn('cut'+suffix,'Trash2','','danger','Remove bullet')+'</div></div>'
}



function drawRail(){
const sections=[
 ['Content','SquarePen','Edit'],['Layout','SlidersHorizontal','Style'],
 ['Check','ListChecks','Check'],['Files','Files','Files'],
 ['LaTeX','CodeXml','Code'],['Settings','Settings','Settings']
]
$('nav').innerHTML=sections.map(([id,k,label])=>btn('tab:'+id,k,label,id===tab?'on':'')).join('')
$('nav .on')?.setAttribute('aria-current','page')
}
function renderPanel(body){
const titles={Content:'Resume content',Layout:'Style & layout',Check:'Resume check',Files:'My resumes',LaTeX:'LaTeX source',Settings:'Settings'}
let action=tab==='Content'&&open!==-2?btn('collapse','ChevronsDownUp','Collapse all','subtle'):tab==='Files'?btn('rename','Pencil','Rename','subtle'):''
if(tab==='Check')body='<div class="panel checks">'+review(true)+'</div>'
if(tab==='Files')body='<div class=panel>'+library(true)+'</div><div class=sectionLabel>Import & export</div><div class=panel>'+btn('import','Upload','Import JSON')+btn('texImport','FileCode','Import LaTeX')+btn('json','FileJson','Save editable JSON')+btn('tex','CodeXml','Download LaTeX')+'</div>'
if(tab==='Settings')body='<div class=panel>'+btn('privacy','ShieldCheck','Privacy on this device')+(runtime?btn('offline','CloudDownload','Offline access'):'')+'</div><div class=sectionLabel>Appearance</div><div class=panel>'+btn('theme',document.body.classList.contains('dark')?'Sun':'Moon',document.body.classList.contains('dark')?'Use light mode':'Use dark mode')+'</div><div class=sectionLabel>Local storage</div><div class=panel><p class=tiny>Your resumes and photos stay in this browser. Save a JSON copy before clearing browsing data or changing devices.</p>'+btn('json','FileJson','Back up this resume')+btn('tab:Files','Files','Manage resumes')+'</div><div class=sectionLabel>Example</div><div class=panel>'+btn('sample','RotateCcw','Open example resume')+'</div>'
if(tab==='Settings')body+='<p class=credit>made by <a href="https://tushyaansh-portfolio.vercel.app/" target="_blank" rel="noopener noreferrer">Tushyaansh</a> :)</p>'
$('#form').innerHTML='<div class="row panelTitle"><h2 class=grow>'+titles[tab]+'</h2>'+action+'</div>'+body
}






