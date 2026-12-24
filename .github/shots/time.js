// How long the live server takes to answer, seen from outside. Run: workflow input page=time. Settings: "time" in variants.json (urls, rounds).
// Only reads public addresses, one after the other. /version touches nothing, so it is the travel time; the rest is the server's own work.
const fs=require('fs');const T=JSON.parse(fs.readFileSync(__dirname+'/variants.json','utf8')).time;
(async()=>{const out=[];const say=s=>{console.log(s);out.push(s);};
const one=async u=>{const t=performance.now(),r=await fetch(u);const h=performance.now()-t;const b=await r.arrayBuffer();return[h,performance.now()-t,b.byteLength,r.status];};
for(const u of T.urls){const a=[];for(let i=0;i<T.rounds;i++){a.push(await one(u+(u.includes('?')?'&':'?')+'t='+Date.now()));}const s=a.slice(1).map(x=>x[0]).sort((x,y)=>x-y),m=s[s.length>>1];
say(u.replace(/^https:\/\//,'').padEnd(60)+' first '+Math.round(a[0][0])+' ms, then usually '+Math.round(m)+' ms (from '+Math.round(s[0])+' to '+Math.round(s[s.length-1])+'), '+a[0][2]+' bytes, '+a[0][3]);}
fs.mkdirSync('shots',{recursive:true});fs.writeFileSync('shots/time.txt',out.join('\n')+'\n');})();
