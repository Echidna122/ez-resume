const R=String.raw
const sample={title:'My Resume',name:'Alex Morgan',email:'alex@morgan.dev',phone:'(415) 555-0142',location:'San Francisco, CA',linkedin:'linkedin.com/in/alexmorgan',github:'github.com/alexmorgan',website:'',size:11,margin:17,space:10,style:'Classic',paper:'Letter',sections:[
{type:'Experience',title:'Experience',items:[
['Senior Software Engineer','Stripe','Jan 2023 – Present','San Francisco, CA',['Led the redesign of a payments API serving 2M requests per day, reducing median latency by **38%**.','Built an event-driven reconciliation service in Go and PostgreSQL that cut manual reviews by 60%.','Mentored four engineers and introduced automated release checks across three teams.']],
['Software Engineer','Airbnb','Jul 2020 – Dec 2022','San Francisco, CA',['Developed reusable React components for the booking flow used by 12 product teams.','Improved search performance by 25% through query optimization and Redis caching.','Partnered with design and data science to run experiments that increased bookings by 8%.']]]},
{type:'Education',title:'Education',items:[['University of California, Berkeley','B.S. in Computer Science','Aug 2016 – May 2020','Berkeley, CA',['GPA: 3.8/4.0  |  Coursework: Algorithms, Distributed Systems, Machine Learning']]]},
{type:'Projects',title:'Projects',items:[['DevBoard','React, TypeScript, Node.js','2024','',['Built an open-source developer dashboard that brings GitHub issues and pull requests into a single workspace.','Implemented real-time updates using WebSockets and deployed to AWS.']],['QueryKit','Python, FastAPI, Docker','2023','',['Created a SQL profiling tool that flags slow queries and suggests indexes for PostgreSQL.']]]},
{type:'Skills',title:'Technical Skills',items:[['Languages','Python, Go, JavaScript, TypeScript, SQL, Java'],['Frameworks','React, Node.js, FastAPI, Express'],['Tools & Platforms','AWS, Docker, Kubernetes, PostgreSQL, Redis, Git']]}]}
// Use explicit glyphs for characters that otherwise request unbundled LaTeX fonts.
// The numeric arguments below are font slots, never user-provided TeX.
const symbolSlots={
 '−':0,'·':1,'×':2,'÷':4,'±':6,'◦':14,'•':15,'≡':17,'≤':20,'≥':21,'≈':25,
 '←':32,'→':33,'↑':34,'↓':35,'↔':36,'↗':37,'↘':38,'⇐':40,'⇒':41,'⇑':42,
 '⇓':43,'⇔':44,'↖':45,'↙':46,'∞':49,'∈':50,'¬':58,'∅':59,'∪':91,'∩':92,
 '{':102,'}':103,'⟨':104,'⟩':105,'|':106,'‖':107,'\\':110,'§':120,'†':121,'‡':122,'¶':123
}
const greekSlots=Object.fromEntries(Array.from('ΓΔΘΛΞΠΣΥΦΨΩαβγδϵζηθικλμνξπρστυφχψωεϑϖϱςϕ',(c,i)=>[c,i]))
const superDigits='⁰¹²³⁴⁵⁶⁷⁸⁹',subDigits='₀₁₂₃₄₅₆₇₈₉'
const substitutions={
 '₹':'INR ','€':'EUR ','£':'GBP ','¥':'JPY ','¢':' cents','©':'(c)','®':'(R)','™':'(TM)',
 '¼':'1/4','½':'1/2','¾':'3/4','⁄':'/','‰':' per mille','…':'...','✔':'✓',
 '“':'\x60\x60','”':"''",'’':"'",'‘':'\x60','‑':'-','‐':'-','‒':'–',
 '▸':'→','▶':'→','➢':'→','➤':'→','➙':'→','❖':'•','◆':'•','■':'•',
 'µ':'μ','Ω':'Ω','‣':'•','∙':'·','●':'•','▪':'•','‧':'·','➜':'→','➔':'→','➝':'→',
 '℃':'°C','℉':'°F','№':'No. ','₩':'KRW ','₽':'RUB ','₱':'PHP ','₦':'NGN ','฿':'THB ',
 '‹':'<','›':'>','«':'\x60\x60','»':"''",'‚':',','„':'\x60\x60'
}
function printableText(s){
 return s.normalize('NFC').replace(/[\uff01-\uff5e]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0))
  .replace(/[\u00ad\u200b\u2060\ufeff\ufe0e\ufe0f]/g,'').replace(/[\s\u0000-\u001f\u007f]/g,' ')
  .replace(/[^\x00-\x7f]/g,c=>substitutions[c]??c)
}
// Preserve the original character for PDF readers that honor ActualText.
function actualText(c,tex){
 const utf16=c.charCodeAt(0).toString(16).padStart(4,'0')
 return '\\leavevmode\\hbox{\\pdfliteral direct{/Span << /ActualText <FEFF'+utf16+'> >> BDC}'+tex+'\\pdfliteral direct{EMC}}'
}
// Insert optional breaks before escaping so TeX commands and link targets stay intact.
function escapeTex(s,underline=false,limit=26){
 const text=printableText(s)
 if(!underline&&text.length<=limit)return escapeRun(text)
 return text.replace(/\S+/gu,word=>{
  const parts=[]
  const step=Math.ceil(limit/2)
  while(word.length>limit){
   const boundary=word.slice(0,limit).search(/[\/.?&=_#-][^\/.?&=_#-]*$/)
   const end=boundary>=step-1?boundary+1:step
   parts.push(word.slice(0,end))
   word=word.slice(end)
  }
  parts.push(word)
  return parts.map(part=>underline?'\\ulineword{'+escapeRun(part)+'}':escapeRun(part)).join('\\penalty700{}')
 })
}
function escapeRun(text){
 return text.replace(/-{2,}|[\\{}$&#_%~^<>|"]|[^\x20-\x7e]/g,c=>{
  if(c[0]==='-')return c.split('').join('{}')
  if(c==='–')return '\\textendash{}'
  if(c==='—')return '\\textemdash{}'
  // OT1 italics have a pound sign at 36. Keep the surrounding size and weight.
  if(c==='$')return '{\\upshape\\char36}'
  if('_~^<>"'.includes(c))return '\\resumeglyph{cmtex10}{'+c.charCodeAt(0)+'}'
  if(c==='≠')return '\\resumeglyph{cmtex10}{26}'
  if(Object.hasOwn(symbolSlots,c))return '\\resumeglyph{cmsy10}{'+symbolSlots[c]+'}'
  if(Object.hasOwn(greekSlots,c))return '\\resumeglyph{cmmi10}{'+greekSlots[c]+'}'
  if(c==='✓')return actualText(c,'\\pdfliteral{q .85 w 1 J 1 j 1 3 m 3 1 l 8 7 l S Q}\\kern9bp')
  if(c==='°')return actualText(c,'\\raise.65ex\\hbox{\\font\\ringfont=cmsy10 at 7pt\\ringfont\\char14}')
  const sup=superDigits.indexOf(c),sub=subDigits.indexOf(c)
  if(sup>=0||sub>=0)return actualText(c,'\\'+(sup>=0?'raise.8ex':'lower.45ex')+'\\hbox{\\font\\digitfont=cmr9 at 7pt\\digitfont '+Math.max(sup,sub)+'}')
  if(c.charCodeAt(0)>=192&&c.charCodeAt(0)<=383)return actualText(c,c)
  return '&#%'.includes(c)?'\\'+c:c
 })
}

function repositoryURL(value=''){
 const path=value.trim().replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i,'').replace(/^git@github\.com:/i,'').replace(/\/$/,'').replace(/\.git$/i,'')
 if(!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?\/[a-zA-Z0-9_.-]{1,100}$/.test(path)||/\/\.{1,2}$/.test(path))return ''
 return 'https://github.com/'+path
}
function safeWeb(value){
 try{
  const u=new URL(value)
  return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:''
 }catch{return ''}
}
// GitHub mark from Primer Octicons (MIT, see licenses/octicons.txt).
const githubMark=R`\hbox{\vrule width0pt height10bp depth1bp\pdfliteral{q .6875 0 0 -.6875 0 10 cm 6.766 11.328 m 4.703 11.078 3.25 9.594 3.25 7.672 c 3.25 6.891 3.531 6.047 4 5.484 c 3.797 4.969 3.828 3.875 4.063 3.422 c 4.688 3.344 5.531 3.672 6.031 4.125 c 6.625 3.938 7.25 3.844 8.016 3.844 c 8.781 3.844 9.406 3.938 9.969 4.109 c 10.453 3.672 11.313 3.344 11.938 3.422 c 12.156 3.844 12.188 4.937 11.984 5.469 c 12.484 6.062 12.75 6.859 12.75 7.672 c 12.75 9.594 11.297 11.047 9.203 11.312 c 9.734 11.656 10.093 12.406 10.093 13.266 c 10.093 14.891 l 10.093 15.359 10.484 15.625 10.953 15.438 c 13.781 14.359 16 11.53 16 8.03 c 16 3.61 12.406 0 7.984 0 c 3.563 0 0 3.61 0 8.031 c -0.009 11.347 2.058 14.314 5.172 15.453 c 5.594 15.609 6 15.328 6 14.906 c 6 13.656 l 5.781 13.75 5.5 13.812 5.25 13.812 c 4.219 13.812 3.61 13.25 3.172 12.203 c 3 11.781 2.812 11.531 2.453 11.484 c 2.266 11.469 2.203 11.391 2.203 11.297 c 2.203 11.109 2.516 10.969 2.828 10.969 c 3.281 10.969 3.672 11.25 4.078 11.829 c 4.391 12.281 4.718 12.484 5.109 12.484 c 5.5 12.484 5.75 12.344 6.109 11.984 c 6.375 11.719 6.579 11.484 6.766 11.328 c f* Q}\kern11bp}`
function contactLink(key,value){
 const label=value.trim()
 if(key==='location')return escapeTex(label)
 if(key==='email')return link(label.replace(/^mailto:/i,''),'mailto:'+label.replace(/^mailto:/i,''))
 if(key==='phone'){
  const number=label.replace(/[\s().-]/g,'')
  return /^\+?\d{6,15}$/.test(number)?link(label,'tel:'+number):escapeTex(label)
 }
 let uri=label
 if(key==='github'&&/^@?[\w-]+$/.test(label))uri='github.com/'+label.replace(/^@/,'')
 if(key==='linkedin'&&/^@?(?:in\/)?[\w-]+$/.test(label))uri='www.linkedin.com/in/'+label.replace(/^@|^in\//,'')
 return link(label,/^https?:\/\//i.test(uri)?uri:'https://'+uri)
}

function link(label,url,logo=false,underline=false){
 const uri=/^tel:\+?\d{6,15}$/.test(url)||/^mailto:[^\s@]+@[^\s@]+$/i.test(url)?url:safeWeb(url)
 if(!uri)return escapeTex(label,underline)
 const target=/^[a-zA-Z0-9@./_?=+&:~-]+$/.test(uri)?'(\\detokenize{'+uri+'})':'<'+Array.from(new TextEncoder().encode(uri),b=>b.toString(16).padStart(2,'0')).join('')+'>'
 return R`\leavevmode\pdfstartlink ${logo?"height 10bp depth 1bp":""} attr{${logo?"/Contents (Open GitHub repository)":""}/Border [0 0 0]} user{/Subtype /Link /A << /S /URI /URI ${target} >>}${logo?githubMark:escapeTex(label,underline)}\pdfendlink{}`
}

// Store mixed formatting as text runs. Older Markdown fields still open visually.
const runPrefix='\u001ez1:'
function segments(value){
 if(value.startsWith(runPrefix)){
  try{
   const spans=JSON.parse(value.slice(runPrefix.length))
   if(Array.isArray(spans)&&spans.every(a=>Array.isArray(a)&&typeof a[0]==='string'&&Number.isInteger(a[1])&&typeof a[2]==='string'))return spans
  }catch{}
 }
 return value.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g).map((v,i)=>{
  if(!(i%2))return [v,0,'']
  if(v[0]==='['){let pos=v.indexOf('](');return [v.slice(1,pos),0,v.slice(pos+2,-1)]}
  return v.startsWith('**')?[v.slice(2,-2),1,'']:[v.slice(1,-1),2,'']
 }).filter(a=>a[0])
}
function plainText(value){return segments(value).map(a=>a[0]).join('')}
function rich(value){
 return segments(value).map(([str,style,url])=>{
  const underline=Boolean(style&4)
  let out=url?link(str,url,false,underline):escapeTex(str,underline)
  if(style&1)out='\\textbf{'+out+'}'
  if(style&2)out='\\textit{'+out+'}'

  return out
 }).join('')
}
function visibleSections(data){
 return data.sections.filter(s=>!s.hidden).map(({excluded,...s})=>({...s,items:s.items.filter((_,i)=>!excluded?.[i])})).filter(s=>s.items.length)
}
function latex(d){
let [w,h]=d.paper==='A4'?[210,297]:[215.9,279.4],m=d.margin,modern=d.style==='Modern'
let contact=(...keys)=>keys.filter(k=>d[k].trim()).map(k=>contactLink(k,d[k])).join(' \\enspace\\textbar{}\\enspace ')
const photo=d.photo&&!d.noPhoto
let heading=R`{${modern||photo||d.style==='Editorial'?'':'\\centering'}
{\fontsize{24}{28}\selectfont\bfseries ${escapeTex(d.name,false,12)}\par}
\vspace{3pt}
${[contact('location','phone','email'),contact('linkedin','github','website')].filter(Boolean).join('\\par\n')}\par}`
if(photo){
 const side=d.side||'Right',size=d.portraitSize||24
 const portrait=R`\vbox{\hbox{\pdfximage width ${size}mm {portrait.jpg}\pdfrefximage\pdflastximage}}`
 const details=R`\vbox{\hsize=\dimexpr\textwidth-${size+5}mm\relax \linewidth=\hsize ${heading}}`
 heading=R`\noindent\hbox to \textwidth{${side==='Left'?portrait:details}\hfil${side==='Left'?details:portrait}}\par`
}
let t=R`\documentclass{article}
\input glyphtounicode
\pdfgentounicode=1
\pdfpagewidth=${w}mm \pdfpageheight=${h}mm
\paperwidth=\pdfpagewidth \paperheight=\pdfpageheight
\hoffset=-1in \voffset=-1in
\oddsidemargin=${m}mm \topmargin=${m}mm
\headheight=0pt \headsep=0pt
\textwidth=${w-2*m}mm \textheight=${h-2*m}mm
\pagestyle{empty}
\setlength{\parindent}{0pt}
\makeatletter
\newcommand{\resumeglyph}[2]{{\font\resumefont=#1 at \f@size pt\relax\resumefont\char#2}}
\makeatother
\newcommand{\ulineword}[1]{\leavevmode\vtop{\hbox{#1}\kern1pt\hrule height .4pt}}
\begin{document}
\raggedright\null\par\vspace{-\baselineskip}
\hyphenpenalty=10000
${modern?'\\sffamily':''}
\fontsize{${d.size}}{${d.size*(d.style==='Compact'?1.16:1.3)}} \selectfont
${heading}
`
for(let s of visibleSections(d)){
if(s.hidden)continue
// Preserve case-sensitive symbols such as μ and β in section headings.
const title=d.style==='Editorial'?s.title:s.title.replace(/\p{Script=Latin}/gu,c=>c.toUpperCase())
t+=R`
\vspace{${d.space}pt}
${d.style==='Editorial'?'\\hrule\\vspace{4pt}':''}
{\large\bfseries ${d.style==='Editorial'?'\\itshape ':''}${escapeTex(title)}\par}
\nobreak\vspace{2pt}${['Classic','Modern'].includes(d.style)?'\\hrule':''}\nobreak\vspace{${d.style==='Compact'?2:5}pt}
`
s.items.forEach(([a,b,c,f,bullets,repo],i)=>{
if(s.type==='Summary'){t+=rich(a)+'\\par\n';return}
if(s.type==='Skills'){t+=R`\textbf{${escapeTex(a)}${a?':':''}} ${rich(b)}\par
`;return}
if(i)t+=d.style==='Compact'?'\\vspace{3pt}\n':'\\vspace{8pt}\n'
const repoURL=s.type==='Projects'?repositoryURL(repo):''
const repoLabel=repoURL?'~'+link('GitHub',repoURL,true):''
t+=R`\textbf{${escapeTex(a)}}${repoLabel}\hfill ${escapeTex(c)}\par
`
if(b||f)t+=R`\nobreak{\itshape ${escapeTex(b)}\hfill ${escapeTex(f)}\par}
`
for(let line of bullets.filter(v=>printableText(plainText(v)).trim()))t+=R`\vspace{${d.style==="Compact"?1:3}pt}\hangindent=1.5em\hspace*{.45em}\makebox[1.05em][l]{{\font\sym=cmsy10\sym\char15}}${rich(line)}\par
`
})}
return t+'\\end{document}\n'
}



