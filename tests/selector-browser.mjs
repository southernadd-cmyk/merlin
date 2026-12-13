import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname } from "node:path";
import assert from "node:assert/strict";
import * as R from "../rules.mjs";
const root=resolve(".");
const server=createServer(async(req,res)=>{try{const p=resolve(root,"."+new URL(req.url,"http://localhost").pathname.replace(/\/$/,"/index.html"));if(!p.startsWith(root+"/"))throw Error("bad path");res.setHeader("Content-Type",({".html":"text/html",".mjs":"text/javascript",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml"})[extname(p)]||"application/octet-stream");res.end(await readFile(p))}catch{res.statusCode=404;res.end()}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const browser=await chromium.launch({args:["--no-sandbox","--enable-unsafe-swiftshader"]});
const url="http://127.0.0.1:"+server.address().port+"/";
const seed=R.createGame(2,4,4);seed.players[0].hand=["Giant Rat"];
async function press(page,key){await page.waitForTimeout(80);await page.keyboard.press(key);await page.waitForTimeout(80)}
const check=async(page,selector,expected)=>{await page.waitForFunction(([s,t])=>document.querySelector(s)?.textContent.includes(t),[selector,expected]);};
try{for(const [width,height] of [[1440,900],[390,844],[806,360]]){
 const page=await browser.newPage({viewport:{width,height}});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("https://cdn.jsdelivr.net/**",r=>r.abort());
 await page.addInitScript(s=>{localStorage.setItem("merlin-battle-v1",JSON.stringify(s));localStorage.setItem("narbe-voice-settings",JSON.stringify({ttsEnabled:false}));localStorage.setItem("narbe-scan-settings",JSON.stringify({autoScan:false,inputSensitivityIndex:0,scanSpeedIndex:1,parking:"off"}))},seed);
 await page.goto(url);
 await page.getByRole("button",{name:"Continue saved battle",exact:true}).click();
 await page.getByRole("button",{name:"Read battlefield",exact:true}).click();
 await check(page,"#title","Inspect battlefield");
 assert.equal(await page.locator("#game").getAttribute("data-choice-index"),"-1");
 await press(page,"Space");await check(page,"#board-current","Row 1");
 await press(page,"Enter");await check(page,"#title","row 1");
 await press(page,"Space");await check(page,"#board-current","Column 1");
 await press(page,"Enter");await check(page,"#title","Square information");
 await page.getByRole("button",{name:"Back to square",exact:true}).click();
 await check(page,"#board-current","Column 1");
 await page.screenshot({path:"artifacts/selector-"+width+"x"+height+".png"});
 const dimensions=await page.evaluate(()=>{const a=document.querySelector("#arena").getBoundingClientRect(),c=document.querySelector("#command").getBoundingClientRect(),b=document.querySelector("#board-controls").getBoundingClientRect();return {aw:a.width,ah:a.height,cw:c.width,ch:c.height,controlsBottom:b.bottom,commandBottom:c.bottom,scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight}});
 assert.ok(dimensions.aw*dimensions.ah>dimensions.cw*dimensions.ch,JSON.stringify(dimensions));
 assert.ok(dimensions.controlsBottom<=dimensions.commandBottom+1,JSON.stringify(dimensions));
 assert.ok(dimensions.scrollW<=width+1&&dimensions.scrollH<=height+1,JSON.stringify(dimensions));
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("merlin-battle-v1")).round),1);
 assert.deepEqual(errors,[]);
 await page.close();
 }}finally{await browser.close();server.close()}
