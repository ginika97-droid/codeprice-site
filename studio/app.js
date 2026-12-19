'use strict';
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const state={theme:document.documentElement.dataset.cpTheme==='c'?'c':'e',accent:'cobalt',bag:'moto',cursor:'magnetic'};
let modeTransitionTimer=0;
function setStudioMode(theme,animate=true){
 if(theme!=='e'&&theme!=='c')return;
 clearTimeout(modeTransitionTimer);
 if(animate&&!reducedMotion()){document.body.classList.add('mode-transition');getComputedStyle(document.body).backgroundColor;modeTransitionTimer=setTimeout(()=>document.body.classList.remove('mode-transition'),390)}
 state.theme=theme;document.body.dataset.theme=theme;document.documentElement.dataset.cpTheme=theme;
 document.querySelector('meta[name=theme-color]')?.setAttribute('content',theme==='c'?'#000000':'#ffffff');
 if(animate)try{localStorage.setItem('codeprice-display-mode',theme)}catch(_){}
 const toggle=document.getElementById('modeToggle');if(toggle){const next=theme==='c'?'light':'dark';toggle.setAttribute('aria-label','Switch to '+next+' mode');toggle.title='Switch to '+next+' mode';toggle.querySelector('.mode-icon').textContent=theme==='c'?'☼':'☾';toggle.querySelector('.mode-label').textContent=theme==='c'?'Light':'Dark'}
}
// Wait for the actual scan, paper photograph and fonts to finish before revealing the receipt.
window.addEventListener('message',event=>{
 const popup=document.getElementById('demoPopup');
 if(!popup||event.origin!==location.origin||event.source!==popup.contentWindow||event.data?.type!=='codeprice-receipt-ready'||event.data?.token!==popup.dataset.scanToken)return;
 popup.dispatchEvent(new Event('receipt-ready'));
});
function setupRealDemo(){
 const store=document.getElementById('demoStore'),popup=document.getElementById('demoPopup'),placeholder=document.getElementById('demoPlaceholder'),button=document.getElementById('openDemoExtension'),select=document.getElementById('demoScenario');
 if(!store)return;
 const action=document.getElementById('openDemoExtension2'),title=placeholder.querySelector('h3'),description=placeholder.querySelector('p');
 let current='percent',timeout=null;
 const show=()=>{
  clearTimeout(timeout);popup.hidden=true;placeholder.hidden=false;placeholder.classList.add('is-scanning');button.disabled=true;action.disabled=true;
  button.textContent='Scanning…';title.textContent='Scanning the page…';description.textContent='Reading the product price and advertised offer.';
  const token=String(Date.now())+'-'+Math.random().toString(36).slice(2);popup.dataset.scanToken=token;
  popup.src='studio/demo-extension/index.html?scenario='+current+'&token='+encodeURIComponent(token)+'&v=11';
  timeout=setTimeout(()=>{if(popup.dataset.scanToken!==token)return;popup.removeAttribute('src');placeholder.classList.remove('is-scanning');button.disabled=false;action.disabled=false;button.textContent='Try CodePrice again';title.textContent='Receipt couldn’t load.';description.textContent='Try again to scan the example product.'},10000);
 };
 popup.addEventListener('receipt-ready',()=>{
  clearTimeout(timeout);placeholder.classList.remove('is-scanning');placeholder.hidden=true;popup.hidden=false;button.disabled=false;action.disabled=false;button.setAttribute('aria-pressed','true');button.textContent='Re-scan with CodePrice';
  try{popup.contentWindow.applyDemoAccent?.()}catch(_){}
 });
 const close=()=>{
  clearTimeout(timeout);popup.dataset.scanToken='';popup.hidden=true;popup.removeAttribute('src');placeholder.classList.remove('is-scanning');placeholder.hidden=false;button.disabled=false;action.disabled=false;button.setAttribute('aria-pressed','false');
  button.innerHTML='<span class="demo-receipt-icon" aria-hidden="true">▤</span> Open CodePrice';title.textContent='Click CodePrice.';description.textContent='CodePrice will automatically detect the advertised offer and show your estimate, code and eligibility conditions.';
 };
 button.addEventListener('click',show);action.addEventListener('click',show);
 select.addEventListener('change',()=>{current=select.value;close();if(typeof store.contentWindow.renderScenario==='function')store.contentWindow.renderScenario(current);else store.src='studio/demo-store.html?scenario='+current+'&bag='+state.bag+'&v=11'});
}

let disposeOrbit=()=>{};
function setupMagneticCursor(cursor){
 const controller=new AbortController(),signal=controller.signal,frameDocs=new Map();
 let visible=false,x=0,y=0,raf=0,tx=0,ty=0;
 const root=document.documentElement;
 const place=()=>{cursor.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)'};
 const tick=()=>{raf=0;if(!visible)return;x+=(tx-x)*.62;y+=(ty-y)*.62;place();if(Math.abs(tx-x)+Math.abs(ty-y)>.25)raf=requestAnimationFrame(tick)};
 const toggleNative=active=>{root.classList.toggle('cp-magnetic-active',active);for(const doc of frameDocs.values())doc.documentElement?.classList.toggle('cp-magnetic-active',active)};
 const hide=()=>{visible=false;cursor.hidden=true;cursor.classList.remove('magnetic-over','magnetic-pressed');toggleNative(false);if(raf)cancelAnimationFrame(raf);raf=0};
 const handleMove=(e,frame=null)=>{
  if(e.pointerType!=='mouse')return;
  const target=e.target?.closest?e.target:null;
  const clickable=target?.closest('a,button,summary,[role="button"],[role="link"],select,label');
  const editing=target?.closest('input:not([type="button"]):not([type="checkbox"]):not([type="radio"]),textarea,[contenteditable="true"]');
  const modal=document.querySelector('dialog[open]');
  const parent=modal||document.body;if(cursor.parentNode!==parent)parent.appendChild(cursor);
  if(frame){const r=frame.getBoundingClientRect();tx=r.left+frame.clientLeft+e.clientX;ty=r.top+frame.clientTop+e.clientY}else{tx=e.clientX;ty=e.clientY}
  cursor.classList.toggle('magnetic-over',!!clickable&&!editing);
  // Keep the dot at the real hotspot on buttons; easing is limited to movement over non-controls.
  if(!visible||clickable||editing){x=tx;y=ty;place();if(raf)cancelAnimationFrame(raf);raf=0}
  if(!visible){visible=true;cursor.hidden=false;toggleNative(true)}
  if(!raf)raf=requestAnimationFrame(tick);
 };
 const release=()=>cursor.classList.remove('magnetic-pressed');
 const trackExit=e=>{if(!e.relatedTarget&&(e.clientX<=0||e.clientY<=0||e.clientX>=window.innerWidth-1||e.clientY>=window.innerHeight-1))hide()};
 const inputDown=e=>{if(e.pointerType==='mouse'&&visible)cursor.classList.add('magnetic-pressed')};
 document.addEventListener('pointermove',e=>handleMove(e),{signal,capture:true});
 document.addEventListener('pointerover',e=>handleMove(e),{signal,capture:true});
 document.addEventListener('pointerout',trackExit,{signal,capture:true});
 document.addEventListener('pointerdown',inputDown,{signal,capture:true});
 document.addEventListener('pointerup',release,{signal,capture:true});
 document.addEventListener('pointercancel',release,{signal,capture:true});
 document.addEventListener('keydown',e=>{if(e.key==='Tab')hide()},{signal});
 window.addEventListener('blur',()=>{requestAnimationFrame(()=>{if(!document.hasFocus())hide()})},{signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()},{signal});
 const frameStyle='@media(hover:hover) and (pointer:fine) and (min-width:941px) and (prefers-reduced-motion:no-preference){html.cp-magnetic-active,html.cp-magnetic-active *{cursor:none!important}html.cp-magnetic-active :is(input:not([type=button]):not([type=checkbox]):not([type=radio]),textarea,[contenteditable=true]){cursor:text!important}html.cp-magnetic-active select{cursor:default!important}html.cp-magnetic-active button:disabled{cursor:wait!important}}';
 const bindFrame=frame=>{
  let doc;try{doc=frame.contentDocument}catch(_){return}
  if(!doc||!doc.documentElement||frameDocs.get(frame)===doc)return;
  frameDocs.set(frame,doc);
  const css=doc.createElement('style');css.dataset.cpMagnetic='true';css.textContent=frameStyle;(doc.head||doc.documentElement).appendChild(css);
  doc.documentElement.classList.toggle('cp-magnetic-active',visible);
  doc.addEventListener('pointermove',e=>handleMove(e,frame),{signal,capture:true});
  doc.addEventListener('pointerover',e=>handleMove(e,frame),{signal,capture:true});
  doc.addEventListener('pointerdown',inputDown,{signal,capture:true});
  doc.addEventListener('pointerup',release,{signal,capture:true});
  doc.addEventListener('pointercancel',release,{signal,capture:true});
  doc.addEventListener('keydown',e=>{if(e.key==='Tab')hide()},{signal});
 };
 for(const frame of document.querySelectorAll('#demoStore,#demoPopup')){frame.addEventListener('load',()=>bindFrame(frame),{signal});bindFrame(frame)}
 document.getElementById('install')?.addEventListener('close',()=>{document.body.appendChild(cursor)},{signal});
 disposeOrbit=()=>{hide();controller.abort();for(const doc of frameDocs.values()){doc.documentElement?.classList.remove('cp-magnetic-active');doc.querySelector('style[data-cp-magnetic]')?.remove()}frameDocs.clear();document.body.appendChild(cursor)};
}
// Motion is additive and never hides essential page content if an observer is unavailable.
let disposeStudioMotion=()=>{};
function setupStudioMotion(){
 disposeStudioMotion();
 const stage=document.getElementById('motion-stage');
 if(!stage||reducedMotion())return;
 const controller=new AbortController(),signal=controller.signal;
 let observer=null,priceObserver=null,priceTimer=0;
 const headline=stage.querySelector('.cinema-content h1'),copy=stage.querySelector('.hero-copy'),actions=stage.querySelector('.hero-actions');
 [headline,copy,actions].forEach((el,i)=>{if(el){el.style.setProperty('--reveal-delay',i*80+'ms');el.classList.add('editorial-reveal')}});
 const reveals=[...document.querySelectorAll('.demo-heading,.section-intro,.step,.offer-section>div,.faq>div')];
 reveals.forEach((el,i)=>el.style.setProperty('--reveal-delay',el.classList.contains('step')?(i%3)*75+'ms':'0ms'));
 if('IntersectionObserver' in window){
  observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('editorial-reveal');observer.unobserve(entry.target)}},{threshold:.12,rootMargin:'0px 0px -20px 0px'});
  reveals.forEach(el=>observer.observe(el));
 }
 const card=stage.querySelector('.cinema-price'),label=card?.querySelector('#heroPriceLabel');
 const fullPrice=()=>{
  if(!card||!label)return;card.classList.remove('price-before','price-animating');label.textContent='EXAMPLE PRICE AFTER DISCOUNT';
 };
 if(card&&label){
  card.classList.add('price-before');label.textContent='EXAMPLE ITEM PRICE';
  const roll=()=>{clearTimeout(priceTimer);priceTimer=setTimeout(()=>{card.classList.add('price-animating');card.classList.remove('price-before');label.textContent='EXAMPLE PRICE AFTER DISCOUNT'},400)};
  if('IntersectionObserver' in window){
   priceObserver=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){priceObserver.disconnect();roll()}},{threshold:.25});
   priceObserver.observe(card);
  }else roll();
 }
 // A small spring-like hover follows the pointer over the product without distorting the leather.
 const photo=stage.querySelector('.cinema-backdrop');
 const reset=()=>{if(state.cursor==='orbit')return;stage.style.setProperty('--motion-x','0px');stage.style.setProperty('--motion-y','0px');stage.style.setProperty('--bag-zoom','1.015')};
 if(matchMedia('(hover:hover) and (pointer:fine) and (min-width:941px)').matches){
  stage.addEventListener('pointermove',e=>{
   if(e.pointerType!=='mouse'||state.cursor==='orbit'||reducedMotion())return;
   const r=photo.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom||e.target.closest('a,button,.cinema-price,h1,p')){reset();return}
   const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
   stage.style.setProperty('--motion-x',(x*18).toFixed(2)+'px');
   stage.style.setProperty('--motion-y',(y*13).toFixed(2)+'px');
   stage.style.setProperty('--bag-zoom','1.032');
  },{signal});
  stage.addEventListener('pointerleave',reset,{signal});
  window.addEventListener('scroll',reset,{signal,passive:true});
 }
 const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
 motionPreference.addEventListener('change',()=>{if(motionPreference.matches){clearTimeout(priceTimer);priceObserver?.disconnect();observer?.disconnect();fullPrice();reset()}},{signal});
 disposeStudioMotion=()=>{controller.abort();clearTimeout(priceTimer);observer?.disconnect();priceObserver?.disconnect();fullPrice();reset()};
}

setStudioMode(state.theme,false);setupRealDemo();setupStudioMotion();
const pointerPref=matchMedia('(hover:hover) and (pointer:fine) and (min-width:941px) and (prefers-reduced-motion:no-preference)');
function syncCursor(){disposeOrbit();if(pointerPref.matches)setupMagneticCursor(document.getElementById('studioCursor'))}
syncCursor();pointerPref.addEventListener('change',syncCursor);
document.addEventListener('click',e=>{if(e.target.closest('#modeToggle')){setStudioMode(state.theme==='e'?'c':'e');return}const sc=e.target.closest('[data-scroll]');if(sc){e.preventDefault();const section=document.getElementById(sc.dataset.scroll);section?.scrollIntoView({behavior:reducedMotion()?'instant':'smooth',block:'start'});history.replaceState(null,'','#'+sc.dataset.scroll);if(sc.dataset.scroll==='demo')document.getElementById('openDemoExtension')?.focus({preventScroll:true})}if(e.target.closest('[data-top]')){e.preventDefault();window.scrollTo({top:0,behavior:reducedMotion()?'instant':'smooth'});history.replaceState(null,'',location.pathname+location.search)}});
