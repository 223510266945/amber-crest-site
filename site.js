const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],config=JSON.parse($('#config').textContent)
function add(parent,tag,text=''){let el=document.createElement(tag);el.textContent=text;parent.append(el);return el}
for(const logo of all('.logo')){const img=add(logo,'img');img.alt='Ambercrest International';img.src=logo.closest('footer')?'/official.png':'/'+config.logo}
$('#links').innerHTML=$('#nav').innerHTML+'<a href="#routes">Trade routes</a><a href="#faq">FAQs</a>'
for(const [label,value,prefix] of [['Email',config.email,'mailto:'],['WhatsApp',config.whatsapp,'https://wa.me/']]){
 if(value)add($('#contacts'),'a',value).href=prefix+(label==='Email'?value:value.replace(/\D/g,''))
}
for(const url of (config.social||'').split(/\s+/).filter(Boolean)){const a=add($('#contacts'),'a',new URL(url).hostname);a.href=url;a.rel='noopener noreferrer'}
for(const b of all('[data-policy]'))b.onclick=()=>$('#'+b.dataset.policy).showModal()
const reduced=matchMedia('(prefers-reduced-motion:reduce)'),nav=$('#nav'),menu=$('#menu'),motion=$('#motion')
const links=all('nav a')
function update(){
 $('header').classList.toggle('solid',scrollY>32||nav.classList.contains('open'))
 $('.sea').style.transform=document.body.classList.contains('paused')||reduced.matches?'none':'translateY('+Math.min(innerHeight,scrollY)*.18+'px)'
 const current=links.filter(l=>$(l.hash).getBoundingClientRect().top<innerHeight*.4).pop()
 links.forEach(l=>{if(l===current)l.setAttribute('aria-current','location');else l.removeAttribute('aria-current')})
}
function toggle(on){nav.classList.toggle('open',on);menu.textContent=on?'Close':'Menu';menu.setAttribute('aria-expanded',on);update()}
menu.onclick=()=>toggle(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(e.target!==menu&&nav.classList.contains('open'))toggle(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)})
motion.onclick=()=>{const off=document.body.classList.toggle('paused');motion.textContent=off?'▷':'Ⅱ';motion.setAttribute('aria-label',off?'Resume motion':'Pause motion');update()}
addEventListener('scroll',update,{passive:true});update()
const form=$('#quote form')
function prefill(key,value){const field=form.elements[key];field.value=value;field.dispatchEvent(new Event('input'));location.hash='quote';if($('#orderStep').hidden){$('#buyerStep input').focus({preventScroll:true});$('#quote').scrollIntoView();return}field.focus({preventScroll:true});field.scrollIntoView({block:'center'})}
if(!config.categories.some(c=>!c.confirmed))$('#products .row p').textContent='Share your product brief for a sourcing review.'
if(!config.categories.length)add($('#footerProducts'),'a','Product enquiries').href='#quote'
for(const p of config.categories){
 const a=add($('#gallery'),'article'),img=add(add(a,'figure'),'img')
 img.loading='lazy';img.src='/'+p.image;img.alt=p.alt||p.name
 if(!p.confirmed)add(a,'small','Illustrative category');add(a,'h3',p.name);add(a,'p',p.description||'');a.id='item-'+config.categories.indexOf(p);add($('#footerProducts'),'a',p.name).href='#'+a.id
 const d=add(a,'details');add(d,'summary','Product details')
 const ul=add(d,'dl');for(const [k,label] of Object.entries({hs:'HS code',origin:'Origin',grade:'Grade',specs:'Specifications',packaging:'Packaging',minimum:'Minimum order',availability:'Availability'})){add(ul,'dt',label);add(ul,'dd',p[k]||'To be confirmed')}
 const b=add(a,'button','Request a Quote');b.className='line';b.onclick=()=>prefill('product',p.name)
}
const stages=[
['Buyer enquiry','stage0','Define the product, volume, destination and delivery window.'],
['Supplier sourcing','stage1','Compare potential Indian suppliers against the buying brief.'],
['Sampling and approval','stage2','Review a representative sample and record the acceptance criteria.'],
['Commercial quotation','stage3','Review price, freight basis, packing costs and quotation validity.'],
['Order confirmation','stage4','Agree on specifications, payment milestones and responsibilities in writing.'],
['Quality verification','quality','Confirm required inspections or tests against the approved specification.'],
['Packaging and documentation','stage5','Check carton markings, packing lists and destination documents.'],
['Shipment coordination','sea','Coordinate cargo readiness with the proposed schedule and named port.']]
function choose(i){
 all('#stages button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 const [name,img,text]=stages[i];$('#stageTitle').textContent=name;$('#stageText').textContent=text;$('#scene').alt=name;$('#scene').src='/'+img+'.jpg'
}
stages.forEach(([name],i)=>{let b=add($('#stages'),'button',name);let n=document.createElement('span');n.textContent='0'+(i+1);b.prepend(n);b.onclick=()=>choose(i)})
choose(0)
const routes=[
 ['Rotterdam',553,99,'Q634 21 553 99','Netherlands','Confirm the discharge terminal and whether inland transport is needed.'],
 ['Jebel Ali',705,180,'Q724 151 705 180','United Arab Emirates','Specify the consignee’s labelling and packing requirements.'],
 ['Singapore',852,251,'Q801 277 852 251','Singapore','Indicate whether the cargo is for local delivery or onward transit.'],
 ['Sydney',993,357,'Q930 225 993 357','Australia','Include any material or packaging restrictions in the brief.']]
function selectRoute(i){
 all('#ports button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 all('#lines g').forEach((g,j)=>g.classList.toggle('active',i===j))
 const [port,,,,country,note]=routes[i]
 $('#routeText').textContent='India to '+port+', '+country+'. '+note
 $('#portLink').onclick=e=>{e.preventDefault();prefill('destination',country);prefill('port',port)}
}
routes.forEach(([name,x,y,path],i)=>{
 const g=document.createElementNS('http://www.w3.org/2000/svg','g')
 g.innerHTML='<title>'+name+'</title><path d="M759 198 '+path+'" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="'+x+'" cy="'+y+'" r="7" fill="currentColor"/><circle cx="'+x+'" cy="'+y+'" r="19" fill="transparent"/>'
 $('#lines').append(g);g.onclick=add($('#ports'),'button',name).onclick=()=>selectRoute(i)
})
selectRoute(0)
const fields=all('#quote input:not([name=website]),textarea,select')
function validate(f){
 let v=f.value.trim(),msg=''
 if(f.type==='checkbox'&&!f.checked)msg='Please confirm consent.';else if(f.name==='quantity'&&(!/^\d{1,12}(\.\d{1,4})?$/.test(v)||Number(v)<=0))msg='Enter a positive quantity.';else if(f.required&&!v)msg='Please fill in this field.'
 else if(f.name==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))msg='Enter a complete email address.'
 else if(f.name==='whatsapp'&&v&&(!/^\+[0-9 ()-]+$/.test(v)||!/^\d{7,15}$/.test(v.replace(/\D/g,''))))msg='Enter 7 to 15 digits including the country code.'
 f.setAttribute('aria-invalid',!!msg);$('#err-'+f.name).textContent=msg;return !msg
}
for(const f of fields){
 if(f.tagName==='INPUT'&&f.type!=='checkbox')f.maxLength=200
 const err=add(f.parentElement,'span');err.id='err-'+f.name;err.className='error';f.setAttribute('aria-describedby',err.id)
 f.onblur=()=>validate(f);f.oninput=()=>{if(err.textContent)validate(f)}
}
function step(order){
 $('#buyerStep').hidden=order
 $('#orderStep').hidden=!order
 $('#next').disabled=order
 $('#send').disabled=!order
 all('.progress span').forEach((el,i)=>i===Number(order)?el.setAttribute('aria-current','step'):el.removeAttribute('aria-current'))
 $('[role=status]').textContent=''
}
step(false)
$('#back').onclick=()=>{step(false);form.elements.buyer.focus()}
form.onsubmit=async e=>{
 e.preventDefault()
 const first=$('#orderStep').hidden,b=$('#send'),s=$('[role=status]')
 const invalid=fields.filter(f=>(!first||f.closest('#buyerStep'))&&!validate(f))
 if(invalid[0]?.closest('#buyerStep'))step(false)
 if(invalid.length){invalid[0].focus();s.textContent='Please correct the highlighted fields.';return}
 if(first){step(true);form.elements.product.focus();$('.progress').scrollIntoView({block:'center'});return}
 $('#back').disabled=true;b.disabled=true;s.textContent='Submitting…'
 try{
 const fd=new FormData(form);fd.append('form-name','contact')
const ac=new AbortController();const t=setTimeout(()=>ac.abort(),10000);const r=await fetch('https://formsubmit.co/ajax/Ambercrestinternational@gmail.com',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(Object.fromEntries(fd)),signal:ac.signal});clearTimeout(t);const data=await r.json().catch(()=>({}));if(!r.ok||data.success==='false')throw Error(data.message||'')
form.reset();step(false);s.textContent='Enquiry received. We will respond shortly.';s.scrollIntoView({block:'center'})
 }catch{s.textContent='Receipt could not be confirmed. Your entries are saved on this page. Please try again.'}finally{$('#back').disabled=false;b.disabled=$('#orderStep').hidden}
}
