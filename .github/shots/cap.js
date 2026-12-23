// Saves what the real map loads (satellite pictures, drawn map tiles, letters), and other dates of the same satellite pictures, so map colours can be worked on with the real map.
// variants.json: {"cap":{"wb":[[release,date]...],"z":[[z,x0,x1,y0,y1]...],"probe":[z,x0,x1,y0,y1]}}
const {chromium}=require('playwright');const fs=require('fs'),C=JSON.parse(fs.readFileSync(__dirname+'/variants.json','utf8')).cap;
const E='https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/';
const pool=async(L,n,f)=>{let i=0;await Promise.all(Array.from({length:n},async()=>{while(i<L.length){const x=L[i++];try{await f(x);}catch(e){console.log('no',JSON.stringify(x).slice(0,140),e.message);}}}));};
const get=async(u,f)=>{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw new Error(r.status);const b=Buffer.from(await r.arrayBuffer());if(f)fs.writeFileSync(f,b);return b;};
(async()=>{fs.mkdirSync('shots/net',{recursive:true});fs.mkdirSync('shots/tiles',{recursive:true});fs.mkdirSync('shots/wb',{recursive:true});
// 1. satellite pictures
const T=[];for(const [z,x0,x1,y0,y1] of C.z)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)T.push([z,y,x]);let ok=0;
await pool(T,24,async([z,y,x])=>{await get(E+z+'/'+y+'/'+x,'shots/tiles/'+z+'-'+y+'-'+x+'.jpg');ok++;});console.log('tiles',ok,'of',T.length);
// 2. other dates of the same place: which releases really changed here
const [pz,x0,x1,y0,y1]=C.probe,W='https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/',cx=(x0+x1)>>1,cy=(y0+y1)>>1,seen={};
await pool(C.wb,16,async([r,d])=>{const b=JSON.parse((await get(W+'MapServer/tilemap/'+r+'/'+pz+'/'+cy+'/'+cx)).toString()),s=b.select&&b.select[0]||r;if(b.data&&b.data[0])(seen[s]=seen[s]||[]).push(d);});
const R=Object.keys(seen);console.log('different pictures here',R.length,JSON.stringify(Object.fromEntries(R.map(k=>[k,seen[k].sort()[0]+' .. '+seen[k].sort().slice(-1)[0]]))));
const J=[];for(const r of R)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)J.push([r,pz,y,x]);ok=0;for(const r of R)fs.mkdirSync('shots/wb/'+r,{recursive:true});
await pool(J,24,async([r,z,y,x])=>{await get(W+'WMTS/1.0.0/default028mm/MapServer/tile/'+r+'/'+z+'/'+y+'/'+x,'shots/wb/'+r+'/'+z+'-'+y+'-'+x+'.jpg');ok++;});console.log('other dates',ok,'of',J.length);
for(const [n,u] of [['clarity','https://clarity.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/'],['firefly','https://fly.maptiles.arcgis.com/arcgis/rest/services/World_Imagery_Firefly/MapServer/tile/']]){fs.mkdirSync('shots/wb/'+n,{recursive:true});ok=0;const L=[];for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)L.push([y,x]);await pool(L,12,async([y,x])=>{await get(u+pz+'/'+y+'/'+x,'shots/wb/'+n+'/'+pz+'-'+y+'-'+x+'.jpg');ok++;});console.log(n,ok,'of',L.length);}
// 3. what the page itself loads for the drawn map
const ix={};const b=await chromium.launch();for(const th of ['light','dark']){const p=await b.newPage({viewport:{width:411,height:855},deviceScaleFactor:2,colorScheme:th});
p.on('response',async r=>{const u=r.url();if(!/openfreemap/.test(u)||ix[u])return;try{const y=await r.body(),f=String(Object.keys(ix).length).padStart(4,'0');ix[u]={f,t:r.headers()['content-type']||'',s:r.status()};fs.writeFileSync('shots/net/'+f,y);}catch(e){}});
await p.addInitScript(t=>{try{localStorage.setItem('stafly_sat','1');localStorage.setItem('stafly_theme',t);localStorage.setItem('stafly_hi','1');}catch(e){}},th);
await p.goto('http://localhost:8000/'+(process.env.PAGE||'v12/seller/index.html'),{waitUntil:'domcontentloaded'});await p.waitForTimeout(8000);
for(const sat of [true,false]){await p.evaluate(s=>setSat(s),sat);await p.waitForTimeout(1500);await p.screenshot({path:'shots/now-'+th+'-'+(sat?'sat':'map')+'.jpg',type:'jpeg',quality:90});
for(const z of [14,15,16,17,18])for(const [dx,dy] of z>15?[[0,0],[.012,0],[-.012,0],[0,.012],[0,-.012]]:[[0,0]]){await p.evaluate(([z,dx,dy])=>{try{map.jumpTo({center:[4.5262+dx,7.5185+dy],zoom:z,pitch:42,bearing:-18});}catch(e){}},[z,dx,dy]);await p.waitForTimeout(dx||dy?700:2600);if(!dx&&!dy)await p.screenshot({path:'shots/now-'+th+'-'+(sat?'sat':'map')+'-z'+z+'.jpg',type:'jpeg',quality:88});}}
await p.close();}
fs.writeFileSync('shots/net/index.json',JSON.stringify(ix));console.log('page files',Object.keys(ix).length);await b.close();})();
