import {chromium} from "playwright";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,extname} from "node:path";
import assert from "node:assert/strict";
import * as R from "../rules.mjs";
const root=resolve(process.env.MERLIN_TEST_SITE||"_site");
const server=createServer(async(req,res)=>{try{const p=resolve(root,"."+new URL(req.url,"http://localhost").pathname.replace(/\/$/,"/index.html"));if(!p.startsWith(root+"/"))throw Error("bad path");res.setHeader("Content-Type",({".html":"text/html",".mjs":"text/javascript",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".woff2":"font/woff2"})[extname(p)]||"application/octet-stream");res.end(await readFile(p))}catch{res.statusCode=404;res.end()}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const browser=await chromium.launch({args:["--no-sandbox","--enable-unsafe-swiftshader"],...(process.env.CHECK_BROWSER?{executablePath:process.env.CHECK_BROWSER}:{})});
const url="http://127.0.0.1:"+server.address().port+"/";
const original=R.createGame(2,4,73);
try{
 if(!process.env.MERLIN_ONLY_NATIVE)for(const [auto,width,height] of [[false,1280,720],[true,390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:"reduce"});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
  await page.addInitScript(({auto,original})=>{
   if(!localStorage.getItem("merlin-battle-v1"))localStorage.setItem("merlin-battle-v1",JSON.stringify(original));
   localStorage.setItem("narbe-voice-settings",JSON.stringify({ttsEnabled:false}));
   localStorage.setItem("narbe-scan-settings",JSON.stringify({autoScan:auto,inputSensitivityIndex:0,scanSpeedIndex:0,parking:"off",waitForSpeech:false}));
  },{auto,original});
  await page.goto(url);
  const title=t=>page.waitForFunction(t=>document.querySelector("#title")?.textContent===t,t);
  async function choose(id){
   await page.locator('#choices button[data-id="'+id+'"]').waitFor({state:"attached"});
   if(auto)await page.waitForFunction(id=>document.querySelector("#game").dataset.choiceSelected===id,id,{timeout:20000});
   else for(let i=0;i<25;i++){
    if(await page.locator("#game").getAttribute("data-choice-selected")===id)break;
    await page.keyboard.press("Space");await page.waitForTimeout(100);
   }
   assert.equal(await page.locator("#game").getAttribute("data-choice-selected"),id,id);
   await page.keyboard.press("Enter");await page.waitForTimeout(100);
  }
  await title("The ancient clearing");await choose("how");await choose("trials");await title("Spell Trials");
  await choose("trial-illusion");await choose("hint");await choose("cast");await choose("square-3-5");await choose("yes");await title("Try again");
  await choose("retry");await choose("cast");await choose("pause");await title("Trial paused");await choose("continue");await choose("square-3-3");await choose("yes");await title("Trial complete");await choose("trials");
  for(const id of ["raise","subversion"]){
   await choose("trial-"+id);await choose("cast");await choose("square-3-3");await choose("yes");await title("Trial complete");await choose("trials");
  }
  assert.match(await page.locator("#message").textContent(),/3 of 6 completed/);
  await choose("trial-page");await choose("trial-mounted");await choose("cast");await choose("square-3-3");await choose("yes");await title("Trial complete");await choose("trials");
  await choose("trial-undead");await choose("cast-Magic Shield");await choose("square-1-4");await choose("yes");await title("Try again");
  await choose("retry");await choose("cast-Magic Sword");await choose("square-1-4");await choose("cancel");await choose("square-1-4");await choose("yes");await title("Trial complete");await choose("trials");
  await choose("trial-alignment");await choose("cast-Law-2");await choose("square-1-4");await choose("yes");await title("Trial complete");assert.match(await page.locator("#message").textContent(),/80 percent/);await choose("trials");
  assert.match(await page.locator("#message").textContent(),/6 of 6 completed/);
  assert.deepEqual(JSON.parse(await page.evaluate(()=>localStorage.getItem("merlin-battle-v1"))),original);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem("merlin-options-v1")).solvedTrials),["illusion","raise","subversion","mounted","undead","alignment"]);
  await page.reload();await title("The ancient clearing");
  await choose("how");await choose("trials");assert.match(await page.locator("#message").textContent(),/6 of 6 completed/);
  await choose("back");await title("The ancient clearing");assert.deepEqual(JSON.parse(await page.evaluate(()=>localStorage.getItem("merlin-battle-v1"))),original);
  assert.deepEqual(errors,[]);await page.close();
  console.log("PASS spell trials "+(auto?"one switch":"two switches")+" "+width+"x"+height);
 }
 // Hub native keyboard handoff: trials are playable through Tab/Select,
 // with the Hub-profile battle and completion preferences isolated.
 const profile="0123456789abcdef0123456789abcdef",prefix="switch-hub-save-v1:"+profile+":merlin:";
 const p=await browser.newPage({viewport:{width:853,height:480},reducedMotion:"reduce"});
 await p.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
 await p.route(url+"switch/",r=>r.fulfill({contentType:"text/html",body:'<iframe title="Merlin" style="width:100%;height:95vh;border:0" src="/?hubKeyboard=1&hubProfile='+profile+'"></iframe>'}));
 await p.addInitScript(({prefix,original})=>{if(!localStorage.getItem(prefix+"battle"))localStorage.setItem(prefix+"battle",JSON.stringify(original));localStorage.setItem("narbe-voice-settings",JSON.stringify({ttsEnabled:false}));},{prefix,original});
 await p.goto(url+"switch/");
 const frame=await p.locator("iframe").elementHandle().then(e=>e.contentFrame());
 await frame.waitForFunction(()=>document.querySelector("#game")?.dataset.keyboardNavigation==="true"&&document.querySelector("#choices button"));
 await frame.locator("#choices button").first().focus();
 async function native(id){
  await frame.locator('#choices button[data-id="'+id+'"]').waitFor({state:"visible"});
  for(let n=0;n<20;n++){if(await frame.evaluate(()=>document.activeElement?.dataset.id)===id)break;await p.keyboard.press("Tab")}
  assert.equal(await frame.evaluate(()=>document.activeElement?.dataset.id),id);await p.keyboard.press("Enter");
 }
 await native("how");await native("trials");
 for(const id of ["illusion","raise","subversion"]){
  await native("trial-"+id);await native("cast");await native("square-3-3");await native("yes");
  assert.equal(await frame.locator("#title").textContent(),"Trial complete");await native("trials");
 }
 await native("trial-page");
 for(const [id,spell,point] of [["mounted","cast","square-3-3"],["undead","cast-Magic Sword","square-1-4"],["alignment","cast-Law-2","square-1-4"]]){
  await native("trial-"+id);await native(spell);await native(point);await native("yes");
  assert.equal(await frame.locator("#title").textContent(),"Trial complete");await native("trials");
 }
 assert.match(await frame.locator("#message").textContent(),/6 of 6 completed/);
 assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),prefix+"battle"),original);
 assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).solvedTrials,prefix+"options"),["illusion","raise","subversion","mounted","undead","alignment"]);
 assert.equal(await p.evaluate(()=>localStorage.getItem("merlin-options-v1")),null);
 await p.close();console.log("PASS Hub keyboard and profile isolation");
}finally{await browser.close();server.close()}
