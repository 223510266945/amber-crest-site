(()=>{
const svg=(parent,tag,attrs,text)=>{
 const n=document.createElementNS('http://www.w3.org/2000/svg',tag)
 for(const [key,value] of Object.entries(attrs))n.setAttribute(key,value)
 if(text)n.textContent=text
 parent.append(n);return n
}
const point=p=>[(180+p.lon)*3,(85-p.lat)*3].map(v=>+v.toFixed(4))
function curves(a,b,curve=40){
  const [x,y]=point(a),[u,v]=point(b);
  const dx=u-x,dy=v-y,dist=Math.hypot(dx,dy);
  const lift=Math.min(90,dist*Math.min(0.18,Math.abs(curve)*0.0045));
  const cx=(x+u)/2,cy=Math.max(12,Math.min(438,(y+v)/2-lift));
  return [`M ${x.toFixed(2)} ${y.toFixed(2)} Q ${cx.toFixed(2)} ${cy.toFixed(2)} ${u.toFixed(2)} ${v.toFixed(2)}`];
}
let selected=-1,allRoutes=[]
function draw(routes,idx=selected){
 allRoutes=routes
 const seenRoutes=new Set();const active=routes.map((r,i)=>i).filter(i=>{const r=routes[i];if(!r||r.enabled===false)return false;const k=(r.label||r.to?.name||"")+"|"+(r.to?.code||"");if(seenRoutes.has(k))return false;seenRoutes.add(k);return true;})
 selected=active.includes(idx)?idx:active[0]??-1
 for(const root of document.querySelectorAll('#routes,[data-copy="routes"]')){
 const part=id=>root.querySelector('#'+id+',[data-original="'+id+'"]')
 const map=part('map'),lines=part('lines'),ports=part('ports'),link=part('portLink'),caption=part('routeText')
 const t=config.design.theme,z=(t.mapZoom||100)/100
 map.setAttribute('viewBox',[(1080-1080/z)*(t.mapX??50)/100,(450-450/z)*(t.mapY??50)/100,1080/z,450/z].join(' '))
 if(t.ocean)map.style.backgroundColor=t.ocean
 if(t.land){
 map.querySelector('image').style.visibility='hidden'
 if(!map.querySelector('foreignObject')){
 const fo=svg(map,'foreignObject',{width:1080,height:450}),land=document.createElement('div')
 land.style.cssText='width:100%;height:100%;mask:url(/land.svg) center/contain no-repeat'
 land.style.backgroundColor=t.land;fo.append(land);map.insertBefore(fo,lines)
 }}
 lines.replaceChildren();ports.replaceChildren();link.hidden=selected<0;map.classList.add('tradeMap')
 caption.textContent=''
 if(selected<0)continue
 const picked=routes[selected]
 const heading=root.querySelector('h2'),intro=root.querySelector('p')
 if(heading?.firstChild?.nodeType===3&&intro){
 heading.dataset.base??=heading.firstChild.data;intro.dataset.base??=intro.textContent
 const country=picked.from.country||picked.from.name
 if(heading.dataset.base==='From India to ')heading.firstChild.data='From '+country+' to '
 if(intro.dataset.base.startsWith('Explore illustrative routes from India.'))intro.textContent=intro.dataset.base.replace('from India.',()=> 'from '+country+'.')
 }
 const label=p=>p.name+(p.country&&p.country!==p.name?', '+p.country:'')
 caption.textContent=label(picked.from)+' to '+label(picked.to)+'. '+picked.note
 link.onclick=e=>{e.preventDefault();form.elements.destination.value=picked.to.country;prefill('port',picked.to.name)}
 for(const i of active){
 const r=routes[i],b=document.createElement('button')
 b.textContent=r.label||r.to.name
 b.title=r.from.name+' to '+r.to.name;b.dataset.route=i;b.setAttribute('aria-pressed',i===selected);b.onclick=()=>{draw(routes,i);part('ports').querySelector('[data-route="'+i+'"]')?.focus({preventScroll:true})};ports.append(b)
 }
 for(const i of [...active.filter(j=>j!==selected),selected]){
 const r=routes[i],on=i===selected,g=svg(lines,'g',{'data-route':i,opacity:on?1:.6})
 g.onclick=()=>draw(routes,i)
 svg(g,'title',{},r.from.name+' to '+r.to.name)
 const anim=true
 const speed=r.speed*(t.speed||1)
 for(const d of curves(r.from,r.to,r.curve)){
 const path=svg(g,'path',{d,stroke:r.color,fill:'none','stroke-width':r.thickness,'stroke-linecap':'round','stroke-dasharray':'7 6'})
 if(r.glow)path.style.filter='drop-shadow(0 0 '+r.glow+'px '+r.color+')'
 path.style.animationDuration=12/speed+'s';path.style.animationDirection=r.direction==='Reverse'?'reverse':'normal'
 svg(g,'path',{d,stroke:'transparent','stroke-width':14,fill:'none'})
 if(!anim){path.style.animation="none";continue}
 for(const reverse of r.direction==='Both'?[false,true]:[r.direction==='Reverse']){
 const particle=svg(g,'circle',{r:r.particle||r.thickness*.55+2,fill:r.particleColor||(on?'#fff5d6':r.color),'pointer-events':'none',class:'traveller'})
 if(r.glow)particle.style.filter='drop-shadow(0 0 '+r.glow+'px '+r.color+')'
 svg(particle,'animateMotion',{path:d,dur:6/speed+'s',repeatCount:'indefinite',keyPoints:reverse?'1;0':'0;1',keyTimes:'0;1',calcMode:'linear'})
 }
 }
 for(const [p,start] of [[r.from,true],[r.to,false]]){
 const [x,y]=point(p)
 svg(g,'circle',{cx:x,cy:y,r:r.marker||(start?8:6),fill:start?'#081525':r.markerColor||r.color,stroke:start?r.markerColor||r.color:'#fff','stroke-width':start?3:1})
 svg(g,'circle',{cx:x,cy:y,r:13,fill:'transparent'})
 if(start&&on)svg(g,'text',{x:x>540?x-14:x+14,y:y<35?y+27:y-16,'text-anchor':x>540?'end':'start','font-size':20,fill:'#fff','paint-order':'stroke',stroke:'#081525','stroke-width':3,'pointer-events':'none'},p.name.length>19?p.name.slice(0,18)+'…':p.name)
 }
 }
 }
 sync()
}
function sync(){
 const stop=matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('paused')
 document.querySelectorAll('.tradeMap').forEach(n=>{if(stop)n.pauseAnimations?.();else n.unpauseAnimations?.()})
}
window.drawRoutes=draw
window.selectRoute=i=>draw(allRoutes,i)
new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']})
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',sync)
})()

window.applyPhoto=(n,e)=>{
 const clamp=(key,fallback,max=100)=>e[key]==null?fallback:Math.max(0,Math.min(max,Number(e[key])||0))
 const pos=clamp('x',50)+'% '+clamp('y',50)+'%'
 const mobile=matchMedia('(max-width:700px)').matches
 const focal=mobile&&(e.mx!=null||e.my!=null)?clamp('mx',clamp('x',50))+'% '+clamp('my',clamp('y',50))+'%':pos
 n._placement=e
 const set=(k,v)=>n.style.setProperty(k,v,'important')
 set('object-position',e.x!=null||e.y!=null||mobile&&focal!==pos?'var(--device-focus, '+focal+')':'')
 set('transform-origin',e.zoom||e.x!=null||e.y!=null||mobile&&focal!==pos?'var(--device-focus, '+focal+')':'')
 set('scale',e.zoom?Math.max(1,clamp('zoom',100,250)/100):'')
 set('object-fit',e.fit==='Contain'?'contain':'')
 set('opacity',e.opacity==null?'':clamp('opacity',100)/100)
 set('filter',e.shade?'brightness('+(100-clamp('shade',0,90))+'%)':'')
 const box=n.parentElement
 if(box.matches('.sea'))set('height',+e.photoHeight?clamp('photoHeight',0,900)+'px':'')
 if(box.matches('figure'))box.style.height=+e.photoHeight?'min('+clamp('photoHeight',0,900)+'px,110vw)':''
 if(box.matches('figure,.sea')){
 box.hidden=e.photoHidden===true
 set('width',e.width?Math.max(10,clamp('width',100))+'%':'')
 set('margin-inline',e.alignPhoto==='Left'?'0 auto':e.alignPhoto==='Right'?'auto 0':'auto')
 }
}

matchMedia('(max-width:700px)').addEventListener('change',()=>document.querySelectorAll('img,video').forEach(n=>{if(n._placement)applyPhoto(n,n._placement)}))
// AMBIENT_SEA_SHIPS
;(function addAmbientShips(){
  const ns = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, String(v));
    if (parent) parent.appendChild(n);
    return n;
  };
  function ensureGlow(svgEl) {
    let defs = svgEl.querySelector('defs');
    if (!defs) defs = el('defs', {}, svgEl);
    if (defs.querySelector('#ship-glow')) return;
    const f = el('filter', { id: 'ship-glow', x: '-60%', y: '-60%', width: '220%', height: '220%' }, defs);
    el('feDropShadow', {
      dx: 0, dy: 0, stdDeviation: 2.3,
      'flood-color': '#f5d076', 'flood-opacity': '0.55'
    }, f);
  }
  function drawContainerShip(parent, scale) {
    const s = el('g', { transform: `scale(${scale})`, filter: 'url(#ship-glow)' }, parent);
    // Crisp white & champagne V-wake
    el('path', {
      d: 'M -17 -2.6 L -34 -8 M -17 2.6 L -34 8',
      stroke: 'rgba(255,255,255,0.65)',
      'stroke-width': '1.25',
      'stroke-linecap': 'round',
      fill: 'none'
    }, s);
    el('path', {
      d: 'M -18 0 L -29 0',
      stroke: 'rgba(245,208,118,0.5)',
      'stroke-width': '1.0',
      'stroke-linecap': 'round',
      fill: 'none'
    }, s);
    // Royal-gold hull with crisp white bevel rim
    el('path', {
      d: 'M 21 0 Q 15.5 -6.2 7 -6.4 L -15 -6 Q -18.5 -5.6 -19 0 Q -18.5 5.6 -15 6 L 7 6.4 Q 15.5 6.2 21 0 Z',
      fill: '#d4a348',
      stroke: '#ffffff',
      'stroke-width': '0.95'
    }, s);
    // Deep royal-navy inner deck
    el('path', {
      d: 'M 17.5 0 Q 13 -4.5 6 -4.8 L -14 -4.4 L -14 4.4 L 6 4.8 Q 13 4.5 17.5 0 Z',
      fill: '#0b192c'
    }, s);
    // Royal-gold, champagne & crisp-white container stacks
    const cols = [
      { x: -7.6, c: ['#f5d076', '#ffffff', '#c89738'] },
      { x: -2.2, c: ['#ffffff', '#e2b454', '#f8f4ea'] },
      { x:  3.2, c: ['#e2b454', '#f5d076', '#ffffff'] },
      { x:  8.6, c: ['#ffffff', '#c89738', '#f5d076'] }
    ];
    cols.forEach(col => {
      col.c.forEach((fill, row) => {
        el('rect', {
          x: col.x,
          y: -3.9 + row * 2.75,
          width: 4.8,
          height: 2.25,
          rx: 0.3,
          fill,
          stroke: '#081525',
          'stroke-width': '0.4'
        }, s);
      });
    });
    // Crisp white bridge / superstructure at stern
    el('rect', {
      x: -15.2,
      y: -4.1,
      width: 5.4,
      height: 8.2,
      rx: 0.8,
      fill: '#ffffff',
      stroke: '#0b192c',
      'stroke-width': '0.55'
    }, s);
    el('rect', {
      x: -13.9,
      y: -2.7,
      width: 2.2,
      height: 5.4,
      rx: 0.3,
      fill: '#13294b'
    }, s);
    // Glowing gold bow crest accent
    el('circle', { cx: 16, cy: 0, r: 1.4, fill: '#fff8db' }, s);
  }
  function mount() {
    const svgEl = document.querySelector('svg#map, #routes svg');
    if (!svgEl || svgEl.querySelector('.ambient-ships')) return;
    ensureGlow(svgEl);
    const layer = el('g', { class: 'ambient-ships', 'pointer-events': 'none', opacity: '1' }, svgEl);
    const lanes = [
      // Mid-Indian Ocean (south of India, well clear of Sri Lanka & Africa)
      { d: 'M 665 322 Q 715 342 758 324 Q 718 302 665 322', dur: '34s', scale: 0.92 },
      // South-East Indian Ocean (between Madagascar and Western Australia)
      { d: 'M 690 382 Q 750 404 796 382 Q 748 360 690 382', dur: '40s', scale: 0.90 },
      // South Atlantic (wide open ocean between South America and Africa)
      { d: 'M 435 345 Q 478 395 458 430 Q 418 392 435 345', dur: '42s', scale: 0.94 },
      // North Atlantic (open water between US East Coast and Europe/Africa)
      { d: 'M 335 205 Q 382 188 415 215 Q 375 232 335 205', dur: '36s', scale: 0.88 },
      // Southern / Tasman Ocean (south-west/south of Australia, well off coast)
      { d: 'M 815 442 Q 868 458 912 438 Q 865 422 815 442', dur: '44s', scale: 0.90 }
    ];
    lanes.forEach(lane => {
      const g = el('g', {}, layer);
      drawContainerShip(g, lane.scale);
      el('animateMotion', {
        path: lane.d,
        dur: lane.dur,
        repeatCount: 'indefinite',
        rotate: 'auto'
      }, g);
    });
  }
  const host = document.getElementById('routes') || document.body;
  new MutationObserver(() => mount()).observe(host, { childList: true, subtree: true });
  setTimeout(mount, 200);
  setTimeout(mount, 900);
})();
