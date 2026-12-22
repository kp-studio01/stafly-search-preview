// Real-tile pictures of the Walking screen: the real route is followed from the start to the shop, with a phone that turns. Used by shot.js when variants.json has "walk".
const {chromium}=require('playwright');
(async()=>{const page=process.env.PAGE||'v12/seller/index.html',W=JSON.parse(require('fs').readFileSync(__dirname+'/variants.json','utf8')).walk;
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const R=6371000,rad=x=>x*Math.PI/180,dist=(a,c)=>{const x=rad(c[0]-a[0])*Math.cos(rad((a[1]+c[1])/2)),y=rad(c[1]-a[1]);return R*Math.hypot(x,y);},brg=(a,c)=>(Math.atan2(rad(c[0]-a[0])*Math.cos(rad(a[1])),rad(c[1]-a[1]))*180/Math.PI+360)%360;
await Promise.all(W.runs.map(async([th,sat])=>{const nm=th+'-'+(sat?'sat':'map');try{
  const from=W.from||[4.5205,7.5185];const c=await b.newContext({viewport:{width:411,height:800},deviceScaleFactor:1.5,isMobile:true,hasTouch:true,colorScheme:th,geolocation:{latitude:from[1],longitude:from[0],accuracy:6},permissions:['geolocation']});
  const p=await c.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>console.log(nm,'PAGEERR',e.message));let P=null,S=null;
  p.on('response',async r=>{if(/routing\.openstreetmap\.de/.test(r.url())){try{const j=await r.json();if(!P){P=j.routes[0].geometry.coordinates;S=j.routes[0].legs[0].steps||[];}}catch(e){}}});
  await p.addInitScript(([t,s])=>{try{localStorage.setItem('stafly_sat',s?'1':'0');localStorage.setItem('stafly_theme',t);}catch(e){}window.__h=0;setInterval(()=>{const a=((360-window.__h)%360+360)%360;try{dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute',{alpha:a,beta:35,gamma:1,absolute:true}));}catch(e){}},40);},[th,sat]);
  await p.goto('http://localhost:8000/'+page,{waitUntil:'domcontentloaded'});await p.waitForTimeout(11000);const shot=n=>p.screenshot({path:'shots/walk-'+nm+'-'+n+'.jpg',type:'jpeg',quality:88});
  await p.evaluate(id=>m2Nav({t:'explore',dir:id}),W.shop);await p.waitForTimeout(7000);await shot('0dir');
  await p.locator('#mDir .dir-go').click();await p.waitForTimeout(6000);console.log(nm,'route points',P&&P.length,'steps',S&&S.length,S&&S.map(s=>s.maneuver.type+' '+(s.maneuver.modifier||'')+' '+(s.name||'-')+' '+Math.round(s.distance)).join(' | '));
  const say=async t=>console.log(nm,t,await p.evaluate(()=>['.wk-t','.wk-l','.wk-min','.wk-sub'].map(q=>{const e=document.querySelector('#mWalk '+q);return e?e.innerText.replace(/\n/g,' '):'';}).join(' / ')+' heading '+Math.round((map.getBearing()%360+360)%360)+' zoom '+map.getZoom().toFixed(1)+' pitch '+Math.round(map.getPitch())));
  if(!P){await say('no route');await shot('1');await c.close();return;}
  let L=0;for(let i=1;i<P.length;i++)L+=dist(P[i-1],P[i]);const at=m=>{let q=0;for(let i=1;i<P.length;i++){const d=dist(P[i-1],P[i]);if(q+d>=m){const k=(m-q)/d;return {ll:[P[i-1][0]+(P[i][0]-P[i-1][0])*k,P[i-1][1]+(P[i][1]-P[i-1][1])*k],h:brg(P[i-1],P[i])};}q+=d;}return {ll:P[P.length-1],h:brg(P[P.length-2],P[P.length-1])};};
  const first=S&&S.length>1?S[0].distance:L*.2;const stops=[['1start',2],['2turn',Math.max(4,first-22)],['3after',first+18],['4mid',L*.55],['5near',L-45],['6here',L-2]];let cur=0;
  for(const [n,m] of stops){while(cur<m){cur=Math.min(m,cur+Math.max(18,L/18));const a=at(cur);await p.evaluate(h=>{window.__h=h;},a.h);await c.setGeolocation({latitude:a.ll[1],longitude:a.ll[0],accuracy:6});await p.waitForTimeout(650);}
    await p.waitForTimeout(5200);await say(n);await shot(n);}
  await c.close();}catch(e){console.log(nm,'FAIL',e.message.slice(0,300));}}));
await b.close();})();
