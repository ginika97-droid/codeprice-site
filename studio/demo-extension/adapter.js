// Website demo bridge: the existing popup scans a same-origin fictional shop.
// It never reads other tabs or uses Chrome extension permissions.
const demoChrome = {
  tabs:{query:async()=>[{id:1}]},
  scripting:{executeScript:async()=>{
    const target=parent.document.getElementById('demoStore');
    if(!target?.contentWindow)throw new Error('Demo product page unavailable');
    if(typeof target.contentWindow.scanProductPage!=='function')await new Promise((resolve,reject)=>{target.addEventListener('load',resolve,{once:true});setTimeout(()=>reject(new Error('Demo product did not load')),4000)});
    return [{result:target.contentWindow.scanProductPage()}];
  }}
};
function applyDemoAccent(){
  const colours={mono:['#000000','#ffffff'],cobalt:['#2448FF','#ffffff'],lime:['#D4FF00','#000000'],cherry:['#FF3038','#000000'],butter:['#FFF0A3','#000000'],glacier:['#BCEEFF','#000000'],flame:['#FF571F','#000000']};
  const [colour,ink]=colours[parent.document.body.dataset.accent]||colours.mono;
  document.documentElement.style.setProperty('--demo-accent',colour);
  document.documentElement.style.setProperty('--demo-ink',ink);
}
applyDemoAccent();
