// Goes through the published sign-up demo (joining and opening a shop) with the real map from the internet. Used by shot.js when variants.json has "demo".
const K=require('./phone.js');const D=JSON.parse(require('fs').readFileSync(__dirname+'/variants.json','utf8')).demo;
const join=async(x,s)=>{const {p,wait,tap}=x;await wait(7000);await s('welcome');await tap('#soHi [data-hi="join"]');await wait(1500);await s('email');
await p.type('#aEmail','tolu@example.com',{delay:20});await tap('#mAuth [data-aem]');await wait(2600);await s('email-code');await tap('#tryN');await wait(2200);await s('number');
await p.type('#aPh','08031234567',{delay:20});await wait(300);await tap('#mAuth [data-aphs]');await wait(2900);await s('wa-code');await tap('#tryN');await wait(2200);await s('name');
await p.type('#aNm','Tolu',{delay:40});await wait(700);await tap('#mAuth [data-anx]');await wait(1800);await s('hall');await tap('#mAuth [data-ahall="awo"]');await wait(2600);await s('hall-ok');
await tap('#aSp');await wait(600);await p.type('#aSp','Block 5, room 12',{delay:25});await wait(500);await s('spot');await tap('#mAuth [data-adone]');await wait(2100);await s('done');await wait(3600);await s('after');};
const sell=async(x,s)=>{const {p,wait,tap}=x,go='#mSub .jo-pg:not(.out) [data-sogo]';await wait(7000);await tap('#soHi [data-hi="sell"]');await wait(3000);await s('start');await tap('#mSub [data-sogo]');await wait(1500);
await p.type('#soNm','Ada Hair & Beauty',{delay:25});await wait(400);await s('shop-name');await tap(go);await wait(1500);await s('kind');await tap('#mSub [data-stc="beauty"]');await wait(1400);await tap('#mSub [data-stt="hair"]');await wait(300);await s('type');
await tap(go);await wait(2600);await tap('#mSub [data-sopl="moremi"]');await wait(3200);await s('place');await tap('#mSub [data-somake]');await wait(1600);await s('join');};
(async()=>{await Promise.all(D.runs.map(async([what,th])=>{const nm=what+'-'+th;let x;try{x=await K.open({th,url:D.url});let n=0;const s=async a=>{n++;await x.shot('shots/demo-'+nm+'-'+String(n).padStart(2,'0')+'-'+a+'.jpg');};
await (what==='join'?join:sell)(x,s);console.log(nm,'walked',n,'pictures, page errors',JSON.stringify(x.errs));}catch(e){console.log(nm,'FAIL',e.message.slice(0,300));if(x)await x.shot('shots/demo-'+nm+'-fail.jpg').catch(()=>{});}
if(x){console.log(nm,'not loaded',JSON.stringify([...new Set(x.bad)].slice(0,12)));await x.b.close();}}));})();
