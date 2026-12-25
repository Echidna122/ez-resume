const R=String.raw
const sample={title:'My Resume',name:'Alex Morgan',email:'alex@morgan.dev',phone:'(415) 555-0142',location:'San Francisco, CA',linkedin:'linkedin.com/in/alexmorgan',github:'github.com/alexmorgan',website:'',size:11,margin:17,space:10,style:'Classic',paper:'Letter',sections:[
{type:'Experience',title:'Experience',items:[
['Senior Software Engineer','Stripe','Jan 2023 – Present','San Francisco, CA',['Led the redesign of a payments API serving 2M requests per day, reducing median latency by **38%**.','Built an event-driven reconciliation service in Go and PostgreSQL that cut manual reviews by 60%.','Mentored four engineers and introduced automated release checks across three teams.']],
['Software Engineer','Airbnb','Jul 2020 – Dec 2022','San Francisco, CA',['Developed reusable React components for the booking flow used by 12 product teams.','Improved search performance by 25% through query optimization and Redis caching.','Partnered with design and data science to run experiments that increased bookings by 8%.']]]},
{type:'Education',title:'Education',items:[['University of California, Berkeley','B.S. in Computer Science','Aug 2016 – May 2020','Berkeley, CA',['GPA: 3.8/4.0  |  Coursework: Algorithms, Distributed Systems, Machine Learning']]]},
{type:'Projects',title:'Projects',items:[['DevBoard','React, TypeScript, Node.js','2024','',['Built an open-source developer dashboard that brings GitHub issues and pull requests into a single workspace.','Implemented real-time updates using WebSockets and deployed to AWS.']],['QueryKit','Python, FastAPI, Docker','2023','',['Created a SQL profiling tool that flags slow queries and suggests indexes for PostgreSQL.']]]},
{type:'Skills',title:'Technical Skills',items:[['Languages','Python, Go, JavaScript, TypeScript, SQL, Java'],['Frameworks','React, Node.js, FastAPI, Express'],['Tools & Platforms','AWS, Docker, Kubernetes, PostgreSQL, Redis, Git']]}]}
function escapeTex(s){return s.replace(/[\\{}$&#_%~^<>|“”’‘–—…•\n]/g,c=>({'\\':R`\textbackslash{}`,'~':R`\textasciitilde{}`,'^':R`\textasciicircum{}`,'<':R`\textless{}`,'>':R`\textgreater{}`,'|':R`\textbar{}`,'“':'\x60\x60','”':"''",'’':"'",'‘':'\x60','–':'--','—':'---','…':'...','•':'-', '\n':' '})[c]||'\\'+c)}
function link(label,url){
if(!/^(https?:\/\/|mailto:)[a-zA-Z0-9@./_?=+&:~-]+$/.test(url))return escapeTex(label)
return R`\leavevmode\pdfstartlink attr{/Border [0 0 0]} user{/Subtype /Link /A << /S /URI /URI (\detokenize{${url}}) >>}${escapeTex(label)}\pdfendlink{}`}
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
  let out=(style&4)?str.split(/(\s+)/).map(w=>!w.trim()?' ':'\\ulineword{'+(url?link(w,url):escapeTex(w))+'}').join(''):url?link(str,url):escapeTex(str)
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
let contact=(...keys)=>keys.filter(k=>d[k]).map(k=>['email','website','linkedin','github'].includes(k)?link(d[k],k==='email'?'mailto:'+d[k]:/^https?:/.test(d[k])?d[k]:'https://'+d[k]):escapeTex(d[k])).join(' \\enspace\\textbar{}\\enspace ')
const photo=d.photo&&!d.noPhoto
let heading=R`{${modern||photo||d.style==='Editorial'?'':'\\centering'}
{\fontsize{24}{28}\selectfont\bfseries ${escapeTex(d.name)}\par}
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
t+=R`
\vspace{${d.space}pt}
${d.style==='Editorial'?'\\hrule\\vspace{4pt}':''}
{\large\bfseries ${d.style==='Editorial'?'\\itshape ':''}${escapeTex(d.style==='Editorial'?s.title:s.title.toUpperCase())}\par}
\nobreak\vspace{2pt}${['Classic','Modern'].includes(d.style)?'\\hrule':''}\nobreak\vspace{${d.style==='Compact'?2:5}pt}
`
s.items.forEach(([a,b,c,f,bullets],i)=>{
if(s.type==='Summary'){t+=rich(a)+'\\par\n';return}
if(s.type==='Skills'){t+=R`\textbf{${rich(a)}${a?':':''}} ${rich(b)}\par
`;return}
if(i)t+=d.style==='Compact'?'\\vspace{3pt}\n':'\\vspace{8pt}\n'
t+=R`\textbf{${rich(a)}}\hfill ${rich(c)}\par
`
if(b||f)t+=R`\nobreak{\itshape ${rich(b)}\hfill ${rich(f)}\par}
`
for(let line of bullets.filter(Boolean))t+=R`\vspace{${d.style==="Compact"?1:3}pt}\hangindent=1.5em\hspace*{.45em}\makebox[1.05em][l]{{\font\sym=cmsy10\sym\char15}}${rich(line)}\par
`
})}
return t+'\\end{document}\n'
}


