import {chromium} from "playwright";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,extname} from "node:path";
import assert from "node:assert/strict";
import * as R from "../rules.mjs";
const root=resolve(process.env.MERLIN_TEST_SITE||"_site");
const profile="0123456789abcdef0123456789abcdef";
const prefix="switch-hub-save-v1:"+profile+":merlin:";
const baseline=process.env.MERLIN_BASELINE==="1";
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,"http://localhost");
  if(url.pathname==="/switch/"){res.setHeader("Content-Type","text/html");res.end('<button id="launch" onclick="document.querySelector(\'iframe\').src=\'/merlin/?hubProfile='+profile+'\'">Launch</button><iframe style="width:100%;height:90vh;border:0"></iframe>');return}
  if(!url.pathname.startsWith("/merlin/"))throw Error("bad path");
  const p=resolve(root,"."+url.pathname.slice(7).replace(/\/$/,"/index.html"));
  if(!p.startsWith(root+"/"))throw Error("bad path");
  res.setHeader("Content-Type",({".html":"text/html",".mjs":"text/javascript",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".woff2":"font/woff2"})[extname(p)]||"application/octet-stream");res.end(await readFile(p));
 }catch{res.statusCode=404;res.end()}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const browser=await chromium.launch({executablePath:process.env.MERLIN_CHROMIUM||undefined,args:["--no-sandbox","--enable-unsafe-swiftshader"]});
try{
 async function start(seed,tts=false){
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
  await page.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
  await page.addInitScript(({prefix,seed,tts})=>{if(window===top){localStorage.setItem(prefix+"battle",JSON.stringify(seed));localStorage.setItem(prefix+"options",JSON.stringify({rivalAuto:true,rivalPace:1,soundMode:"Off"}));localStorage.setItem("narbe-voice-settings",JSON.stringify({ttsEnabled:tts}));localStorage.setItem("narbe-scan-settings",JSON.stringify({autoScan:false,parking:"off",inputSensitivityIndex:0}))}},{prefix,seed,tts});
  await page.goto("http://127.0.0.1:"+server.address().port+"/switch/");
  await page.locator("#launch").click();
  const frame=await page.locator("iframe").elementHandle().then(e=>e.contentFrame());
  const choice=id=>frame.locator('#choices button[data-id="'+id+'"]');
  const go=async(id)=>{await choice(id).waitFor({timeout:60000,state:"attached"});await frame.locator("#title").click();await page.waitForTimeout(110);for(let i=0;i<100;i++){if(await choice(id).evaluate(e=>e.classList.contains("scan"))){const prior=await frame.locator("#game").getAttribute("data-event-key");await page.keyboard.press("Enter");await frame.waitForFunction(key=>document.querySelector("#game").dataset.eventKey!==key,prior,{timeout:5000});await page.waitForTimeout(110);return}await page.keyboard.press("Space");await page.waitForTimeout(110)}throw Error("scan did not reach "+id)};
  const title=t=>frame.waitForFunction(t=>document.querySelector("#title")?.textContent.includes(t),t,{timeout:120000});
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),prefix+"battle");
  await choice("continue").click({timeout:60000});
  return {page,frame,choice,go,title,saved};
 }
 const seed=R.createGame(4,4,91);
 const expected=structuredClone(seed);R.beginMovement(expected);R.endRound(expected);
 const t=await start(seed);
 await t.choice("skip").click();await t.choice("yes").click();let begin=Date.now();await t.title("Move and fight");const cast=Date.now()-begin;
 await t.choice("end").click();await t.choice("yes").click();begin=Date.now();await t.title("Choose a spell");const move=Date.now()-begin;
 assert.deepEqual(await t.saved(),JSON.parse(JSON.stringify(expected)));
 console.log("NORMAL silent casting and movement elapsed ms",cast,move,"total",cast+move);
 await t.page.close();
 if(!baseline){
  const movement=R.createGame(4,4,91);movement.phase="move";const w=R.wizard(movement,0);w.x=4;w.y=4;w.remaining=4;
  const m=await start(movement);
  await m.go("army");await m.go("square-4-4");await m.go("move");
  const pick=async()=>{const id=await m.frame.locator('#choices button[data-id^="square-"]').first().getAttribute("data-id");await m.go(id);return id};
  const cell=await pick();await m.title("Move or attack?");const before=await m.saved();await m.go("cancel");assert.deepEqual(await m.saved(),before);
  await m.go(cell);await m.go("yes");await m.title("Action result");
  const after=await m.saved();assert.notDeepEqual(after,before);
  await m.go("again");await m.title("Destination");assert.deepEqual(await m.saved(),after);
  await pick();await m.title("Move or attack?");assert.deepEqual(await m.saved(),after);
  await m.go("cancel");assert.deepEqual(await m.saved(),after);
  await m.page.close();
  const v=await start(R.createGame(4,4,91),true);
  await v.frame.evaluate(()=>{const voice=window.NarbeVoiceManager,old=voice.speak;voice.speak=(text,...args)=>{if(!document.querySelector('[data-id="pause"]')?.textContent.includes("either switch"))return old(text,...args);let end;const finished=new Promise(r=>end=r);window.finishRival=()=>end({reason:"end",started:true});return {started:Promise.resolve(true),finished,cancel:()=>end({reason:"cancelled",started:true})}}});
  await v.choice("skip").click();await v.choice("yes").click();
  await v.frame.waitForFunction(()=>window.finishRival);
  const first=await v.saved();await v.page.waitForTimeout(750);assert.deepEqual(await v.saved(),first);
  await v.page.keyboard.down("Enter");await v.frame.evaluate(()=>window.finishRival());await v.page.waitForTimeout(750);assert.deepEqual(await v.saved(),first);
  await v.page.keyboard.up("Enter");await v.choice("resume").waitFor();assert.deepEqual(await v.saved(),first);
  await v.page.waitForTimeout(750);assert.deepEqual(await v.saved(),first);
  await v.choice("next").click();assert.notDeepEqual(await v.saved(),first);
  await v.page.close();
  console.log("PASS Hub-profile switch movement shortcut, cancel-first, Normal speech wait, held switch pause and manual continuation");
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
