(()=>{
const d=config.design,page=d.pages.find(p=>p.slug===config.page)||d.pages[0],preview=config.preview
const create=(tag,parent,cls,text)=>{const n=document.createElement(tag);n.className=cls||'';if(text)n.textContent=text;parent.append(n);return n}
const visit=(s,fn)=>document.querySelectorAll(s).forEach(fn)
const main=document.querySelector('main'),nav=document.querySelector('nav')
const originals=new Map([...main.children].map(n=>[n.id,n]))
const local=h=>{
 if(!h.startsWith('#')||h==='#top'||h==='#contact'||page.sections.some(p=>'#'+p.id===h&&!p.hidden))return h
 const dest=d.pages.find(v=>v.sections.some(p=>'#'+p.id===h&&!p.hidden))
 return dest?'/'+dest.slug+h:h
}
nav.replaceChildren()
for(const [i,item] of (d.nav||[]).entries()){
 const a=create('a',nav,'',item.label);a.setAttribute('href',local(item.href));a.dataset.nav=i
}
const navLinks=[...nav.children]
function mark(){
 const section=[...main.children].filter(n=>!n.hidden&&n.getBoundingClientRect().top<innerHeight*.4).pop()
 for(const a of navLinks){
 if(a.pathname===location.pathname&&(a.hash?'#'+section?.id===a.hash:!!page.slug))a.setAttribute('aria-current','location')
 else a.removeAttribute('aria-current')
 }}
addEventListener('scroll',mark,{passive:true})
const foot=document.querySelector('#links')
foot.querySelectorAll('a:nth-last-child(n+3)').forEach(n=>n.remove())
foot.prepend(...navLinks.map(a=>a.cloneNode(true)))
const faq=originals.get('faq').lastElementChild
faq.replaceChildren();
(d.faq||[]).forEach((q,i)=>{const el=create('details',faq);el.dataset.faq=i;create('summary',el,'',q.title);create('p',el,'',q.text)})
for(const node of originals.values())node.hidden=true
function custom(kind){
 const s=document.createElement('section')
 if(kind==='feature')s.className='pair'
 const div=create('div',s)
 create('div',div,'kicker','Ambercrest International')
 create('h2',div,'','Your heading')
 create('p',div,'','Add a description for your visitors.')
 if(kind!=='text')create('a',div,'btn','Request a Quote').href='/#quote'
 if(kind==='feature'){const img=create('img',create('figure',s));img.src='/port.jpg';img.alt='Container port'}
 if(kind==='callout')s.className='dark'
 return s
}
for(const spec of page.sections){
 const original=originals.get(spec.kind)
 let s=spec.id===spec.kind?original:original?.cloneNode(true)||custom(spec.kind)
 if(original&&s!==original){
 s.dataset.copy=spec.kind
 for(const node of s.querySelectorAll('[id]')){node.dataset.original=node.id;node.removeAttribute('id')}
 if(spec.kind==='home')s.querySelector('[data-original=motion]')?.addEventListener('click',()=>document.getElementById('motion').click())
 if(spec.kind==='products')s.querySelectorAll('article button').forEach((b,i)=>b.onclick=()=>original.querySelectorAll('article button')[i].click())
 if(spec.kind==='process'){
 const key=spec.kind==='process'?'stages':'ports'
 s.querySelectorAll('[data-original="'+key+'"] button').forEach((b,i)=>b.onclick=()=>{
 original.querySelectorAll('#'+key+' button')[i].click()
 for(const n of s.querySelectorAll('[data-original]')){
 const src=original.querySelector('#'+n.dataset.original)
 if(!src)continue
 if(n.tagName==='IMG'){n.src=src.src;n.alt=src.alt;applyPhoto(n,d.stages[i])}
 if(n.dataset.original==='lines')n.querySelectorAll('g').forEach((g,j)=>g.classList.toggle('active',i===j))
 if(['stageTitle','stageText','routeText'].includes(n.dataset.original))n.textContent=src.textContent
 }
 b.parentElement.querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',btn===b))
 })
 }
 }
 s.id=spec.id;s.hidden=!!spec.hidden;main.append(s)
}
if(main.querySelector('section:not([hidden])')?.id!=='home')main.style.paddingTop='72px'
const theme=d.theme
const css=create('style',document.head)
css.textContent='[hidden]{display:none!important}main section{overflow-wrap:anywhere}section[data-copy=home]{background:var(--ink);color:var(--paper);position:relative;isolation:isolate;overflow:hidden;min-height:90svh}section[data-copy=home] .sea{opacity:.6}section[data-copy=home] .intro p{color:white}[data-original=gallery]{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr));gap:24px}section.hasbg{position:relative;isolation:isolate;overflow:hidden}.hasbg>.backdrop{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1;opacity:.55;pointer-events:none}.hasbg>.sea{display:none}#nav{flex-wrap:wrap}#nav a{overflow-wrap:anywhere}'+(preview?'html{scroll-behavior:auto!important}':'')
const items=new Map()
function bind(n,key,record={}){
 n.dataset.edit=key
 items.set(key,{n,...record})
}
for(const root of [document.querySelector('header'),...main.children,document.querySelector('footer'),...document.querySelectorAll('dialog')]){
 const key=root.id||'header'
 bind(root,key,{section:true})
 let idx=0
 for(const n of root.querySelectorAll('h1,h2,h3,em,p,span,strong,summary,a,button,label,small,img,.kicker,figure,input,textarea,dt,dd,option,text')){
 if(n.closest('[hidden]')?.tagName==='LABEL'||n.closest('#contacts')||n.classList.contains('error')||n.tagName==='OPTION'&&n.value)continue
 // Retain old text keys after the origin and route caption became dynamic.
 if(n.matches('#portLink,[data-original=portLink]'))idx+=2
 const text=[...n.childNodes].find(c=>c.nodeType===3&&c.data.trim())
 if(text||n.matches('img,figure,input,textarea,a,button')){
 const scope=n.closest('[data-product],#links,#footerProducts,#contacts,#stages,#ports,nav')
 if(scope){
 const sub=scope.dataset.product!==undefined?'product'+scope.dataset.product:scope.id
 const i=scope.dataset.seq=Number(scope.dataset.seq||0)+1
 bind(n,key+'.'+sub+'.'+i,{text})
 }else bind(n,key+'.'+idx++,{text})
 }
 }
}
function apply(key,e){
 const obj=items.get(key)
 if(!obj)return
 const {n,text}=obj,style=n.style
 if(e.hidden!==undefined)n.hidden=e.hidden
 if(e.text!==undefined&&text)text.data=e.text
 if(e.href&&n.tagName==='A')n.setAttribute('href',local(e.href))
 if(e.placeholder!==undefined)n.placeholder=e.placeholder
 if(e.image&&n.tagName==='IMG')n.src='/'+e.image
 if(e.alt!==undefined)n.alt=e.alt
 const set=(name,value)=>style.setProperty(name,value,'important')
 if(e.weight)set('font-weight',e.weight)
 if(e.border)set('border',e.border==='none'?'none':'2px '+e.border+' currentColor')
 if(e.gap!=null)set('gap','min('+e.gap+'px,7vw)')
 if(e.height)set('min-height',e.height+'svh')
 if(e.margin!=null)set('margin-block',e.margin+'px')
 if(e.pad!=null)set('padding','min('+e.pad+'px,4vw)')
 if(e.font)set('font-family',e.font)
 if(e.size)set('font-size','clamp('+Math.min(e.size,24)+'px,'+(e.size/11)+'vw,'+e.size+'px)')
 if(e.fontPx)set('font-size',e.fontPx+'px')
 if(e.color){set('color',e.color);if(obj.section)n.querySelectorAll('p,h1,h2,h3,em,small,.kicker').forEach(el=>el.style.color=e.color)}
 if(e.fill){set('background-color',e.fill);if(n.id==='home'&&!e.background)n.querySelector('.sea').style.opacity='.55'}
 if(e.align){set('text-align',e.align);if(n.matches('p,h1,h2,h3'))set('margin-inline',e.align==='center'?'auto':e.align==='right'?'auto 0':'0 auto')}
 if(e.space!=null)set('padding-block','min('+e.space+'px,20vw)')
 if(e.radius!=null)set('border-radius',e.radius+'px')
 if(e.width)set('width',e.width+'%')
 if(e.x!=null||e.y!=null)set('object-position',(e.x??50)+'% '+(e.y??50)+'%')
 if(n.tagName==='IMG')applyPhoto(n,e)
 if(e.bold)set('font-weight','bold')
 if(e.italic)set('font-style','italic')
 if(e.background){
 n.classList.add('hasbg')
 const video=e.background.endsWith('.mp4')
 const bg=create(video?'video':'img',n,'backdrop')
 bg.alt='';bg.setAttribute('aria-hidden','true')
 if(video){bg.muted=true;bg.loop=true;bg.playsInline=true;bg.autoplay=theme.play!==false&&theme.motion&&!matchMedia('(prefers-reduced-motion:reduce)').matches}
 bg.src='/'+e.background
 applyPhoto(bg,e)
 }
}
for(const k of ['ink','paper','gold'])document.documentElement.style.setProperty('--'+k,theme[k])
if(!theme.motion){document.body.classList.add('paused');document.querySelector('#motion').hidden=true}
if(theme.font)visit('h1,h2,h3,summary,.lead',n=>n.style.fontFamily=theme.font)
if(theme.bodySize){document.body.style.fontSize=theme.bodySize+'px';visit('main p:not(.lead),footer p,main dd,main li',n=>n.style.fontSize=theme.bodySize+'px')}
if(theme.navColor)visit('#nav a',n=>n.style.color=theme.navColor)
if(theme.footerLayout==='Stacked')document.querySelector('footer').style.gridTemplateColumns='1fr'
if(theme.footerLayout==='Two columns')css.textContent+='@media(min-width:760px){footer{grid-template-columns:1fr 1fr}}'
if(theme.headerLayout==='Compact')css.textContent+='@media(min-width:1200px){header{height:68px}header .logo img{max-height:58px}}'
if(theme.headerLayout==='Centred')css.textContent+='@media(min-width:1200px){header{justify-content:center;gap:3vw}}'
const off=s=>css.textContent+=s+'{animation:none!important;transition:none!important}'
if(theme.textReveal===false)off('h1>*')
if(theme.imageReveal===false)off('section figure,.step img')
if(theme.fade===false)off('.intro p,.actions')
if(theme.scrollReveal===false)off('section h2,section figure')
if(theme.drift===false)off('.sea img')
if(theme.hover===false)css.textContent+='figure:hover img,.line:hover:after{transform:none!important}*:hover{transition:none!important}'
if(theme.speed||theme.delay||theme.duration){
 const speed=theme.speed||1
 visit('h1>*,.intro p,.actions,.step img,.sea img',n=>{n.style.animationDuration=(n.closest('.sea')?24:theme.duration||1)/speed+'s';n.style.animationDelay=(theme.delay||0)+'s'})
}
if(theme.body)document.body.style.fontFamily=theme.body
visit('.btn',n=>{if(theme.button)n.style.backgroundColor=theme.button;if(theme.buttonText)n.style.color=theme.buttonText;if(theme.radius!=null)n.style.borderRadius=theme.radius+'px'})
for(const [key,e] of Object.entries(d.edits))apply(key,e)
visit('a[href^="#"]',n=>n.setAttribute('href',local(n.getAttribute('href'))))
if(page.slug)visit('#footerProducts a',n=>n.setAttribute('href','/'+n.hash))
if(!preview)visit('a[href^="#"]',n=>{const dest=document.getElementById(n.hash.slice(1));if(n.hash!=='#top'&&(!dest||dest.closest('section[hidden]')))n.hidden=true})
document.querySelector('#motion')?.addEventListener('click',()=>visit('video',v=>document.body.classList.contains('paused')||theme.play===false||reduced.matches?v.pause():v.play().catch(()=>{})))
const contact=document.querySelector('#contacts')
if(config.phone)create('a',contact,'',config.phone).href='tel:'+config.phone.replace(/[^+0-9]/g,'')
for(const k of ['address','hours','registration'])if(config[k])create('p',contact,'',config[k])
if(config.description!==undefined){const p=document.querySelector('footer p');p.textContent=config.description;p.hidden=!config.description}
if(config.email)visit('dialog',n=>{const a=create('a',n,'',config.email);a.href='mailto:'+config.email})
if(config.tagline)create('p',document.querySelector('footer>div'),'',config.tagline)
function track(kind,label){if(!preview&&!config.review)fetch('/event',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,label}),keepalive:true}).catch(()=>{})}
document.addEventListener('click',ev=>{if(ev.target.closest('a[href$="#quote"],article button.line'))track('Quote click','Quotation')})
if(!config.categories.length&&!preview){
 for(const s of page.sections.filter(x=>x.kind==='products')){
 const area=document.getElementById(s.id)
 if(!area)continue
 const gallery=area.querySelector('#gallery,[data-original=gallery]')
 if(gallery){gallery.replaceChildren();create('a',gallery,'btn','Request a Quote').setAttribute('href',local('#quote'))}
 }
}
const order=(config.groups||'').split('\n').filter(Boolean)
for(const gallery of document.querySelectorAll('#gallery,[data-original=gallery]')){
 const cards=[...gallery.querySelectorAll('article')]
 for(const [idx,a] of cards.entries()){
 const p=config.categories[idx]
 if(!p)continue
 a.querySelector('details').addEventListener('toggle',e=>{if(e.currentTarget.open)track('Product view',p.name)})
 if(p.group)create('small',a.querySelector('h3').parentNode,'groupName',p.group)
 // The product card already contains all supplied specifications.
 if(p.sheet&&p.confirmed&&!config.review&&p.pid)create('a',a.querySelector('details'),'line','Download specifications').href='/spec-'+p.pid+'.pdf'
 if(p.gallery&&!p.photoHidden){
 const strip=create('div',a,'pictures')
 a.querySelector('figure').after(strip)
 for(const name of [p.image,...p.gallery.split(',')]){
 const b=create('button',strip),img=create('img',b)
 b.type='button';img.src='/'+name;img.alt=p.name+' photo '+strip.children.length
 b.onclick=()=>{a.querySelector('figure img').src=img.src}
 }
 }
 }
 if(order.length){
 const rank=a=>{const i=order.indexOf(config.categories[cards.indexOf(a)]?.group);return i<0?order.length:i}
 for(const a of [...cards].sort((a,b)=>rank(a)-rank(b)))gallery.append(a)
 }
}
for(const s of page.sections){
 const section=document.getElementById(s.id)
 if(!section)continue
 for(const item of s.extras||[]){
 const div=create('div',section,'extraBlock')
 if(item.type==='text')create('p',div,'',item.text)
 if(item.type==='button'&&/^(#[\w-]+|\/(?!\/)[\w/#-]*|https?:\/\/[^\s]+|mailto:[^\s]+|tel:[^\s]+)$/.test(item.href))create('a',div,'btn',item.text).setAttribute('href',local(item.href))
 if(item.type==='download'&&/^brochure-[a-f0-9]{40}\.pdf$/.test(item.pdf))create('a',div,'line',item.text||'Download PDF').href='/'+item.pdf
 if(item.type==='FAQ'){const details=create('details',div);create('summary',details,'',item.text);create('p',details,'',item.answer)}
 if(item.type==='contact'){if(config.email)create('a',div,'',config.email).href='mailto:'+config.email;if(config.phone)create('a',div,'',config.phone).href='tel:'+config.phone.replace(/[^+0-9]/g,'')}
 for(const src of item.files||[]){const movie=src.endsWith('.mp4'),m=create(movie?'video':'img',div);m.src='/'+src;m.style.maxWidth='100%';if(movie)m.controls=true;else{m.alt=item.text;m.loading='lazy'}}
 }
}
const restore=[]
function overrides(){
 while(restore.length)restore.pop()()
 function put(n,prop,value){
 if(!n||!value)return
 const style=n.style,old=style.getPropertyValue(prop),priority=style.getPropertyPriority(prop)
 restore.push(()=>style.setProperty(prop,old,priority))
 style.setProperty(prop,value,'important')
 }
 const mode=innerWidth<=700?'mobile':innerWidth<=1024?'tablet':'desktop'
 for(const [key,settings] of Object.entries(d.devices||{})){
 const n=items.get(key)?.n,v=settings[mode]
 if(!n||!v)continue
 for(const [k,p] of Object.entries({size:'font-size',space:'padding-block',padX:'padding-inline',margin:'margin-block',marginX:'margin-inline',tracking:'letter-spacing'}))if(Number.isFinite(v[k]))put(n,p,v[k]+'px')
 if(v.line)put(n,'line-height',String(v.line))
 if(v.align)put(n,'text-align',v.align)
 if(v.width)put(n,'width',v.width+'%')
 if(v.height){
 put(n,'height',v.height+'px')
 if(n.matches('img')&&n.parentElement.matches('figure'))put(n.parentElement,'height',v.height+'px')
 }
 if(v.hidden)put(n,'display','none')
 if(v.x!=null||v.y!=null){
 const focus=(v.x??50)+'% '+(v.y??50)+'%'
 put(n,'object-position',focus);put(n,'transform-origin',focus)
 }
 if(key==='header'){
 const logo=n.querySelector('.logo')
 if(v.logo)put(logo,'width',v.logo+'px')
 if(v.logoHeight){put(logo,'height',v.logoHeight+'px');put(logo?.querySelector('img'),'height','100%');put(logo?.querySelector('img'),'object-fit','contain')}
 }
 }
}
overrides();addEventListener('resize',overrides)
if(preview){window.studioItems=items;window.paintStudio=apply}
drawRoutes(d.routes)
mark()
})()
