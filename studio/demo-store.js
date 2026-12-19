const scenarios={
 percent:{price:120,offer:'30% off with code STUDIO30.'},
 amount:{price:120,offer:'£20 off with code STUDIO20.'},
 minimum:{price:120,offer:'25% off £150+.'},
 markdown:{price:90,old:120,offer:'Extra 20% off with code EXTRA20.'},
 multi:{price:120,offer:'Buy one, get one free.'},
 shipping:{price:120,offer:'Free shipping on orders over £100.',delivery:'Standard delivery: £5.00.'},
 manual:{price:120,offer:'Special offer with discount code STUDIO.'},
 newcustomer:{price:120,offer:'20% off with code WELCOME20. New customers only.'}
};
function renderScenario(key){
 const s=scenarios[key]||scenarios.percent;
 document.querySelector('.current-price').textContent='£'+s.price.toFixed(2);
 document.querySelector('.old-price').hidden=!s.old;document.querySelector('.old-price').textContent=s.old?'£'+s.old.toFixed(2):'';
 document.querySelector('.offer').textContent=s.offer;
 document.querySelector('.delivery').hidden=!s.delivery;document.querySelector('.delivery').textContent=s.delivery||'';
}
renderScenario(new URLSearchParams(location.search).get('scenario')||'percent');

const originalBags={moto:{file:'bag-moto-hair-on.webp',name:'Moto slouch satchel'},onyx:{file:'bag-moto-hair-on.webp',name:'Onyx hair-on tote'},fold:{file:'bag-moto-hair-on.webp',name:'Fold shoulder bag'},drape:{file:'bag-moto-hair-on.webp',name:'Drape satchel'}};
function renderBag(bag){const b=originalBags[bag]||originalBags.moto;const img=document.querySelector('.product-photo');img.src=b.file;img.alt='Original slouchy black leather '+b.name;document.querySelector('h1').textContent=b.name;document.title='Sample shop — '+b.name}
renderBag(new URLSearchParams(location.search).get('bag'));
