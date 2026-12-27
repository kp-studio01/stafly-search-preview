// The published page with the real map from the internet: which satellite pictures it asks for, whether they all come, how fast, and how it looks.
// Run: workflow input page=map. Settings: "map" in variants.json (url, runs: [name, theme, width, height, dsf, extra query]).
const {chromium}=require('playwright');const fs=require('fs');const D=JSON.parse(fs.readFileSync(__dirname+'/variants.json','utf8')).map;
const V={start:null,near:[17.2,4.5209,7.5177],core:[16.2,4.5215,7.5195],north:[15.45,4.5148,7.5232],far:[14.3,4.524,7.516],lake:[15.2,4.5275,7.5085]};
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
for(const [name,th,w,h,dsf,q,views] of D.runs){const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:dsf,isMobile:w<820,hasTouch:w<820,colorScheme:th});
await c.addInitScript(t=>{try{localStorage.setItem('stafly_theme',t);localStorage.setItem('stafly_hi','1');}catch(_){}},th);const p=await c.newPage(),errs=[],n={clear:0,everyday:0,bad:[],kb:0};p.on('pageerror',e=>errs.push(e.message));
p.on('response',async r=>{const u=r.url(),k=/wayback\.maptiles/.test(u)?'clear':/arcgisonline/.test(u)?'everyday':0;if(!k)return;n[k]++;if(r.status()!==200)n.bad.push(r.status()+' '+u.slice(-22));try{n.kb+=(await r.body()).length/1024;}catch(_){}});
p.on('requestfailed',r=>{if(/arcgis/.test(r.url())&&!/ABORTED/.test(r.failure().errorText))n.bad.push(r.failure().errorText+' '+r.url().slice(-22));});
const t0=Date.now();await p.goto(D.url+(q||''),{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>{try{return (typeof ready==='undefined'?!!(map.getLayer&&map.getLayer('bg')):ready)}catch(e){return false}},null,{timeout:45000});const t1=Date.now()-t0;await p.waitForTimeout(3500);const idle=()=>p.evaluate(()=>new Promise(r=>{let d=0;const f=()=>{if(!d){d=1;setTimeout(r,400);}};map.once('idle',f);map.triggerRepaint();setTimeout(f,12000);}));
for(const v of (views||['start'])){const a=V[v];if(a)await p.evaluate(a=>map.jumpTo({center:[a[1],a[2]],zoom:a[0],pitch:50,bearing:-18}),a);await idle();await p.waitForTimeout(500);await p.screenshot({path:'shots/map-'+name+'-'+v+'.jpg',type:'jpeg',quality:90});}
const s=await p.evaluate(()=>({theme:document.body.classList.contains('m-light')?'light':'dark',satl:map.getLayoutProperty('satl','visibility'),sat:map.getLayoutProperty('sat','visibility'),fallback:!!window.SATNO,build:document.documentElement.innerHTML.length}));
console.log(name,'map ready after',t1,'ms |',JSON.stringify(s),'| pictures',JSON.stringify({clear:n.clear,everyday:n.everyday,kb:Math.round(n.kb),bad:n.bad.slice(0,4)}),'| page errors',JSON.stringify(errs));await c.close();}
await b.close();})().catch(e=>{console.log('FAIL',e.message);process.exit(1);});
