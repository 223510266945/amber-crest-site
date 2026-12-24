const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s))
const add=(parent,tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;parent.append(n);return n}
const paths={grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',mail:'M2 5h20v14H2z M2 5l10 8L22 5',box:'M12 2l10 5v10l-10 5-10-5V7z M2 7l10 5 10-5M12 12v10M7 4.5l10 5',contact:'M3 4h18v16H3z M6 16q3-6 6 0 M9 8a2 2 0 1 0 .1 0 M15 9h3M15 13h3',lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',exit:'M10 3H4v18h6 M9 12h12l-4-4M21 12l-4 4',refresh:'M20 10a8 8 0 1 0-1 7M20 4v6h-6',check:'M4 12l5 5L20 6',new:'M3 5h12M3 11h9M3 17h7 M17 11v10M12 16h10'}
function icon(el,k){el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>')}
all('[data-icon]').forEach(n=>icon(n,n.dataset.icon))
const modal=$('dialog'),content=$('#content'),notice=$('#notice')
let expiry,data,section='overview',filterNew=false
function report(err){(modal.open?$('#error'):notice).textContent=err.message}
async function api(path,body){
 const r=await fetch('/manage/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
 if(r.status===401){location.replace('/admin');throw Error('Sign in again.')}
 if(!r.ok)throw Error(({403:'Use a fresh access code.',413:'The request is too large.',429:'Too many attempts. Wait ten minutes.',409:'Settings changed. Refresh before editing.'})[r.status]||'Could not save. Check your entries and try again.')
 return r.json()
}
function button(el,text,fn,cls=''){const b=add(el,'button',text,cls);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){report(e)}finally{b.disabled=false}};return b}
function link(el,text,to,cls=''){const a=add(el,'a',text,cls);a.href='#'+to;return a}
function options(s,list){list.forEach(x=>s.add(new Option(x,x)))}
function badge(el,text){add(el,'span',text,'badge '+text.toLowerCase().split(' ')[0])}
function photo(el,p,cls='thumb'){const img=add(el,'img','',cls);img.src='/'+p.image;img.alt=p.alt||p.name||'Product image';return img}
function show(title){content.replaceChildren();$('#error').textContent='';$('#title').textContent=title;if(!modal.open)modal.showModal();modal.scrollTop=0}
$('#close').onclick=()=>modal.close()
modal.onclose=()=>content.replaceChildren()
function field(el,key,title,value='',type='input'){
 const label=add(el,'label',title),n=add(label,type);n.name=key;n.value=value;n.maxLength=1499;return n
}
function info(el,values){const dl=add(el,'dl');for(const [key,v] of Object.entries(values)){add(dl,'dt',key);add(dl,'dd',v||'—')}}
function table(el,cols,rows,render){
 el.replaceChildren()
 const t=add(add(el,'div','','wrap'),'table'),head=t.createTHead().insertRow(),body=t.createTBody()
 cols.forEach(c=>add(head,'th',c).scope='col')
 rows.forEach((row,i)=>{const tr=body.insertRow();render(cols.map(c=>{const cell=tr.insertCell();if(c)cell.dataset.key=c;return cell}),row,i)})
}
function empty(el,title,hint){el.replaceChildren();const n=add(el,'div','','empty');icon(n,'mail');add(n,'h3',title);add(n,'p',hint)}
function enquiryTable(el,rows,compact=false){
 if(!rows.length)return empty(el,data.rows.length?'No matches':'No enquiries yet',data.rows.length?'Try a different search or status.':'New quotation requests will appear here. Refresh to check for updates.')
 table(el,compact?['Buyer','Product','Status']:['Buyer','Product','Destination','Received · UTC','Status',''],rows,(c,r)=>{
 const d=r.details
 button(c[0],d.company||d.buyer,()=>details(r));add(c[0],'small',d.buyer)
 c[1].textContent=d.product
 if(!compact){c[2].textContent=[d.port,d.destination].filter(Boolean).join(', ');c[3].textContent=r.received;button(c[5],'View',()=>details(r),'secondary')}
 badge(c[compact?2:4],r.status)
 })
}
function details(r){
 const d=r.details
 show(d.company)
 add(content,'p',r.received+' UTC · '+r.id)
 info(content,{'Buyer':d.buyer,Country:d.country,Email:d.email,WhatsApp:d.whatsapp,Product:d.product,Grade:d.grade,Quantity:[d.quantity,d.unit].filter(Boolean).join(' '),Packaging:d.packaging,Destination:d.destination,Port:d.port,Incoterm:d.incoterm,'Buyer notes':d.notes})
 const s=field(content,'status','Status','','select');options(s,data.statuses);s.value=r.status
 const n=field(content,'notes','Internal notes',r.notes,'textarea');n.maxLength=5000
 const a=add(content,'div','','actions')
 button(a,'Save changes',async()=>{await api('save',{id:r.id,status:s.value,notes:n.value});await reload('Enquiry updated.')},'gold')
 button(a,'Delete enquiry',async()=>{if(confirm('Permanently delete this enquiry and its internal notes?')){await api('delete',{id:r.id});await reload('Enquiry deleted.')}},'danger')
}
function search(){
 const q=$('#search').value.toLowerCase().trim(),s=$('#filter').value
 enquiryTable($('#records'),data.rows.filter(r=>(!s||r.status===s)&&[r.id,r.notes,...Object.values(r.details)].join(' ').toLowerCase().includes(q)))
}
$('#search').oninput=$('#filter').onchange=search
const state=p=>p.confirmed?'Published':p.draft?'Draft':'Illustrative'
function overview(){
 const box=$('#metrics'),rows=data.rows,products=data.config.categories
 box.replaceChildren()
 for(const [name,num,to,k] of [['Total enquiries',rows.length,'enquiries','mail'],['New enquiries',rows.filter(r=>r.status==='New').length,'enquiries','new'],['Products',products.length,'products','box'],['Published',products.filter(p=>p.confirmed).length,'products','check']]){
 const a=link(box,name,to,'metric');icon(a,k);add(a,'b',String(num));a.onclick=()=>{filterNew=k==='new'}
 }
 enquiryTable($('#recent'),rows.slice(0,5),true)
 const list=$('#catalogue');list.replaceChildren()
 products.slice(0,4).forEach((p,i)=>{const b=button(list,'',()=>preview(i),'productRow');photo(b,p);const n=add(b,'div',p.name);badge(n,state(p))})
 if(!products.length)empty(list,'No products yet','Add a product in Products.')
}
const attrs={name:'Product name',alt:'Image description',description:'Description',hs:'HS code',origin:'Origin',grade:'Grade',specs:'Specifications',packaging:'Packaging',minimum:'Minimum order',availability:'Availability'}
async function settings(changes,message){await api('settings',{social:'',...data.config,...changes});await reload(message)}
async function replace(i,p){
 const categories=data.config.categories.slice()
 if(!p)categories.splice(i,1);else categories[i]=p
 await settings({categories},p?'Product saved.':'Product removed.')
}
function preview(i){
 const p=data.config.categories[i];show(p.name);photo(content,p,'preview');badge(content,state(p));add(content,'p',p.description)
 info(content,Object.fromEntries(Object.entries(attrs).slice(3).map(([k,label])=>[label,p[k]||'To be confirmed'])))
 button(content,'Edit product',()=>editor(i),'gold')
}
async function upload(file){
 if(!file.size||file.size>8388608)throw Error('Choose an image up to 8 MB.')
 const b=new Uint8Array(await file.slice(0,12).arrayBuffer())
 const sig=String.fromCharCode(...b)
 if(!(file.type==='image/jpeg'&&b[0]===255&&b[1]===216&&b[2]===255||file.type==='image/png'&&sig.startsWith('\x89PNG\r\n\x1a\n')||file.type==='image/webp'&&sig.startsWith('RIFF')&&sig.endsWith('WEBP')))throw Error('Choose a valid PNG, JPEG or WebP image.')
 const img=await createImageBitmap(file)
 try{
 if(img.width*img.height>32000000)throw Error('Choose an image below 32 megapixels.')
 const scale=Math.min(1,1200/Math.max(img.width,img.height)),canvas=document.createElement('canvas')
 const width=canvas.width=Math.max(1,Math.round(img.width*scale)),height=canvas.height=Math.max(1,Math.round(img.height*scale))
 const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.drawImage(img,0,0,width,height)
 const bytes=ctx.getImageData(0,0,width,height).data,triples=new Uint8Array(width*height*3)
 for(let i=0,j=0;i<bytes.length;i+=4){triples[j++]=bytes[i];triples[j++]=bytes[i+1];triples[j++]=bytes[i+2]}
 let raw=''
 for(let i=0;i<triples.length;i+=16384)raw+=String.fromCharCode(...triples.subarray(i,i+16384))
 return (await api('upload',{width,height,rgb:btoa(raw)})).name
 }finally{img.close()}
}
function editor(i){
 const p=data.config.categories[i]||{}
 show(p.name?'Edit product':'Add product')
 const f=add(content,'form'),image=photo(f,{image:p.image||'logo.png'},'preview')
 image.hidden=!p.image
 const file=field(f,'file','Upload product image · JPEG, PNG or WebP up to 8 MB');file.type='file';file.accept='image/jpeg,image/png,image/webp'
 const sel=field(f,'image','Or choose a catalogue image','','select')
 sel.add(new Option('Choose an image',''));options(sel,[...new Set([...data.images,...data.config.categories.map(x=>x.image)])]);sel.value=p.image||''
 const grid=add(f,'div','','fields'),fields={}
 for(const [k,title] of Object.entries(attrs)){fields[k]=field(grid,k,title,p[k],['description','specs'].includes(k)?'textarea':'input')}
 fields.name.required=true
 const save=add(f,'button',p.confirmed?'Update published product':'Save product','gold')
 sel.onchange=()=>{file.value='';image.hidden=!sel.value;if(sel.value)image.src='/'+sel.value}
 file.onchange=async()=>{
 if(!file.files.length)return
 file.disabled=true
 $('#error').textContent='';save.disabled=sel.disabled=true
 try{const name=await upload(file.files[0]);sel.add(new Option('Uploaded image',name));sel.value=name;image.hidden=false;image.src='/'+name}
 catch(e){file.value='';report(e)}finally{file.disabled=save.disabled=sel.disabled=false}
 }
 f.onsubmit=async e=>{e.preventDefault();if(!sel.value)return report(Error('Select or upload an image.'))
 const product={image:sel.value,confirmed:!!p.confirmed,draft:!p.confirmed&&(!!p.draft||!p.name||sel.value.startsWith('photo-'))}
 for(const [key,n] of Object.entries(fields))product[key]=n.value.trim()
 save.disabled=true;try{await replace(i,product)}catch(e){report(e)}finally{save.disabled=false}}
}
$('#add').onclick=()=>editor(data.config.categories.length)
function products(){
 const list=$('#list'),items=data.config.categories
 if(!items.length)return empty(list,'No products','Add your first product above.')
 table(list,['Product','Origin','Visibility','Actions'],items,(c,p,i)=>{
 const row=add(c[0],'div','','productRow');photo(row,p);add(row,'div',p.name)
 c[1].textContent=p.origin||'—';badge(c[2],state(p))
 button(c[3],'Preview',()=>preview(i));button(c[3],'Edit',()=>editor(i))
 const label=p.confirmed?'Unpublish':'Publish'
 button(c[3],label,async()=>{if(confirm(label+' “'+p.name+'” in this catalogue? This does not deploy the website.'))await replace(i,{...p,confirmed:!p.confirmed,draft:p.confirmed})},'secondary')
 button(c[3],'Delete',async()=>{if(confirm('Delete “'+p.name+'” from the catalogue?'))await replace(i,null)},'danger')
 })
}
$('#contacts').onsubmit=async e=>{
 e.preventDefault()
 const values=Object.fromEntries(new FormData(e.target));for(const k in values)values[k]=values[k].trim()
 try{await settings(values,'Contact settings saved.')}catch(e){report(e)}
}
$('#security').onclick=()=>{
 show(data.hasPassword?'Change admin password':'Create admin password')
 add(content,'p','Generate a fresh single-use code with node access.mjs in your project folder. Choose a unique password of 15–128 characters. Saving signs you out.')
 const f=add(content,'form')
 const inputs=['Fresh access code','New password','Confirm new password'].map((title,i)=>{const el=field(f,'secret'+i,title);el.type='password';el.required=true;el.autocomplete=i?'new-password':'one-time-code';el.maxLength=128;if(i)el.minLength=15;return el})
 const submit=add(f,'button','Save password','gold')
 f.onsubmit=async e=>{e.preventDefault();const [code,password,repeat]=inputs.map(n=>n.value)
 if(password!==repeat||password.trim().length<15)return report(Error('Check password length and make sure both entries match.'))
 submit.disabled=true;try{await api('password',{code:code.trim(),password});f.reset();location.replace('/admin')}catch(err){report(err)}finally{submit.disabled=false}}
}
function menu(on){$('#navigation').classList.toggle('open',on);$('#menu').setAttribute('aria-expanded',on)}
$('#menu').onclick=()=>menu(!$('#navigation').classList.contains('open'))
$('#navigation').onclick=()=>menu(false)
function render(){
 const current=all('nav a').find(a=>a.hash===location.hash)||$('nav a')
 section=current.hash.slice(1);$('h1').textContent=current.textContent
 all('nav a').forEach(a=>a===current?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))
 all('main section').forEach(n=>n.hidden=n.id!==section)
 if(section==='overview')overview()
 if(section==='enquiries'){if(filterNew){$('#filter').value='New';$('#search').value='';filterNew=false}search()}
 if(section==='products')products()
 if(section==='contact')for(const k of ['email','whatsapp','social'])$('#contacts').elements[k].value=data.config[k]||''
}
async function reload(msg=''){
 data=await api('data');clearTimeout(expiry);expiry=setTimeout(()=>location.replace('/admin'),data.remainingMs+150)
 if(modal.open)modal.close()
 if($('#filter').options.length===1)options($('#filter'),data.statuses)
 notice.textContent=msg;render()
}
window.onhashchange=()=>{notice.textContent='';if(data)render();window.scrollTo(0,0)}
$('#refresh').onclick=()=>reload('Updated just now.').catch(report)
$('#logout').onclick=async()=>{try{await api('logout',{});location.replace('/admin')}catch(e){report(e)}}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
reload().catch(report)
