// A phone with a pretend keyboard that opens a published address with the real map. Used by demo.js.
const {chromium}=require('playwright');
exports.open=async o=>{const {th='dark',w=411,h=855,kb=Math.round(h*.385),url,dsf=2,dk=0,rm=0,ls={}}=o||{};
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--no-sandbox']});
const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:dsf,isMobile:!dk,hasTouch:!dk,colorScheme:th,reducedMotion:rm?'reduce':'no-preference',userAgent:dk?undefined:'Mozilla/5.0 (Linux; Android 17; SM-S938B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36'});
await c.addInitScript(({t,ls})=>{try{localStorage.setItem('stafly_theme',t);Object.keys(ls).forEach(k=>localStorage.setItem(k,ls[k]));}catch(_){}},{t:th,ls});
if(!dk&&kb)await c.addInitScript(({kb,shrink})=>{var K=0,VV=new EventTarget(),T=0,on=e=>e&&e.tagName==='INPUT'&&!/file|checkbox|radio/.test(e.type)||e&&e.tagName==='TEXTAREA';
 Object.defineProperties(VV,{width:{get:()=>innerWidth},height:{get:()=>innerHeight-K},offsetTop:{get:()=>0},offsetLeft:{get:()=>0},pageTop:{get:()=>scrollY},pageLeft:{get:()=>0},scale:{get:()=>1}});
 Object.defineProperty(window,'visualViewport',{value:VV,configurable:true});
 window.__kbs=[];window.__kb=function(n){if(n===K)return;K=n;window.__kbs.push([Math.round(performance.now()),n]);var d=document.getElementById('__kb');if(!d&&document.body){d=document.createElement('div');d.id='__kb';d.style.cssText='position:fixed;left:0;right:0;bottom:0;height:'+kb+'px;z-index:2147483600;pointer-events:none;transform:translateY(110%);transition:transform .285s cubic-bezier(.2,0,0,1);background:rgba(31,31,35,.99);display:grid;grid-template-rows:repeat(5,1fr);gap:7px;padding:10px 6px 30px;box-sizing:border-box';
   if(document.body.classList.contains('m-light'))d.style.background='rgba(232,232,236,.99)';var k=document.body.classList.contains('m-light')?'#fff':'#3A3A40',tx=document.body.classList.contains('m-light')?'#222':'#eee';
   d.innerHTML=['1234567890','qwertyuiop','asdfghjkl','zxcvbnm','  .'].map(r=>'<div style="display:flex;gap:5px;justify-content:center">'+[...r].map(x=>'<i style="flex:'+(r==='  .'&&x===' '?4:1)+';max-width:'+(r==='  .'?'none':'10%')+';background:'+k+';color:'+tx+';border-radius:6px;display:grid;place-items:center;font:400 18px sans-serif">'+x+'</i>').join('')+'</div>').join('');document.body.appendChild(d);void d.offsetWidth;}
   if(d)d.style.transform=n?'none':'translateY(110%)';VV.dispatchEvent(new Event('resize'));};
 document.addEventListener('focusin',e=>{if(!on(e.target))return;clearTimeout(T);T=setTimeout(()=>{if(on(document.activeElement)&&(!navigator.userActivation||navigator.userActivation.isActive||K))window.__kb(kb);},K?0:190);},true);
 document.addEventListener('focusout',()=>{clearTimeout(T);T=setTimeout(()=>{if(!on(document.activeElement))window.__kb(0);},60);},true);
 document.addEventListener('pointerup',e=>{if(on(e.target)&&e.target===document.activeElement&&!K)setTimeout(()=>window.__kb(kb),190);},true);
},{kb});
const p=await c.newPage(),errs=[],bad=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url().slice(0,120));});p.on('requestfailed',r=>{const f=r.failure();if(!f||!/ABORTED/.test(f.errorText))bad.push((f&&f.errorText)+' '+r.url().slice(0,120));});
await p.goto(url,{waitUntil:'domcontentloaded'});
return {b,c,p,errs,bad,wait:n=>p.waitForTimeout(n),tap:s=>dk?p.click(s,{timeout:15000}):p.tap(s,{timeout:15000}),shot:n=>p.screenshot({path:n,type:'jpeg',quality:88})};};
