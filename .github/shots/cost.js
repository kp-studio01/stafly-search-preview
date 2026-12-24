// What the page works on, and for how long: a phone four times slower than this machine opens a page with the real map, looks around, changes tabs and moves the map. Run: workflow input page=cost.
// Settings: "cost" in variants.json: pages [[name, address]], slow. Answer: cost.txt, milliseconds of the page's own thread for each function (with everything it calls).
const{chromium}=require('playwright');const fs=require('fs');const T=JSON.parse(fs.readFileSync(__dirname+'/variants.json','utf8')).cost;
(async()=>{fs.mkdirSync('shots',{recursive:true});const out=[];const say=s=>{console.log(s);out.push(s);};
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
for(const[name,url]of T.pages)for(const th of T.themes||['dark']){const c=await b.newContext({viewport:{width:411,height:740},deviceScaleFactor:2,isMobile:true,hasTouch:true,colorScheme:th,serviceWorkers:'block'});
 await c.addInitScript(t=>{try{localStorage.setItem('stafly_theme',t);localStorage.setItem('stafly_hi','1');}catch(e){}},th);
 await c.route(/kp-assistant\.onrender\.com/,r=>/^(GET|HEAD|OPTIONS)$/.test(r.request().method())?r.continue():r.abort());
 const p=await c.newPage(),s=await c.newCDPSession(p);await s.send('Profiler.enable');await s.send('Profiler.setSamplingInterval',{interval:500});await s.send('Emulation.setCPUThrottlingRate',{rate:T.slow||4});
 const part=async(what,f)=>{await s.send('Profiler.start');const t0=Date.now();await f();const{profile:q}=await s.send('Profiler.stop');
  const N=new Map(q.nodes.map(n=>[n.id,n])),self=new Map();q.samples.forEach((id,i)=>self.set(id,(self.get(id)||0)+(q.timeDeltas[i]||0)/1000));
  const key=n=>{const f=n.callFrame;return(f.functionName||'(no name)')+' '+(f.url?f.url.split('/').pop().split('?')[0].slice(0,18)+':'+f.lineNumber+':'+f.columnNumber:'');};
  const all={},lib={};let busy=0,idle=0,gc=0;const walk=(n,seen)=>{const k=key(n),me=self.get(n.id)||0,nm=n.callFrame.functionName;if(nm==='(idle)')idle+=me;else{busy+=me;if(nm==='(garbage collector)')gc+=me;}
   let sum=me;const s2=new Set(seen);const first=!seen.has(k);s2.add(k);for(const id of n.children||[])sum+=walk(N.get(id),s2);if(first)all[k]=(all[k]||0)+sum;return sum;};walk(q.nodes[0],new Set());
  say(`\n== ${name} ${th} | ${what} | ${Math.round((Date.now()-t0)/100)/10} s, busy ${Math.round(busy)} ms, clearing memory ${Math.round(gc)} ms`);
  Object.entries(all).filter(([k])=>!/^\((root|program|idle|garbage)/.test(k)).sort((x,y)=>y[1]-x[1]).slice(0,T.top||45).forEach(([k,v])=>say(String(Math.round(v)).padStart(7)+' ms  '+k));};
 await part('opening, 30 s',async()=>{await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForTimeout(30000);});
 await part('moving the map, 6 times',async()=>{for(let i=0;i<6;i++){await p.evaluate(i=>{map.easeTo({center:[4.5262+(i%3-1)*.004,7.5185+(i%2?.003:-.003)],duration:600});},i);await p.waitForTimeout(1800);}});
 await part('tabs, twice around',async()=>{for(const t of['places','live','groups','chats','explore','places','live','groups','chats','explore']){await p.evaluate(t=>m2Nav({t}),t);await p.waitForTimeout(700);}});
 await c.close();}
fs.writeFileSync('shots/cost.txt',out.join('\n')+'\n');await b.close();})();
