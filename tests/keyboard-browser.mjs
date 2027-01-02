import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile,mkdir } from "node:fs/promises";
import { resolve,extname } from "node:path";
import assert from "node:assert/strict";
import {verifyPublished} from "./keyboard-release.mjs";
const root=resolve(process.env.MERLIN_TEST_SITE||"_site");
const profile="0123456789abcdef0123456789abcdef";
const saveKey="switch-hub-save-v1:"+profile+":merlin:battle";
const live=process.env.MERLIN_PUBLISHED==="1";
const liveOrigin="https://southernadd-cmyk.github.io";
const manifest=JSON.parse(await readFile(resolve(live?".":root,"hub.config.json"),"utf8"));
assert.equal(manifest.keyboardNavigation,1);assert.equal(manifest.profileSaves,1);assert.equal(manifest.standalone,true);assert.deepEqual(manifest.hubs,{switch:true,benny:false});
if(live)await verifyPublished(liveOrigin+"/merlin/");
const host='<button id="launch">Launch Merlin</button><iframe id="game" title="Merlin" style="width:100%;height:90vh;border:0"></iframe><script>const frame=document.querySelector("iframe");document.querySelector("button").onclick=()=>frame.src="/merlin/?hubKeyboard=1&hubProfile='+profile+'";window.addEventListener("message",e=>{if(e.source===frame.contentWindow&&e.data?.action==="focusBackButton"){frame.src="about:blank";document.querySelector("button").focus()}})</script>';
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,"http://localhost");
  if(url.pathname==="/switch/"){
   res.setHeader("Content-Type","text/html");
   res.end(host);return;
  }
  if(!url.pathname.startsWith("/merlin/"))throw Error("bad path");
  const p=resolve(root,"."+url.pathname.slice(7).replace(/\/$/,"/index.html"));
  if(!p.startsWith(root+"/"))throw Error("bad path");
  res.setHeader("Content-Type",({".html":"text/html",".mjs":"text/javascript",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".woff2":"font/woff2"})[extname(p)]||"application/octet-stream");res.end(await readFile(p));
 }catch{res.statusCode=404;res.end()}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
await mkdir("artifacts",{recursive:true});
const browser=await chromium.launch({args:["--no-sandbox","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
 await page.addInitScript(()=>{if(window===top){localStorage.setItem("narbe-voice-settings",JSON.stringify({ttsEnabled:false}));localStorage.setItem("narbe-scan-settings",JSON.stringify({autoScan:true,scanSpeedIndex:0,parking:"off",inputSensitivityIndex:0}))}});
 if(live)await page.route(liveOrigin+"/switch/",route=>route.fulfill({status:200,contentType:"text/html",body:host}));
 await page.goto(live?liveOrigin+"/switch/":"http://127.0.0.1:"+server.address().port+"/switch/");
 await page.locator("#launch").focus();await page.keyboard.press("Enter");
 let frame=await page.locator("iframe").elementHandle().then(e=>e.contentFrame());
 const button=id=>frame.locator('#choices button[data-id="'+id+'"]');
 const active=()=>frame.evaluate(()=>document.hasFocus()?document.activeElement?.dataset.id:null);
 const title=text=>frame.waitForFunction(t=>document.querySelector("#title")?.textContent.includes(t),text);
 const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||"null"),saveKey);
 async function focus(id){
  await button(id).waitFor({state:"visible",timeout:60000});
  for(let i=0;i<80;i++){if(await active()===id)return;await page.keyboard.press("Tab")}
  throw Error("Tab did not reach "+id+" at "+await frame.locator("#title").innerText());
 }
 async function go(id,key="Enter"){await focus(id);await page.keyboard.press(key)}
 async function first(prefix){const id=await frame.locator('#choices button[data-id^="'+prefix+'"]').first().getAttribute("data-id");await go(id);return id}
 // Test the actual screen's choices at the Hub audit sizes. The 200%
 // stress override doubles each original text size without scaling the
 // viewport or changing the game's state. Test every choice after focus;
 // scrolling is a fallback at extreme sizes, not a failure by itself.
 async function doubleText(){
  await frame.evaluate(()=>{
   const nodes=[...document.body.querySelectorAll('*')].filter(e=>e instanceof HTMLElement&&e.getClientRects().length&&!e.closest('[hidden]')&&[...e.childNodes].some(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim()));
   const sizes=nodes.map(e=>parseFloat(getComputedStyle(e).fontSize));
   nodes.forEach((e,i)=>{e.dataset.reflowOriginal=e.style.fontSize;e.style.setProperty('font-size',sizes[i]*2+'px','important')});
  });
  await page.waitForTimeout(100);
 }
 async function restoreText(){
  await frame.evaluate(()=>document.querySelectorAll('[data-reflow-original]').forEach(e=>{e.style.fontSize=e.dataset.reflowOriginal;delete e.dataset.reflowOriginal}));
 }
 async function deckVisible(id){
  const geometry=await button(id).evaluate(e=>{
   const r=e.getBoundingClientRect(),c=document.querySelector('#command'),d=c.getBoundingClientRect(),root=document.documentElement;
   const left=d.left+c.clientLeft,top=d.top+c.clientTop;
   return {width:r.width,height:r.height,
    inside:r.top>=top-2&&r.bottom<=top+c.clientHeight+2&&r.left>=left-2&&r.right<=left+c.clientWidth+2&&r.bottom<=innerHeight+2&&r.right<=innerWidth+2,
    labelFits:e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1,documentFits:root.scrollWidth<=innerWidth+1,deckFits:c.scrollWidth<=c.clientWidth+1,
    hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===e};
  });
  assert.ok(geometry.width>=24&&geometry.height>=24&&geometry.inside&&geometry.labelFits&&geometry.documentFits&&geometry.deckFits&&geometry.hit,id+' '+JSON.stringify(geometry));
 }
 async function keyboardReflow(checkpoint){
  const original=page.viewportSize(),prior=await active(),ids=await frame.locator('#choices button').evaluateAll(es=>es.map(e=>e.dataset.id));
  const priorSave=await saved();
  try{
   for(const viewport of [{width:853,height:480},{width:320,height:720},{width:320,height:256},original]){
    await page.setViewportSize(viewport);await page.waitForTimeout(100);
    if(viewport===original)await doubleText();
    for(const id of ids){await focus(id);await deckVisible(id)}
    await page.screenshot({path:'artifacts/reflow-'+checkpoint+'-'+(viewport===original?'text200':viewport.width+'x'+viewport.height)+'.png'});
   }
  }finally{await restoreText();await page.setViewportSize(original);if(prior)await focus(prior)}
  assert.deepEqual(await saved(),priorSave,'Reflow and focus must not change the battle');
 }

 try{
  await title("The ancient clearing");await focus("new");
  assert.equal(await frame.locator("#game").getAttribute("data-keyboard-navigation"),"true");
  await page.keyboard.press("Tab");assert.equal(await active(),"how");
  await page.keyboard.press("Shift+Tab");assert.equal(await active(),"new");
  assert.equal(await button("new").evaluate(b=>b.matches(":focus-visible")&&parseFloat(getComputedStyle(b).outlineWidth)>=3),true);
  await page.waitForTimeout(2300);assert.equal(await active(),"new");assert.equal(await frame.locator("#choices button.scan").count(),0);
  assert.equal(await frame.evaluate(()=>NarbeScanManager.getSettings().autoScan),true);
  await go("settings","Space");await title("Settings");
  for(let i=0;i<5;i++){assert.equal(await frame.locator('[data-id="auto"],[data-id="speed"],[data-id="sensitivity"]').count(),0);await go("page")}
  await go("back");assert.equal(await active(),"settings");
  await go("how");await go("practice","Space");await title("Tutorial 1/5");
  await go("next");await go("cast");await title("Summon Giant Rat");
  assert.equal(await frame.locator("#board-controls").isVisible(),false);
  const chooseSquare=async()=>{
   if(await frame.locator('[data-id^="row-"]').count())await first("row-");
   return first("square-");
  };
  let cell=await chooseSquare();await title("Summon here?");
  await go("cancel");assert.equal(await active(),cell);await go(cell);await go("yes","Space");await title("Tutorial 3/5");
  await go("move");await chooseSquare();await go("yes");await title("Tutorial 4/5");
  await go("attack");await chooseSquare();await go("yes");await title("Tutorial 5/5");await go("done");
  assert.equal(await saved(),null,"practice has not created or overwritten a battle");
  await go("new");await title("Prepare for battle");
  await focus("level");const level=await button("level").innerText();
  await page.keyboard.down("Enter");await page.keyboard.down("Enter");await page.keyboard.up("Enter");
  assert.equal(await active(),"level");
  assert.equal(await button("level").innerText(),"Computer level: "+(Number(level.split(": ")[1])%8+1));
  await go("start");await title("Choose a spell");await keyboardReflow("spell");const initial=await saved();assert.ok(initial?.players?.length>=2);
  await go("board");await title("Inspect battlefield");await go("board-page");
  const row=await first("row-");await title("row");await go("board-page");
  cell=await first("square-");await title("Square information");await keyboardReflow("square");await go("back");assert.equal(await active(),cell);
  await go("back");assert.equal(await active(),row);await go("back");await title("Choose a spell");assert.deepEqual(await saved(),initial);
  await go("skip");await go("yes");await go("pause","Space");await frame.locator('[data-id="next"]').waitFor();
  await keyboardReflow("rival-pause");const paused=await saved();await page.waitForTimeout(2400);assert.deepEqual(await saved(),paused,"rivals frozen while paused");
  for(let i=0;i<100;i++){if((await frame.locator("#title").innerText()).includes("Move and fight"))break;await go("next")}
  await title("Move and fight");await keyboardReflow("movement");await go("army");await chooseSquare();await go("back");await go("back");await title("Move and fight");
  await go("pause");await title("Paused");const before=await saved();await go("exit");await go("yes","Space");
  await page.waitForFunction(()=>document.activeElement?.id==="launch"&&document.querySelector("iframe").contentWindow.location.href==="about:blank");
  assert.deepEqual(await saved(),before);assert.equal(await page.evaluate(()=>localStorage.getItem("merlin-battle-v1")),null);
  await page.keyboard.press("Enter");frame=await page.locator("iframe").elementHandle().then(e=>e.contentFrame());await title("The ancient clearing");await go("continue");await title("Move and fight");assert.deepEqual(await saved(),before);
  await page.screenshot({path:"artifacts/merlin-native-keyboard.png"});
  // Normal switch mode is unchanged and uses exactly the same profile.
  await page.locator("iframe").evaluate((e,p)=>e.src="/merlin/?hubProfile="+p,profile);
  await title("The ancient clearing");await frame.waitForFunction(()=>document.querySelector("#game").dataset.choiceActive==="true");
  assert.equal(await frame.locator("#game").getAttribute("data-keyboard-navigation"),null);
  assert.equal(await frame.evaluate(()=>NarbeScanManager.getSettings().autoScan),true);
  await button("continue").waitFor();assert.deepEqual(await saved(),before);
  // Exercise actual two-switch selection after the same resize, not just
  // native keyboard focus. Every meaningful movement choice is still scanned
  // and scrolled into view; the saved position does not change.
  await button("continue").click();await title("Move and fight");
  await frame.evaluate(()=>NarbeScanManager.toggleAutoScan());
  await page.setViewportSize({width:320,height:720});
  await doubleText();
  const masthead=await frame.evaluate(()=>{
   const h=document.querySelector('.brand h1').getBoundingClientRect(),s=document.querySelector('#summary').getBoundingClientRect();
   return {separate:h.bottom<=s.top+1||h.right<=s.left+1,inside:h.right<=innerWidth+1&&s.right<=innerWidth+1};
  });
  assert.ok(masthead.separate&&masthead.inside,JSON.stringify(masthead));
  const expected=await frame.locator('#choices button').evaluateAll(es=>es.map(e=>e.dataset.id));
  const visited=new Set();
  for(let i=0;i<expected.length+3;i++){
   await page.keyboard.press("Space");await page.waitForTimeout(110);
   const id=await frame.locator('#choices button.scan').getAttribute('data-id',{timeout:2000}).catch(()=>null);
   if(id){visited.add(id);await deckVisible(id)}
   if(visited.size===expected.length)break;
  }
  assert.deepEqual([...visited].sort(),[...expected].sort());
  assert.deepEqual(await saved(),before);
  await page.screenshot({path:"artifacts/reflow-movement-switch.png"});
  await restoreText();await page.setViewportSize({width:1440,height:900});

  assert.deepEqual(errors,[]);
  console.log(live?"Published MERLIN release:":"Built MERLIN source:");
  console.log("PASS native keyboard tutorial, board paging, cancel/back focus, held key, real battle/rival pause, exit and profile continuity");
 }catch(e){await page.screenshot({path:"artifacts/merlin-keyboard-failure.png"}).catch(()=>{});throw e}
}finally{await browser.close();await new Promise(r=>server.close(r))}
