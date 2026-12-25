// The real pages with the real server, as somebody who is not signed in. Run: workflow input page=live. Settings: "live" in variants.json (pages, themes).
// It only looks: every request that would write something is stopped and written down. Nothing of a shop but counts goes into the answer.
const{chromium}=require('playwright');const fs=require('fs');const T=JSON.parse(fs.readFileSync(__dirname+'/variants.json','utf8')).live;
(async()=>{fs.mkdirSync('shots',{recursive:true});const out=[];const say=s=>{console.log(s);out.push(s);};
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
for(const[name,url]of T.pages)for(const[th,w,h]of T.looks){const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:w>800?1:2,isMobile:w<800,hasTouch:w<800,colorScheme:th,serviceWorkers:'block'});
 await c.addInitScript(t=>{try{localStorage.setItem('stafly_theme',t);localStorage.setItem('stafly_hi','1');}catch(e){}},th);
 const p=await c.newPage(),err=[],req=[],stop=[],bad=[];p.on('pageerror',e=>err.push(e.message.slice(0,160)));
 await c.route(/kp-assistant\.onrender\.com/,r=>{const q=r.request(),u=new URL(q.url()),s=q.method()+' '+u.pathname.replace(/[0-9a-f]{12,}/g,'<id>');if(!/^(GET|HEAD|OPTIONS)$/.test(q.method())){stop.push(s);return r.abort();}req.push(s);return r.continue();});
 p.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url().replace(/\?.*/,'').replace(/[0-9a-f]{12,}/g,'<id>').slice(0,110));});
 const line=(t,v)=>say([name,th,w].join(' ')+' | '+t+': '+(typeof v==='string'?v:JSON.stringify(v)));
 try{const t0=Date.now();await p.goto(url+'?x='+Date.now(),{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof V!=='undefined'&&V.some(v=>v.sid&&v.items&&v.items.length),null,{timeout:30000});line('real shops on the page after',Math.round((Date.now()-t0)/100)/10+' s');
  await p.waitForTimeout(6000);const r0=req.filter(x=>/ \/api\//.test(x));line('questions to the server at opening',r0.length+' '+JSON.stringify(r0));await p.screenshot({path:'shots/live-'+name+'-'+th+w+'-explore.jpg',type:'jpeg',quality:85});
  const ids=await p.evaluate(()=>V.filter(v=>v.sid).map(v=>v.id));line('real shops',ids.length);
  for(const t of['places','live','groups','chats','you','explore']){const r=await p.evaluate(async t=>{m2Nav({t});await new Promise(f=>setTimeout(f,900));const q=document.getElementById('mPage');return [CUR.t,(q.innerText||'').replace(/\s+/g,' ').length];},t);line('tab '+t,r);if(t==='places'||t==='groups')await p.screenshot({path:'shots/live-'+name+'-'+th+w+'-'+t+'.jpg',type:'jpeg',quality:85});}
  await p.evaluate(()=>{m2Nav({t:'places'});});await p.waitForTimeout(500);await p.evaluate(()=>m2Nav({t:'places',s:'shop',id:V.find(v=>!v.sid).id}));await p.waitForTimeout(900);await p.goBack();await p.waitForTimeout(800);line('Back from a shop lands on',await p.evaluate(()=>[CUR.t,CUR.s||'']));
  const shops=await p.evaluate(async ids=>{const o=[];const w=ms=>new Promise(f=>setTimeout(f,ms));for(const id of ids){const v=V.find(x=>x.id===id);m2Nav({t:'places',s:'shop',id});await w(700);const s=document.getElementById('mSub'),t=s.innerText||'';const named=t.includes(v.name),foot=[...s.querySelectorAll('.m-foot button')].filter(e=>e.getBoundingClientRect().width).length;
   let all=0;if(v.items.length){m2Nav({t:'places',s:'all',id});await w(700);all=s.querySelectorAll('.al-c').length;}m2Nav({t:'chats',s:'talk',id});await w(800);const chat=!!s.querySelector('#mMsg');o.push({items:v.items.length,named,buttons:foot,shownInAll:all,chat});}return o;},ids);shops.forEach((x,i)=>line('real shop '+(i+1),x));
 }catch(e){line('STOPPED',e.message.slice(0,200));}
 line('page faults',err);line('answers that were refused',[...new Set(bad)]);line('writes that were stopped',[...new Set(stop)]);line('all questions',req.filter(x=>/ \/api\//.test(x)).length);await c.close();}
fs.writeFileSync('shots/live.txt',out.join('\n')+'\n');await b.close();})();
