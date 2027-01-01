import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
import * as R from '../rules.mjs';
const root=resolve(process.env.MERLIN_TEST_SITE||'_site'),hub=process.env.MERLIN_HUB_SITE&&resolve(process.env.MERLIN_HUB_SITE);
const manifest=JSON.parse(await readFile(root+'/offline-manifest.json')),scope='/merlin/',profile='1'.repeat(32),META='switch-hub-offline-meta-v1',hits=[];
const snapshot=hub?JSON.parse(await readFile(hub+'/catalogue-snapshot.json')):null,known=new Map(snapshot?.manifests.map(m=>[m.manifest,m])||[]);
const type={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2','.md':'text/plain','.txt':'text/plain','.webp':'image/webp'};
const fixture=`<!doctype html><html><button id="launch">Launch Merlin</button><div id="holder"></div><script>
let settings=JSON.parse(localStorage.getItem('narbe-scan-settings')||'{}');window.bridgeLog=[];
window.SwitchHubSpeech={version:1,speak(w,t,done){bridgeLog.push(t);queueMicrotask(()=>done('ended'));return true},cancel(){}};
window.launch=(offline=true,version='${manifest.version}')=>{const f=document.createElement('iframe');f.id='game';f.style='width:100%;height:95vh;border:0';f.src='${scope}index.html?hubProfile=${profile}'+(offline?'&hubOffline=1&hubOfflineVersion='+version:'');holder.replaceChildren(f)};
addEventListener('message',e=>{const f=holder.querySelector('iframe');if(e.source!==f?.contentWindow||e.origin!==location.origin)return;if(e.data?.type==='narbe-scan-settings-request')f.contentWindow.postMessage({type:'narbe-scan-settings-changed',settings},location.origin);if(e.data?.action==='focusBackButton'){holder.replaceChildren();document.querySelector('button').focus()}});
</script></html>`;
const fixtureWorker="self.addEventListener('install',e=>e.waitUntil((async()=>{await(await caches.open('merlin-fixture-hub')).add('/switch/');await self.skipWaiting()})()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(caches.match('/switch/'))})";
let disconnect=false;
const server=createServer(async(req,res)=>{
 const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(disconnect){req.socket.destroy();return}hits.push(p);
 const send=(code,t,b)=>{res.writeHead(code,{'Content-Type':t,'Cache-Control':'no-store'});res.end(b)};
 try{
  if(!hub&&p==='/switch/')return send(200,'text/html',fixture);
  if(!hub&&p==='/switch/worker.js')return send(200,'text/javascript',fixtureWorker);
  if(p.startsWith(scope)){const f=resolve(root,p.slice(scope.length)||'index.html');if(!f.startsWith(root+'/'))throw Error('scope');return send(200,type[extname(f)]||'application/octet-stream',await readFile(f))}
  if(hub&&known.has(p)){const m=known.get(p);return send(m.status,'application/json',JSON.stringify(m.raw??{}))}
  if(hub&&p.startsWith('/switch/')){const f=resolve(hub,p.slice(8)||'index.html');if(!f.startsWith(hub+'/'))throw Error('scope');return send(200,type[extname(f)]||'application/octet-stream',await readFile(f))}
 }catch{}send(404,'text/plain','Not found');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function journey(browser,auto){
 disconnect=false;const context=await browser.newContext({viewport:auto?{width:390,height:844}:{width:1280,height:720},reducedMotion:'reduce'});
 const errors=[],external=[],responses=[];let offline=false;
 context.on('response',r=>{if(offline&&r.url().includes(scope))responses.push({url:r.url(),worker:r.fromServiceWorker(),status:r.status()})});
 context.on('request',r=>{if(offline&&/^https?:/.test(r.url())&&!r.url().startsWith(origin+'/'))external.push(r.url())});
 await context.addInitScript(({auto,profile})=>{
  if(location.pathname==='/switch/'){
   if(!localStorage.getItem('switch-hub-v1'))localStorage.setItem('switch-hub-v1',JSON.stringify({autoScan:auto,ttsEnabled:true,voiceName:'Cloud',scanInterval:1000,waitForSpeech:true,parking:'off',enhancedSpeech:false,inputSensitivity:50}));
   if(!localStorage.getItem('narbe-scan-settings'))localStorage.setItem('narbe-scan-settings',JSON.stringify({autoScan:auto,scanSpeedIndex:0,inputSensitivityIndex:0,waitForSpeech:true,parking:'off'}));
   if(!localStorage.getItem('narbe-voice-settings'))localStorage.setItem('narbe-voice-settings',JSON.stringify({ttsEnabled:true,voiceName:'Cloud',voiceIndex:0}));
   localStorage.setItem('switch-hub-welcome-dismissed-v1','true');
  }else if(location.pathname.startsWith('/merlin/')){
   const id=new URLSearchParams(location.search).get('hubProfile'),key='switch-hub-save-v1:'+id+':merlin:options';
   // A small legitimate setup preference, not a prepared battle or injected save.
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({count:2,level:1,rivalAuto:false,soundMode:'Off'}));
  }
  window.__spoken=[];const cloud={name:'Cloud',lang:'en-GB',localService:false},device={name:'Device',lang:'en-GB',localService:true};
  Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(text){this.text=text}}});
  Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>auto?[cloud]:[cloud,device],addEventListener(){},removeEventListener(){},cancel(){},speak(u){window.__spoken.push({text:u.text,voice:u.voice?.name});u.onstart?.();queueMicrotask(()=>u.onend?.())}}});
 },{auto,profile});
 let page=await context.newPage();const observe=p=>{p.on('pageerror',e=>{errors.push(e.message);if(process.env.MERLIN_OFFLINE_DEBUG)console.log('PAGE ERROR',e.message)});if(process.env.MERLIN_OFFLINE_DEBUG){p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.type(),m.text())});p.on('requestfailed',r=>console.log('FAILED',r.url(),r.failure()))}};observe(page);
 const goHub=()=>page.goto(origin+'/switch/?view=library',{waitUntil:'domcontentloaded'});
 await goHub();
 const pointer=()=>page.evaluate(async ({origin,META})=>{const r=await caches.match(origin+'/merlin/offline-installed.json',{cacheName:META});return r?await r.json():null},{origin,META});
 async function chooseHub(label){const target=page.getByRole('button',{name:label,exact:true});await target.waitFor({timeout:60000});if(auto)await target.evaluate(e=>e.scrollIntoView());
  if(auto)await page.waitForFunction(label=>[...document.querySelectorAll('button.scanned')].some(e=>e.querySelector('strong')?.textContent===label),label,{timeout:60000});
  else for(let n=0;n<40&&!await target.evaluate(e=>e.classList.contains('scanned'));n++){await page.keyboard.press('Space');await sleep(100)}
  assert.ok(await target.evaluate(e=>e.classList.contains('scanned')),label);await page.keyboard.press('Enter');await sleep(150);
 }
 async function card(installed=false){const target=page.locator('#menu [data-game=merlin]');if(installed)await target.waitFor({state:'visible',timeout:60000});else{await page.locator('#menu [data-game]').first().waitFor({timeout:60000});for(let n=0;n<18&&!await target.isVisible();n++)await page.locator('.comic-more').click()}await target.click()}
 assert.equal(await pointer(),null);
 if(hub){await page.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.includes('/switch/offline-worker.js'));await card();await chooseHub('Offline options');await chooseHub('Download for offline play');await page.getByRole('button',{name:'Confirm download',exact:true}).waitFor();assert.match(await page.locator('#offline-text').innerText(),new RegExp(manifest.totalBytes.toLocaleString('en-US')));await chooseHub('Confirm download');await page.getByRole('button',{name:'Play offline',exact:true}).waitFor({timeout:120000});}
 else await page.evaluate(async({scope,manifest,META})=>{
  const base=new URL(scope,location.origin),digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
  if(await digest(new TextEncoder().encode(JSON.stringify(manifest.files)))!==manifest.version)throw Error('Manifest version');
  const cacheName='switch-hub-offline-v1:'+manifest.gameId+':'+manifest.version,cache=await caches.open(cacheName);let n=0;
  await Promise.all(Array.from({length:4},async()=>{while(n<manifest.files.length){const f=manifest.files[n++],u=new URL(f.path,base),r=await fetch(u,{cache:'no-store'}),b=await r.clone().arrayBuffer();if(!r.ok||b.byteLength!==f.bytes||await digest(b)!==f.sha256)throw Error('Asset '+f.path);await cache.put(u,r)}}));
  const game=await(await cache.match(new URL('hub.config.json',base))).json();await(await caches.open(META)).put(new URL('offline-installed.json',base),new Response(JSON.stringify({...manifest,cacheName,game:{...game,path:base.pathname}}),{headers:{'Content-Type':'application/json'}}));
  const reg=await navigator.serviceWorker.register(new URL('offline-worker.js',base),{scope:base.pathname});while(reg.active?.state!=='activated')await new Promise(r=>setTimeout(r,100));await navigator.serviceWorker.register('/switch/worker.js',{scope:'/switch/'});await navigator.serviceWorker.ready;
 },{scope,manifest,META});
 const installed=await pointer();assert.equal(installed.version,manifest.version);assert.deepEqual(installed.files,manifest.files);assert.equal(await page.evaluate(async name=>(await(await caches.open(name)).keys()).length,installed.cacheName),manifest.files.length);console.log(`${auto?'one':'two'} switch: installed all ${manifest.files.length} exact files before any launch (${manifest.totalBytes} bytes)`);
 const before=hits.length;offline=true;disconnect=true;await context.setOffline(true);
 let frame;
 async function launch(offlineLaunch=true){if(hub)await chooseHub(offlineLaunch?'Play offline':'Play '+await page.locator('#info-title').innerText());else await page.evaluate(offlineLaunch=>launch(offlineLaunch),offlineLaunch);if(process.env.MERLIN_OFFLINE_DEBUG){console.log('frame launch attempt',await page.locator('#game').getAttribute('src'));await sleep(1500);console.log('frame state',page.frames().map(f=>f.url()));for(const f of page.frames().filter(f=>f.url().includes(scope)))console.log('frame text', (await f.locator('body').innerText()).slice(0,500));}await page.frameLocator('#game').locator('#choices button').first().waitFor({timeout:60000});frame=page.frames().find(f=>f.url().includes(scope));assert.ok(frame);const url=new URL(frame.url());assert.equal(url.searchParams.has('hubOffline'),offlineLaunch);if(offlineLaunch){assert.equal(url.searchParams.get('hubOfflineVersion'),manifest.version);assert.match(await frame.evaluate(()=>navigator.serviceWorker.controller?.scriptURL),/\/merlin\/offline-worker\.js$/)}if(hub){if(process.env.MERLIN_OFFLINE_DEBUG)console.log('Hub launch status',await page.locator('#status').innerText());await page.waitForFunction(()=>/^Playing /i.test(document.querySelector('#status').textContent),null,{timeout:60000});}await frame.locator('#title').click();return url.searchParams.get('hubProfile')}
 console.log('Opening offline title');const chosenProfile=await launch(),key='switch-hub-save-v1:'+chosenProfile+':merlin:battle',opt='switch-hub-save-v1:'+chosenProfile+':merlin:options',raw=()=>page.evaluate(k=>localStorage.getItem(k),key),state=async()=>JSON.parse(await raw());assert.equal(await raw(),null);console.log('Offline title ready',await frame.locator('#title').innerText());
 await frame.waitForFunction(auto=>window.NarbeScanManager.getSettings().autoScan===auto&&window.NarbeScanManager.getSettings().waitForSpeech===true,auto);
 assert.match(await frame.locator('#offline-speech-note').innerText(),auto?/Offline speech unavailable/:/device speech/);
 assert.equal(await frame.evaluate(()=>fetch('not-in-release.txt').then(r=>r.status)),503,'missing assets fail closed instead of using the network');
 async function choose(id){if(process.env.MERLIN_OFFLINE_DEBUG)console.log('Choose',id,await frame.locator('#title').innerText());const target=frame.locator('#choices [data-id="'+id+'"]');await target.waitFor({state:'attached',timeout:45000});
  if(auto)await frame.waitForFunction(id=>document.querySelector('#game').dataset.choiceSelected===id,id,{timeout:45000});
  else for(let n=0;n<40&&await frame.locator('#game').getAttribute('data-choice-selected')!==id;n++){await page.keyboard.press('Space');await sleep(110)}
  assert.equal(await frame.locator('#game').getAttribute('data-choice-selected'),id);if(offline&&auto){const label=await target.getAttribute('aria-label')||await target.textContent();await frame.waitForFunction(label=>document.querySelector('#scan-announcement').textContent===label,label,{timeout:15000})}
  await page.keyboard.press('Enter');await sleep(150);
 }
 async function point(t){const id=`square-${t.x}-${t.y}`;if(!await frame.locator(`#choices [data-id="${id}"]`).count()){
  const row=`row-${t.y}`;if(await frame.locator(`#choices [data-id="${row}"]`).count())await choose(row);
  for(let i=0;i<12&&!await frame.locator(`#choices [data-id="${id}"]`).count();i++)await choose('board-page');
 }await choose(id)}
 await choose('how');await choose('trials');await choose('trial-illusion');await choose('cast');await choose('square-3-3');await choose('yes');await frame.waitForFunction(()=>document.querySelector('#title').textContent==='Trial complete');await choose('trials');await choose('back');assert.equal(await raw(),null);assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).solvedTrials,opt),['illusion']);
 await choose('new');await choose('start');await frame.waitForFunction(()=>document.querySelector('#title').textContent==='Choose a spell');const initial=await state(),spell=initial.players[0].hand.find(n=>R.spells[n].kind==='summon'&&R.castTargets(initial,0,n).length);assert.ok(spell);await choose('book');for(let i=0;i<12&&!await frame.locator('#choices [data-id="spell-'+spell+'"]').count();i++)await choose('page');await choose('spell-'+spell);await choose('illusion');const castPoint=R.castTargets(initial,0,spell)[0];await point(castPoint);await choose('yes');assert.ok((await state()).units.some(u=>u.owner===0&&u.name===spell&&u.illusion));await choose('continue');
 for(let n=0;n<30&&(await state()).phase==='cast';n++){if(await frame.locator('#choices [data-id=next]').count())await choose('next');else await sleep(150)}
 await frame.waitForFunction(()=>document.querySelector('#title').textContent==='Move and fight',null,{timeout:45000});const moving=await state(),unit=R.wizard(moving,0),destination=R.legalMoves(moving,unit).find(p=>!R.at(moving,p));assert.ok(destination);await choose('army');await point(unit);await choose('move');await point(destination);await choose('yes');const moved=await state();assert.deepEqual([R.wizard(moved,0).x,R.wizard(moved,0).y],[destination.x,destination.y]);assert.equal(moved.round,1);
 // The verified local module is fetched even on devices without WebGL; the existing Canvas renderer must remain playable.
 assert.ok(responses.some(r=>r.worker&&r.url.includes('/vendor/three-r170/three.module.min.js')));
 if(auto||process.env.MERLIN_OFFLINE_CANVAS==='1'||!await frame.locator('#three canvas').count())assert.equal(await frame.locator('#fallback').evaluate(e=>getComputedStyle(e).visibility),'visible');else console.log('Offline local Three.js WebGL canvas rendered');
 await choose('pause');await choose('help');await frame.waitForFunction(()=>document.querySelector('#offline-speech-note').textContent.includes('Help request:')&&/Speech unavailable|Device speech completed/.test(document.querySelector('#offline-speech-note').textContent));
 assert.deepEqual(await frame.evaluate(()=>[...new Set(window.__spoken.map(x=>x.voice).filter(Boolean))]),auto?[]:['Device']);assert.equal(await frame.evaluate(()=>window.NarbeVoiceManager.getSettings().voiceName),'Cloud');
 await choose('exit');await choose('yes');if(hub)await page.locator('#player').waitFor({state:'hidden'});else await page.locator('#game').waitFor({state:'detached'});const saved=await raw();assert.deepEqual(JSON.parse(saved),moved);console.log(`${auto?'one':'two'} switch: real trial, new battle, illusion spell, rival events, wizard movement and Help; saved and returned`);
 const cdp=await context.newCDPSession(page);await cdp.send('ServiceWorker.enable');await cdp.send('ServiceWorker.stopAllWorkers');await cdp.detach();await page.close();page=await context.newPage();observe(page);await goHub();if(hub)await card(true);assert.equal(await launch(),chosenProfile);await choose('continue');assert.equal(await raw(),saved);await choose('pause');await choose('exit');await choose('yes');if(hub)await page.locator('#menu [data-game=merlin].scanned').waitFor();else await page.locator('#game').waitFor({state:'detached'});
 assert.equal(await raw(),saved);assert.ok(responses.length>0);assert.ok(responses.every(x=>x.worker||x.url.endsWith('/offline-worker.js')),JSON.stringify(responses.filter(x=>!x.worker)));assert.deepEqual(external,[]);assert.deepEqual(hits.slice(before),[]);assert.deepEqual(errors,[]);console.log(`${auto?'one':'two'} switch: cold offline reopen, worker restart, exact battle and trial save, correct Hub return; ${responses.length} runtime responses all scoped cache`);
 offline=false;disconnect=false;await context.setOffline(false);await page.reload();if(hub)await card();await launch(false);await choose('continue');assert.equal(await raw(),saved);await choose('pause');await choose('exit');await choose('yes');console.log(`${auto?'one':'two'} switch: normal online launch unaffected, same profile checkpoint`);await context.close();
}
try{for(const auto of process.env.MERLIN_OFFLINE_MODE==='one'?[true]:process.env.MERLIN_OFFLINE_MODE==='two'?[false]:[false,true]){const b=await chromium.launch({executablePath:process.env.MERLIN_CHROMIUM||undefined,args:['--no-sandbox','--disable-background-timer-throttling',...((auto||process.env.MERLIN_OFFLINE_CANVAS==='1')?['--disable-webgl','--disable-gpu']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])]});try{await journey(b,auto)}finally{await b.close()}}}finally{disconnect=false;server.closeAllConnections();server.close()}
