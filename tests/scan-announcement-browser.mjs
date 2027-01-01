import {chromium} from "playwright";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,extname} from "node:path";
import assert from "node:assert/strict";
import * as R from "../rules.mjs";
const root=resolve(process.env.MERLIN_TEST_SITE||"_site");
const profile="0123456789abcdef0123456789abcdef",prefix="switch-hub-save-v1:"+profile+":merlin:";
const state=R.createGame(2,4,73);
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,"http://localhost");
 if(url.pathname==="/switch/"){res.setHeader("Content-Type","text/html");return res.end('<iframe title="Merlin" style="width:100vw;height:95vh;border:0" src="/?hubKeyboard=1&hubProfile='+profile+'"></iframe>')}
 try{const p=resolve(root,"."+url.pathname.replace(/\/$/,"/index.html"));if(!p.startsWith(root+"/"))throw Error("bad path");
 res.setHeader("Content-Type",({".html":"text/html",".mjs":"text/javascript",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".woff2":"font/woff2"})[extname(p)]||"application/octet-stream");
 res.end(await readFile(p))}catch{res.statusCode=404;res.end()}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const browser=await chromium.launch({args:["--no-sandbox","--enable-unsafe-swiftshader"],...(process.env.MERLIN_CHROMIUM?{executablePath:process.env.MERLIN_CHROMIUM}:{})});
const url="http://127.0.0.1:"+server.address().port+"/";
const wait=(p,fn,arg)=>p.waitForFunction(fn,arg,{timeout:25000});
try{
 for(const [auto,width,height] of [[false,1280,720],[true,390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:"reduce"});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
  await page.addInitScript(({auto,state})=>{
   localStorage.setItem("merlin-battle-v1",JSON.stringify(state));
   localStorage.setItem("narbe-voice-settings",JSON.stringify({ttsEnabled:false}));
   localStorage.setItem("narbe-scan-settings",JSON.stringify({autoScan:auto,inputSensitivityIndex:0,scanSpeedIndex:0,parking:"off",waitForSpeech:true,spaceBrake:true}));
   window.__speechMode="success";window.__speechLabels=[];window.__announcements=[];
   const v={name:"Local Test Voice",lang:"en-GB",localService:true};
   Object.defineProperty(window,"SpeechSynthesisUtterance",{value:class{constructor(text){this.text=text}}});
   Object.defineProperty(window,"speechSynthesis",{value:{getVoices:()=>[v],addEventListener(){},removeEventListener(){},cancel(){},speak(u){
    window.__speechLabels.push(u.text);
    if(window.__speechMode==="error")u.onerror?.();
    else if(window.__speechMode==="success"){u.onstart?.();queueMicrotask(()=>u.onend?.())}
   }}});
   new MutationObserver(records=>{if(records.some(r=>r.target.id==="scan-announcement"))window.__announcements.push(document.querySelector("#scan-announcement").textContent)}).observe(document,{childList:true,subtree:true});
  },{auto,state});
  await page.goto(url);
  const live=page.locator("#scan-announcement");
  await wait(page,()=>document.querySelector("#title")?.textContent==="The ancient clearing");
  assert.equal(await live.getAttribute("aria-live"),"polite");
  assert.equal(await live.getAttribute("aria-atomic"),"true");
  assert.equal(await live.getAttribute("data-scan-exclude"),"");
  assert.equal(await live.evaluate(e=>e.getBoundingClientRect().width),1);
  assert.equal(await live.evaluate(e=>e.tabIndex),-1);
  assert.equal(await page.locator("#scan-status").innerText(),"");
  // Root neutral remains a genuine non-choice.
  assert.equal(await page.locator("#game").getAttribute("data-choice-selected"),"park");
  assert.equal(await live.textContent(),"");
  if(!auto){await page.keyboard.press("Enter");assert.equal(await page.locator("#title").textContent(),"The ancient clearing")}
  async function mark(id,mode="fallback"){
   const target=page.locator('#choices button[data-id="'+id+'"]');await target.waitFor({state:"attached"});
   if(auto)await wait(page,id=>document.querySelector("#game").dataset.choiceSelected===id,id);
   else for(let n=0;n<30;n++){
    if(await page.locator("#game").getAttribute("data-choice-selected")===id)break;
    await page.keyboard.press("Space");await page.waitForTimeout(125);
   }
   assert.equal(await page.locator("#game").getAttribute("data-choice-selected"),id);
   const label=await target.getAttribute("aria-label")||await target.textContent();
   if(mode==="fallback")await wait(page,label=>document.querySelector("#scan-announcement").textContent===label,label);
   else{
    await wait(page,label=>window.__speechLabels.includes(label),label);
    assert.equal(await live.textContent(),"");
   }
   if(await page.locator("#board-controls").isVisible())assert.equal(await page.locator("#board-current").textContent(),label);
   return label;
  }
  async function choose(id,mode){await mark(id,mode);await page.keyboard.press("Enter");await page.waitForTimeout(120)}
  // Main menu and trial use the same switch-specific fallback.
  await choose("how");await choose("trials");await choose("trial-illusion");await choose("cast");
  await choose("square-3-3");await choose("yes");await wait(page,()=>document.querySelector("#title").textContent==="Trial complete");
  await choose("trials");await choose("back");
  await choose("continue");await choose("board");await choose("row-0");await choose("square-0-0");
  await wait(page,()=>document.querySelector("#title").textContent==="Square information");
  await choose("return");await choose("pause");await choose("settings");await mark("tts");
  const before=await live.textContent();assert.equal(before,"Text to Speech: Off");
  await page.keyboard.press("Enter");await wait(page,()=>document.querySelector('[data-id=tts]').textContent==="Text to Speech: On");
  assert.equal(await live.textContent(),"");
  // Both modes navigate with real successful built-in speech and no duplicate live label.
  await choose("back","speech");await choose("continue","speech");await choose("board","speech");await choose("row-0","speech");await choose("square-0-0","speech");
  await choose("return","speech");
  // A real failed-to-start/error ticket restores the same current label.
  await page.evaluate(()=>{window.__speechMode="error";window.__speechLabels=[];window.__announcements=[]});
  await mark("book");
  assert.equal(await live.textContent(),"Spellbook");
  // A redraw of the same highlighted item, including braking, cannot repeat it.
  if(auto){
   await page.keyboard.press("Space");await page.waitForTimeout(150);
   assert.equal(await page.locator("#game").getAttribute("data-choice-state"),"paused");
   assert.equal(await live.textContent(),"Spellbook");
   assert.equal(await page.evaluate(()=>window.__announcements.filter(t=>t==="Spellbook").length),1);
  }
  assert.deepEqual(JSON.parse(await page.evaluate(()=>localStorage.getItem("merlin-battle-v1"))),state);
  assert.deepEqual(errors,[]);
  await page.close();console.log("PASS scanned live region, trial, board, Settings, TTS success/error — "+(auto?"one":"two")+" switch");
 }
 // In native keyboard mode the browser's real focus is the announcement source.
 const page=await browser.newPage();
 await page.addInitScript(({state,prefix})=>{localStorage.setItem(prefix+"battle",JSON.stringify(state));localStorage.setItem("narbe-voice-settings",JSON.stringify({ttsEnabled:false}))},{state,prefix});
 await page.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
 await page.goto(url+"switch/");
 const frame=await page.locator("iframe").elementHandle().then(e=>e.contentFrame());
 await wait(frame,()=>document.querySelector("#game")?.dataset.keyboardNavigation==="true"&&document.querySelector("#choices button"));
 const live=frame.locator("#scan-announcement");assert.equal(await live.isVisible(),false);
 await frame.locator("#choices button").first().focus();await page.keyboard.press("Tab");
 assert.equal(await live.textContent(),"");
 await page.close();console.log("PASS no live-region duplicate for native keyboard focus");
}finally{await browser.close();server.close()}
