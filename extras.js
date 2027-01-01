function photoPanel(){
const src=d.photo?'data:image/jpeg;base64,'+d.photo:''
return '<div class="portrait row">'+(src?'<img alt="Cropped portrait" src="'+src+'">':'<span class=avatar>'+icon('Camera')+'</span>')+'<div class=grow><strong>Profile photo</strong><div class=tiny>'+(src?(d.noPhoto?'Hidden in PDF':'In resume header'):'Optional')+'</div></div>'+btn('photo',src?'RefreshCw':'Plus',src?'Replace':'Add photo','border')+(src?btn('togglePhoto',d.noPhoto?'EyeOff':'Eye','','',d.noPhoto?'Show photo':'Hide photo')+btn('removePhoto','Trash2','','danger','Remove photo'):'')+'</div>'+(src&&!d.noPhoto?'<div class=photoOptions>'+select('side','Position',['Left','Right'])+select('portraitSize','Width',[19,24,29],' mm')+'</div>':'')
}
$('#photofile').onchange=async e=>{
let file=e.target.files[0];e.target.value='';if(!file)return
try{
if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>16000000)throw Error()
let img=await createImageBitmap(file)
modal('Crop your photo','<canvas id=crop width=480 height=480></canvas>'+['Zoom','Horizontal','Vertical'].map((label,i)=>'<label>'+label+'<input type=range id=move'+i+' min="'+(i?0:100)+'" max="'+(i?100:350)+'" value="'+(i?50:100)+'"></label>').join('')+'<p class=tiny>Only the square crop is saved on this device.</p><div class=buttons>'+btn('close',null,'Cancel')+btn('applyPhoto','Check','Use photo','primary')+'</div>')
function draw(){
let c=$('#crop').getContext('2d'),size=Math.min(img.width,img.height)*100/$('#move0').value
c.fillStyle='white';c.fillRect(0,0,480,480)
c.drawImage(img,(img.width-size)*$('#move1').value/100,(img.height-size)*$('#move2').value/100,size,size,0,0,480,480)
}
dialog.querySelectorAll('input').forEach(el=>el.oninput=draw);draw()
dialog.addEventListener('close',()=>img.close(),{once:true})
}catch{modal('Cannot open photo','Choose a JPEG, PNG or WebP image under 16 MB.')}}
function fitPanel(){return '<div class="row quick">'+btn('autoFit','Shrink','Fit to one page','border')+btn('check','ListChecks','Review','border')+'</div>'}
function review(panel=false){
if(!$('#error').hidden){
 const message='Resolve the preview error before checking this resume.'
 return panel?'<p class=tiny>'+message+'</p>':modal('Review resume',message)
}
if(panel&&$('#pdf').disabled)return '<p class=tiny>Waiting for a compiled PDF…</p>'
if($('#pdf').disabled)return modal('Review resume','Wait for the PDF to compile before reviewing.')
let notes=[],visible=visibleSections(d)
if(!d.name.trim())notes.push('Add your name.')
if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email))notes.push('Check your email address.')
if(!d.phone.trim())notes.push('Consider adding a phone number.')
const sampleContacts=['name','email','phone','linkedin','github'].filter(k=>d[k].trim()===sample[k])
if(sampleContacts.length)notes.push('These fields still match the example ('+sampleContacts.join(', ')+'). Replace them with your details.')
const exampleBullets=new Set(sample.sections.flatMap(s=>s.items.flatMap(a=>a[4]||[])).map(plainText))
for(const section of visible){
 if(section.items.some(a=>a[4]?.some(v=>exampleBullets.has(plainText(v)))))
  notes.push('Review the example bullets still in '+(section.title||'an untitled section')+'.')
}
if(!visible.length)notes.push('Add at least one section.')
if(d.photo&&!d.noPhoto)notes.push('Photo included. Check whether the employer requests a photo-free resume.')
if(report.overflow)notes.push('Some text may extend beyond the margins. Check long words, dates and links.')
if(d.name&& !report.text.toLowerCase().includes(d.name.trim().toLowerCase()))notes.push('Verify your name in the extracted text.')
for(let s of visible){
if(!s.title.trim()||!s.items.length||s.items.some(a=>!a[0].trim()))notes.push('Check for empty entries in '+(s.title||'an untitled section')+'.')
if(s.items.some(a=>a[4]?.some(v=>plainText(v).length>220)))notes.push('Consider shortening long bullets in '+s.title+'.')
}
const body='<p>'+report.pages+(report.pages===1?' page':' pages')+' · '+(report.text.match(/\S+/g)||[]).length+' words extracted</p><ul>'+notes.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul>'+(notes.length?'':'<p>No issues found in the basic checks.</p>')+'<p class=tiny>These checks cover common omissions and formatting issues. Use Text preview to verify the reading order.</p>'+btn('autoFit','Shrink','Fit to one page','border')
return panel?body:modal('Review resume',body)
}
dialog.oncancel=e=>{if(fitting)e.preventDefault()}
function startFit(){
if($('#pdf').disabled)return modal('Fit to one page','Wait for the PDF to finish compiling.')
if(report.pages===1)return modal('Already one page','Your current layout fits on a single page.')
let trials=[]
for(let size=d.size;size>=Math.min(10,d.size);size--)for(let margin of [d.margin,15,12].filter(v=>v<=d.margin))
for(let space of [d.space,5]){let t={size,margin,space};if(![d,...trials].some(x=>x.size===size&&x.margin===margin&&x.space===space))trials.push(t)}
fitting={original:d,trials}
dialog.innerHTML='<h3>Fitting resume…</h3>Checking page breaks without removing content.'
dialog.showModal()
continueFit(report.pages)
}
function continueFit(pages){
if(!fitting)return false
let {original,trials}=fitting
if(pages>1&&trials.length){d={...original,...trials.shift()};schedule();return true}
let final=d;d=original;fitting=null;dialog.close()
if(pages===1){record();d=final;update();modal('Fitted to one page','Font '+d.size+' pt · Margins '+d.margin+' mm · Section spacing '+d.space+' pt. You can undo this change.')}
else{update();modal('Still more than one page','Your settings are unchanged. Try the Compact template or shorten a section.')}
return true
}
const libraryKey='ez.resume.others'
let librarySnapshot=null
function others(refresh=false){
 try{
  const value=localStorage.getItem(libraryKey)
  if(refresh)librarySnapshot=value
  if(value!==librarySnapshot){
   modal('Resume list changed','Reopen My resumes to see the latest files. No changes were made.')
   return null
  }
  return value===null?[]:JSON.parse(value).map(validate)
 }catch{return null}
}
function storeOthers(list,next){
 try{
  if(next&&!currentDraft())return false
  const data=JSON.stringify(list)
  localStorage.setItem(libraryKey,data)
  if(next&&!saveDraft(next)){
   // The second write can fail when storage is full. Keep the selected file in the library.
   if(librarySnapshot===null)localStorage.removeItem(libraryKey)
   else localStorage.setItem(libraryKey,librarySnapshot)
   saveDraft(d)
   modal('Could not switch resumes','Your current resume is still open. Back up your edits and free some browser storage.')
   return false
  }
  librarySnapshot=data
  if(next)useResume(next)
  return true
 }catch{modal('Could not save','Browser storage is full or unavailable. Save a JSON backup before continuing.');return false}
}
function startResume(next){
 const list=others(true)
 if(!list)return library()
 storeOthers([d,...list],next)
}
function library(panel=false){
const list=others(true)
if(!list){
 const warning='<p>The saved resume list could not be read. It has been left unchanged.</p>'+(librarySnapshot!==null?btn('recoverLibrary','Download','Download original list'):'')
 return panel?warning:modal('My resumes',warning)
}
const body='<div class=library><div class=row><strong class=grow>'+esc(d.title)+'</strong><small>Current</small></div>'+list.map((v,i)=>'<div class=row>'+btn('switch:'+i,'FileText',v.title,'grow')+btn('trash:'+i,'Trash2','','danger','Delete saved resume')+'</div>').join('')+'</div>'+btn('clone','Copy','Duplicate current resume')+btn('blank','FilePlus2','New blank resume')+'<p class=tiny>Stored only in this browser. Export editable JSON for a portable backup.</p>'
return panel?body:modal('My resumes',body)
}
function useResume(next){recentPDFs.length=0;d=next;past=[];future=[];last='';tab='Content';open=-1;update();$('#form').scrollTop=0}
function setTheme(dark){document.body.classList.toggle('dark',dark);$('#theme').innerHTML=icon(dark?'Sun':'Moon');try{localStorage.setItem('ez.dark',dark?'1':'0')}catch{}}
try{setTheme(localStorage.getItem('ez.dark')==='1')}catch{}
let imported
function extraAction(a,x){
switch(a){
case 'photo':return $('#photofile').click()
case 'theme':setTheme(!document.body.classList.contains('dark'));if(tab==='Settings')paint();return
case 'check':return review()
case 'autoFit':return startFit()
case 'library':return library()
case 'clone':return startResume({...structuredClone(d),title:d.title+' copy'})
case 'switch':case 'trash':case 'erase':{
 const list=others(),next=list?.[x]
 if(!next)return
 if(a==='switch'){list[x]=d;storeOthers(list,next);return}
 if(a==='trash')return modal('Delete saved resume?','<p>'+esc(next.title)+'</p>'+btn('erase:'+x,'Trash2','Delete permanently','danger')+btn('library',null,'Cancel'))
 list.splice(+x,1)
 if(storeOthers(list)){if(tab==='Files')paint();else library()}
 return
}
case 'texImport':return $('#texfile').click()
case 'loadTex':if(imported)startResume(imported);return
}
record()
if(a==='applyPhoto'){d.photo=$('#crop').toDataURL('image/jpeg',.89).split(',')[1];d.noPhoto=false;d.side=d.side||'Right';d.portraitSize=d.portraitSize||24;dialog.close()}
if(a==='removePhoto')delete d.photo
if(a==='togglePhoto')d.noPhoto=!d.noPhoto
update()
}

function exportSource(){
const {photo,...fields}=d
const data={...fields,sections:visibleSections(d)}
const tex=latex(d)+'% ez-resume-v1 '+encodeURIComponent(JSON.stringify(data))+'\n'
if(!photo||d.noPhoto)return download(tex,'tex','text/plain')
download(zipFiles({'resume.tex':new TextEncoder().encode(tex),'portrait.jpg':Uint8Array.from(atob(photo),c=>c.charCodeAt(0))}),'zip','application/zip')
}
// Uncompressed ZIP with a central directory for the source and its local image.
function zipFiles(files){
let pieces=[],directory=[],offset=0,length=0
function bytes(...values){let a=[];for(let [n,w] of values)for(let i=0;i<w;i++)a.push(n>>>(8*i)&255);return new Uint8Array(a)}
for(let [file,data] of Object.entries(files)){
let name=new TextEncoder().encode(file),crc=-1
for(let b of data){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
let common=bytes([20,2],[0,2],[0,2],[0,2],[33,2],[~crc,4],[data.length,4],[data.length,4],[name.length,2],[0,2])
pieces.push(bytes([0x04034b50,4]),common,name,data)
directory.push(bytes([0x02014b50,4],[20,2]),common,bytes([0,2],[0,2],[0,2],[0,4],[offset,4]),name)
offset+=30+name.length+data.length;length+=46+name.length
}
let count=Object.keys(files).length
return new Blob([...pieces,...directory,bytes([0x06054b50,4],[0,4],[count,2],[count,2],[length,4],[offset,4],[0,2])])
}
$('#texfile').onchange=async e=>{
let file=e.target.files[0];e.target.value='';if(!file)return
try{
if(file.size>1500000)throw Error()
let raw=await file.text(),tag=raw.match(/^% ez-resume-v1 (.+)$/m)
if(tag)imported=validate(JSON.parse(decodeURIComponent(tag[1])))
else{
let clean=s=>s.replace(/\\(?:begin|end)\{[^}]*\}/g,'').replace(/\\(?:textbf|textit|emph|large|Large|LARGE|Huge|bfseries|scshape)\b/g,'').replace(/\\[a-zA-Z]+[*]?/g,' ').replace(/[{}\\]/g,'').replace(/\s+/g,' ').trim()
let parts=raw.replace(/(?<!\\)%.*$/gm,'').split(/\\section\*?\{([^{}]+)\}/g)
if(parts.length<3)throw Error()
let next={...sample,title:file.name.replace(/\.tex$/i,''),name:clean(parts[0].match(/\\(?:name|textbf)\{([^}]+)\}/)?.[1]||''),phone:'',email:parts[0].match(/[\w.+-]+@[\w.-]+\.[a-z]+/i)?.[0]||'',location:'',github:'',linkedin:'',sections:[]}
for(let i=1;i<parts.length;i+=2){
let title=clean(parts[i]),blocks=parts[i+1].split(/\\subsection\*?\{([^{}]+)\}/g)
if(blocks.length===1){next.sections.push({type:'Summary',title,items:blocks[0].split(/\\item\b|\n\s*\n/).map(clean).filter(Boolean).map(v=>[v])});continue}
let items=[]
if(clean(blocks[0]))items.push([clean(blocks[0]),'','','',[]])
for(let j=1;j<blocks.length;j+=2){let lines=blocks[j+1].split(/\\item\b/).map(clean);items.push([clean(blocks[j]),lines.shift(),'','',lines.filter(Boolean)])}
next.sections.push({type:'Custom',title,items})
}
imported=validate(next)
}
modal('Import LaTeX','<p>'+esc(imported.title)+' · '+imported.sections.length+' sections</p><p class=tiny>'+(tag?'Uses the saved editor data in this export. Later hand edits and photos are not imported.':'Basic conversion of section, subsection and item text only. Custom commands and formatting may be lost.')+' Check the result before downloading. Your current resume stays in My resumes.</p>'+btn('loadTex','Import','Import as new resume','primary'))
}catch{modal('Could not import','Use an ez-resume .tex export or a file with standard LaTeX section headings.')}
}

