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
 await page.route("https://cdn.jsdelivr.net/**",r=>r.abort());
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
  await go("start");await title("Choose a spell");const initial=await saved();assert.ok(initial?.players?.length>=2);
  await go("board");await title("Inspect battlefield");await go("board-page");
  const row=await first("row-");await title("row");await go("board-page");
  cell=await first("square-");await title("Square information");await go("back");assert.equal(await active(),cell);
  await go("back");assert.equal(await active(),row);await go("back");await title("Choose a spell");assert.deepEqual(await saved(),initial);
  await go("skip");await go("yes");await go("pause","Space");await frame.locator('[data-id="next"]').waitFor();
  const paused=await saved();await page.waitForTimeout(2400);assert.deepEqual(await saved(),paused,"rivals frozen while paused");
  for(let i=0;i<100;i++){if((await frame.locator("#title").innerText()).includes("Move and fight"))break;await go("next")}
  await title("Move and fight");await go("army");await chooseSquare();await go("back");await go("back");await title("Move and fight");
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
  assert.deepEqual(errors,[]);
  console.log(live?"Published MERLIN release:":"Built MERLIN source:");
  console.log("PASS native keyboard tutorial, board paging, cancel/back focus, held key, real battle/rival pause, exit and profile continuity");
 }catch(e){await page.screenshot({path:"artifacts/merlin-keyboard-failure.png"}).catch(()=>{});throw e}
}finally{await browser.close();await new Promise(r=>server.close(r))}
