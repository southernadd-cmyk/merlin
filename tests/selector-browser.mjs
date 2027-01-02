import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname } from "node:path";
import assert from "node:assert/strict";
import * as R from "../rules.mjs";
const root=resolve(process.env.MERLIN_TEST_SITE||".");
const server=createServer(async(req,res)=>{try{const p=resolve(root,"."+new URL(req.url,"http://localhost").pathname.replace(/\/$/,"/index.html"));if(!p.startsWith(root+"/"))throw Error("bad path");res.setHeader("Content-Type",({".html":"text/html",".mjs":"text/javascript",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".woff2":"font/woff2"})[extname(p)]||"application/octet-stream");res.end(await readFile(p))}catch{res.statusCode=404;res.end()}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const browser=await chromium.launch({executablePath:process.env.MERLIN_CHROMIUM||undefined,args:["--no-sandbox","--enable-unsafe-swiftshader"]});
const url="http://127.0.0.1:"+server.address().port+"/";
const seed=R.createGame(2,4,4);seed.players[0].hand=["Giant Rat","Wall"];
async function press(page,key){await page.waitForTimeout(80);await page.keyboard.press(key);await page.waitForTimeout(80)}
const check=async(page,selector,expected)=>{await page.waitForFunction(([s,t])=>document.querySelector(s)?.textContent.includes(t),[selector,expected]);};
try{
 {const page=await browser.newPage();await page.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
 await page.addInitScript(s=>{localStorage.setItem("merlin-battle-v1",JSON.stringify(s));localStorage.setItem("narbe-voice-settings",JSON.stringify({ttsEnabled:false}))},seed);
 await page.goto(url);await page.waitForFunction(()=>document.querySelector("#game").dataset.demo==="true");
 assert.match(await page.locator("#summary").textContent(),/Demo.*8 wizards/);
 await page.waitForFunction(()=>Number(document.querySelector("#game").dataset.demoEvent)>0);
 const before=await page.evaluate(()=>localStorage.getItem("merlin-battle-v1"));assert.deepEqual(JSON.parse(before),seed);
 await page.locator('[data-id="continue"]').click();assert.equal(await page.locator("#game").getAttribute("data-demo"),"false");
 assert.deepEqual(JSON.parse(await page.evaluate(()=>localStorage.getItem("merlin-battle-v1"))),seed);
 await page.close()}
 // The optional inspection context is reachable via the existing manual
 // Next/Select board journey, read-only, and retains the same three choices.
 for(const [width,height] of [[1440,900],[806,360]]){
 const page=await browser.newPage({viewport:{width,height}});
 const state=R.createGame(2,4,7),merlin=R.wizard(state,0);
 Object.assign(merlin,{x:0,y:0});
 state.units.push({...R.spells["Giant Rat"],id:state.nextId++,owner:1,x:1,y:0,illusion:true});
 await page.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
 await page.addInitScript(s=>{localStorage.setItem("merlin-battle-v1",JSON.stringify(s));localStorage.setItem("narbe-voice-settings",JSON.stringify({ttsEnabled:false}));localStorage.setItem("narbe-scan-settings",JSON.stringify({autoScan:false,inputSensitivityIndex:0,scanSpeedIndex:1,parking:"off"}));localStorage.setItem("merlin-options-v1",JSON.stringify({large:true}))},state);
 await page.goto(url);
 await page.getByRole("button",{name:"Continue saved battle",exact:true}).click();
 await page.getByRole("button",{name:"Read battlefield",exact:true}).click();
 await press(page,"Space");await check(page,"#board-current","Return to game");await press(page,"Enter");await check(page,"#title","Choose a spell");
 await page.getByRole("button",{name:"Read battlefield",exact:true}).click();
 await press(page,"Space");await press(page,"Space");await check(page,"#board-current","Row 1");
 await press(page,"Enter");await press(page,"Space");await check(page,"#board-current","Return to game");await press(page,"Enter");await check(page,"#title","Choose a spell");
 await page.getByRole("button",{name:"Read battlefield",exact:true}).click();
 await press(page,"Space");await press(page,"Space");await check(page,"#board-current","Row 1");
 await press(page,"Enter");await press(page,"Space");await press(page,"Space");await check(page,"#board-current","Column 1");
 await press(page,"Enter");await check(page,"#title","Square information");await check(page,"#message","Giant Rat B1 (melee)");
 assert.equal(await page.locator("#choices button").count(),3);
 assert.ok(!(/illusion/i.test(await page.locator("#message").textContent())));
 await page.getByRole("button",{name:"Back to square",exact:true}).click();await check(page,"#board-current","Column 1");
 await press(page,"Space");await check(page,"#board-current","Column 2");
 await press(page,"Enter");await check(page,"#title","Square information");await check(page,"#message","Direct melee threat to Merlin with fresh moves.");
 assert.ok(!(/illusion/i.test(await page.locator("#message").textContent())));
 await page.getByRole("button",{name:"Return to game",exact:true}).click();await check(page,"#title","Choose a spell");
 assert.deepEqual(JSON.parse(await page.evaluate(()=>localStorage.getItem("merlin-battle-v1"))),state);
 await page.close();
 }

 // A 320×256 CSS-pixel Hub host leaves roughly 312×167 in the game.
 // Check the visible board picker, not its intentionally hidden internal
 // buttons. Actual switch selection must reveal commands without scrolling.
 for(const auto of [false,true]){
  const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:"reduce"});
  await page.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
  await page.addInitScript(auto=>{
   localStorage.setItem("merlin-options-v1",JSON.stringify({count:2,level:1,soundMode:"Off"}));
   localStorage.setItem("narbe-voice-settings",JSON.stringify({ttsEnabled:false}));
   localStorage.setItem("narbe-scan-settings",JSON.stringify({autoScan:auto,inputSensitivityIndex:0,scanSpeedIndex:0,parking:"off"}));
  },auto);
  await page.goto(url);await check(page,"#title","The ancient clearing");
  async function chosen(id,verify=false){
   const matched=()=>page.locator("#game").getAttribute("data-choice-selected").then(x=>x===id);
   if(auto)await page.waitForFunction(id=>document.querySelector("#game").dataset.choiceSelected===id,id,{timeout:45000});
   else for(let n=0;n<50&&!await matched();n++)await press(page,"Space");
   assert.equal(await matched(),true,id+" reachable by switch");
   if(verify){
    const current=await page.locator("#game").evaluate(e=>e.classList.contains("board-picker"));
    const el=current?page.locator("#board-current"):page.locator('#choices [data-id="'+id+'"]');
    const geometry=await el.evaluate(e=>{
     const r=e.getBoundingClientRect(),deck=document.querySelector("#command").getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
     return {inside:r.top>=Math.max(deck.top,0)-2&&r.bottom<=Math.min(deck.bottom,innerHeight)+2&&r.left>=0&&r.right<=innerWidth+1,
      labelFits:e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1,hit:hit===e||e.contains(hit),width:r.width,height:r.height};
    });
    assert.ok(geometry.inside&&geometry.labelFits&&geometry.hit&&geometry.width>=24&&geometry.height>=64,id+" "+JSON.stringify(geometry));
   }
   await press(page,"Enter");
  }
  await chosen("new");await chosen("start");await check(page,"#title","Choose a spell");
  const before=await page.evaluate(()=>localStorage.getItem("merlin-battle-v1"));
  await page.setViewportSize({width:312,height:167});
  await chosen("board",true);await check(page,"#title","Inspect battlefield");
  await chosen("back",true);await check(page,"#title","Choose a spell");
  assert.equal(await page.evaluate(()=>localStorage.getItem("merlin-battle-v1")),before,"Inspection still read-only");
  await chosen("pause",true);await check(page,"#title","Paused");
  assert.ok(await page.locator("#arena").evaluate(e=>e.getBoundingClientRect().height>=100),"Real board remains available above the commands");
  await page.close();
 }
 // Quick moves never change the underlying engine or commit attacks/dangerous
 // steps. After a safe square they immediately offer the next destination.
 {const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:"reduce"});
 const state=R.createGame(2,4,42);state.phase="move";
 const orc={...R.spells.Orc,id:state.nextId++,owner:0,x:3,y:4,remaining:3};
 state.units.push(orc,{...R.spells["Giant Rat"],id:state.nextId++,owner:1,x:6,y:4,remaining:0});
 const expected=structuredClone(state);R.move(expected,orc.id,{x:4,y:4});
 await page.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
 await page.addInitScript(s=>{localStorage.setItem("merlin-battle-v1",JSON.stringify(s));localStorage.setItem("merlin-options-v1",JSON.stringify({quickMove:true,soundMode:"Off"}));localStorage.setItem("narbe-voice-settings",JSON.stringify({ttsEnabled:false}));localStorage.setItem("narbe-scan-settings",JSON.stringify({autoScan:false,parking:"off"}))},state);
 await page.goto(url);
 const hit=async id=>{
  const c=page.locator('#choices button[data-id="'+id+'"]');await c.waitFor({state:"attached"});
  for(let i=0;i<40;i++){if(await c.evaluate(e=>e.classList.contains("scan"))){await press(page,"Enter");return}await press(page,"Space")}
  throw Error("Could not scan "+id);
 },saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("merlin-battle-v1")));
 await hit("continue");await hit("army");await hit("square-3-4");await hit("move");
 await hit("square-4-4");await check(page,"#title","Destination");await check(page,"#message","Orc moves to E5");
 assert.deepEqual(await saved(),JSON.parse(JSON.stringify(expected)));
 await hit("square-5-4");await check(page,"#title","Move or attack?");
 assert.deepEqual(await saved(),JSON.parse(JSON.stringify(expected)),"Dangerous adjacent movement must wait for confirmation");
 await hit("cancel");await hit("back");await check(page,"#title","Orc");
 await page.close();}
 // Optional animations must never block the first interactive choices.
 {const page=await browser.newPage();let release;const gate=new Promise(r=>release=r);
 await page.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
 await page.route(/\/anim-.*\.png$/,async route=>{await gate;await route.continue()});
 try{
  const requested=page.waitForRequest(/\/anim-merlin-cast\.png$/);
  await page.goto(url,{waitUntil:"commit"});
  await Promise.all([requested,page.locator('#choices button[data-id=new]').waitFor()]);
  await page.locator('#choices button[data-id=how]').click();
  await check(page,"#title","How to Play");
  release();
  await page.waitForFunction(async()=>{const {paintAnimation}=await import("./animation-banks.mjs");
   return paintAnimation(document.createElement("canvas").getContext("2d"),"Merlin",0,{action:"cast",progress:0})});
 }finally{release();await page.close()}}
 // Keep real title and setup choices available while the full battle arts
 // wait. A cancelled start must never change the saved game; a second
 // selection starts automatically as soon as the art arrives.
 {const page=await browser.newPage();let release;const gate=new Promise(r=>release=r);
 let animationRequests=0;page.on("request",r=>{if(/\/anim-.*\.png$/.test(r.url()))animationRequests++});
 await page.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
 await page.route(/\/(humanoids|animals|mounts|flying|dragons|undead|spell-atlas|wall-autotiles|fire-autotiles|blob-autotiles)\.png$/,async route=>{await gate;await route.continue()});
 try{await page.goto(url,{waitUntil:"commit"});await check(page,"#title","The ancient clearing");
 await page.locator('[data-id="new"]').click();await check(page,"#title","Prepare for battle");
 await page.locator('[data-id="start"]').click();await check(page,"#title","Preparing the battlefield");
 assert.equal(await page.locator("#choices button").count(),1);
 assert.equal(await page.evaluate(()=>localStorage.getItem("merlin-battle-v1")),null);
 await page.locator('[data-id="cancel"]').click();await check(page,"#title","Prepare for battle");
 assert.equal(await page.evaluate(()=>localStorage.getItem("merlin-battle-v1")),null);
 await page.locator('[data-id="start"]').click();await check(page,"#title","Preparing the battlefield");
 assert.equal(animationRequests,0,"Optional animation banks must not compete with pending battle atlases");
 release();await check(page,"#title","Choose a spell");
 assert.equal(await page.evaluate(async()=>await (await import("./scene.mjs")).approvedArtReady),true);
 assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem("merlin-battle-v1")).round===1));
 }finally{release();await page.close()}}
 for(const [width,height] of [[1440,900],[390,844],[806,360],[1755,790],[1404,632],[1170,526]]){
 const page=await browser.newPage({viewport:{width,height}});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
 await page.addInitScript(s=>{localStorage.setItem("merlin-battle-v1",JSON.stringify(s));localStorage.setItem("narbe-voice-settings",JSON.stringify({ttsEnabled:false}));localStorage.setItem("narbe-scan-settings",JSON.stringify({autoScan:false,inputSensitivityIndex:0,scanSpeedIndex:1,parking:"off"}))},seed);
 await page.goto(url);
 const approved=await page.evaluate(async()=>{const {approvedArtReady,sprite}=await import("./scene.mjs");const {spriteMap}=await import("./approved-sprites.mjs");const ok=await approvedArtReady;return {ok,missing:Object.keys(spriteMap).filter((name,i)=>sprite({name,id:-100,owner:0,wizard:i<8}).dataset.approved!=="true")}});assert.equal(approved.ok,true,"Approved PNG atlases must load from the served deployment");assert.deepEqual(approved.missing,[],"No approved roster member may silently fall back to old artwork");
 const spellCheck=await page.evaluate(async()=>{const {spellArt,terrainArt,paintSpellArt,paintTerrainArt}=await import("./approved-spells.mjs");const c=document.createElement("canvas");c.width=c.height=96;const p=c.getContext("2d");const valid=fn=>{p.clearRect(0,0,96,96);return fn()&&p.getImageData(0,0,96,96).data.some((v,i)=>i%4===3&&v>0)};return {spells:Object.keys(spellArt).filter(n=>valid(()=>paintSpellArt(p,n,0,0,96))).length,tiles:Object.keys(terrainArt).flatMap(n=>Array.from({length:16},(_,m)=>valid(()=>paintTerrainArt(p,n,m,0,0,96)))).filter(Boolean).length}});assert.deepEqual(spellCheck,{spells:28,tiles:48});
 await page.evaluate(async()=>{for(const font of ['Germania One','Space Grotesk']){const faces=await document.fonts.load('24px "'+font+'"');if(!faces.length||faces.some(f=>f.status!=="loaded"))throw Error("Missing local font "+font)};await document.fonts.ready});
 assert.equal(await page.title(),"MERLIN - The Battle of Camlann");assert.equal(await page.locator(".brand h1").getAttribute("aria-label"),"MERLIN - The Battle of Camlann");assert.equal(await page.locator(".brand-subtitle").textContent(),"The Battle of Camlann");
 assert.equal(await page.locator("#summary").evaluate(e=>getComputedStyle(e).textAlign),"right");assert.equal(await page.locator("#phase-label").evaluate(e=>getComputedStyle(e).textAlign),"right");
 if(width>=1200&&height>=680){const bounds=await page.evaluate(()=>{const h=document.querySelector("header").getBoundingClientRect(),l=document.querySelector(".brand h1").getBoundingClientRect();return {top:l.top-h.top,bottom:h.bottom-l.bottom,delta:Math.abs((l.top+l.bottom-h.top-h.bottom)/2)}});assert.ok(bounds.top>=0&&bounds.bottom>=0&&bounds.delta<=8,JSON.stringify(bounds));}
 const ribbon=await page.evaluate(()=>({header:getComputedStyle(document.querySelector("header")).backgroundImage,brand:getComputedStyle(document.querySelector(".brand"),"::before").display,phase:getComputedStyle(document.querySelector("#phase-label")).backgroundImage}));assert.ok(ribbon.header.includes("linear-gradient")&&ribbon.brand==="none"&&ribbon.phase==="none",JSON.stringify(ribbon));
 assert.ok((await page.locator(".brand h1").evaluate(e=>getComputedStyle(e).backgroundImage)).includes("masthead-gold.svg"));
 await page.evaluate(async()=>{const im=new Image();im.src="masthead-gold.svg";await im.decode();if(!im.naturalWidth)throw Error("Missing masthead texture")});
 const masthead=await page.evaluate(()=>{const b=document.querySelector(".brand").getBoundingClientRect(),h=document.querySelector(".brand h1").getBoundingClientRect();return {plate:b.height,logo:h.height,left:h.left,right:h.right,width:innerWidth}});
 assert.ok(masthead.logo<=masthead.plate+1&&masthead.left>=0&&masthead.right<=masthead.width,JSON.stringify(masthead));
 assert.equal(await page.locator(".brand h1").evaluate(e=>getComputedStyle(e).textAlign),"left");
 assert.ok(await page.locator(".brand h1").evaluate(e=>e.getBoundingClientRect().left-e.parentElement.getBoundingClientRect().left<=16),"Logo must start at left edge of plaque");
 assert.equal(await page.locator(".portrait-plaque").count(),0);
 const plaqueVariants=await page.locator("#choices button").evaluateAll(es=>es.map(e=>getComputedStyle(e).getPropertyValue("--plaque-normal").trim()));
 assert.equal(new Set(plaqueVariants).size,3,JSON.stringify(plaqueVariants));
 assert.ok(plaqueVariants.every(v=>/command-plaque-[abc]\.svg/.test(v)));
 assert.ok((await page.locator(".brand h1").evaluate(e=>getComputedStyle(e).fontFamily)).includes("Germania One"));assert.ok((await page.locator("#title").evaluate(e=>getComputedStyle(e).fontFamily)).includes("Germania One"));assert.ok((await page.locator("#message").evaluate(e=>getComputedStyle(e).fontFamily)).includes("Space Grotesk"));
 if(width===1440){
 const original=await page.evaluate(()=>localStorage.getItem("merlin-battle-v1"));
 const ink=await page.evaluate(async()=>{const {paintAttack}=await import("/attack-effects.mjs"),c=document.createElement("canvas");c.width=200;c.height=100;const ctx=c.getContext("2d");return ["melee","ranged"].map(kind=>{ctx.clearRect(0,0,200,100);paintAttack(ctx,kind,[30,50],[130,50],.4,40);return ctx.getImageData(0,0,200,100).data.some((v,i)=>i%4===3&&v>0)})});assert.deepEqual(ink,[true,true],"Both physical attack effects must draw visible pixels");
 const click=async id=>page.locator('#choices button[data-id="'+id+'"]').click();
 const chooseSquare=async()=>{
   for(let depth=0;depth<2;depth++){
     await page.locator("#board-current").waitFor({state:"visible"});
     let selected=false;
     for(let n=0;n<20;n++){
       const label=await page.locator("#board-current").textContent();
       if(/^(Row \d+|Column \d+)/i.test(label||"")){await page.locator("#board-current").click();selected=true;break}
       await page.locator("#board-next").click();
     }
     assert.ok(selected,"Tutorial must expose a legal board selection");
     if(await page.locator('#choices button[data-id="yes"]').count())return;
   }
   throw Error("Tutorial board selection did not reach confirmation");
 };
 await click("how");await click("practice");await check(page,"#title","Tutorial 1/5");
 await click("next");await click("cast");await chooseSquare();
 await click("yes");await check(page,"#title","Tutorial 3/5");
 await click("move");await chooseSquare();
 await click("yes");await check(page,"#title","Tutorial 4/5");
 await click("attack");await chooseSquare();await click("yes");await check(page,"#title","Tutorial 5/5");assert.equal(await page.locator("#game").getAttribute("data-attack-kind"),"melee");const attackOrigin=JSON.parse(await page.locator("#game").getAttribute("data-effect-origin"));assert.ok(Number.isInteger(attackOrigin.id)&&Number.isInteger(attackOrigin.x));await page.waitForTimeout(240);await page.screenshot({path:"artifacts/mb09-tutorial-attack.png"});await click("done");
 assert.equal(await page.evaluate(()=>localStorage.getItem("merlin-battle-v1")),original,"Tutorial must preserve saved battle");
 }
 if(width===1440){
 const all=await page.evaluate(async()=>{const {categories,categorySpells,libraryPages}=await import("/spell-library.mjs");const {spells}=await import("/spell-data.mjs");return {listed:categories.flatMap(categorySpells).map(p=>p.name),expected:Object.values(spells).filter(p=>p.implemented).map(p=>p.name),complete:Object.values(spells).filter(p=>p.implemented).every(p=>libraryPages(p.name).every(s=>s.length>0))}});
 assert.deepEqual(all.listed.sort(),all.expected.sort());assert.ok(all.complete);
 await page.locator('[data-id="library"]').click();await check(page,"#title","Spell Library");
 await page.locator('[data-id="category-0"]').click();await page.locator('[data-id="library-Bat"]').click();await check(page,"#message","80%");
 assert.equal(await page.locator("#wizard-portrait").isVisible(),true);
 await page.locator('[data-id="next"]').click();await check(page,"#message","Combat 1");
 await page.locator('[data-id="back"]').click();await page.locator('[data-id="back"]').click();await page.locator('[data-id="back"]').click();
 }
 assert.equal(await page.locator("#caption").isVisible(),false,"No decorative location label on the battlefield");
 const spellStyles=await page.evaluate(async()=>{const {spellStyle,paintSpell}=await import("/spell-effects.mjs");return ["Magic Bolt","Lightning","Dark Power","Justice","Magic Fire","Disbelieve","Raise Dead"].map(n=>{const c=document.createElement("canvas");c.width=c.height=100;paintSpell(c.getContext("2d"),n,[15,15],[75,75],.4,30);return {kind:spellStyle(n).kind,signature:c.toDataURL()}})});assert.equal(new Set(spellStyles.map(s=>s.kind)).size,7);assert.equal(new Set(spellStyles.map(s=>s.signature)).size,7);
 const deathPoses=await page.evaluate(async()=>{const {deathPose}=await import("/scene.mjs");return [deathPose(0),deathPose(1),deathPose(.5,true),deathPose(2)]});
 assert.equal(deathPoses[0].opacity,1);assert.equal(deathPoses[1].opacity,0);assert.equal(deathPoses[1].angle,Math.PI/2);assert.equal(deathPoses[2].angle,0);assert.equal(deathPoses[3].opacity,0);
 const scales=await page.evaluate(async()=>{const {creatureScale}=await import("/scene.mjs");return ["Green Dragon","Red Dragon","Golden Dragon","Giant","Ogre","Hydra","Goblin"].map(name=>creatureScale({name}))});
 assert.deepEqual(scales,[1.55,1.55,1.55,1.25,1.25,1.25,.98]);
 const wizardReview=await page.evaluate(async()=>{const {wizardArtReady,wizardBase}=await import("/lpc-wizards.mjs");const {paintWizard}=await import("/pixel-art.mjs");if(!await wizardArtReady)throw Error("LPC wizard decode failed");return Array.from({length:8},(_,owner)=>{const c=document.createElement("canvas");c.width=c.height=32;const p=c.getContext("2d");if(!wizardBase(p,owner))throw Error("Missing LPC base "+owner);const base=c.toDataURL();p.clearRect(0,0,32,32);paintWizard(p,{owner,equipment:{}});return {owner,base,signature:c.toDataURL()}})});
 assert.equal(new Set(wizardReview.map(x=>x.base)).size,7);assert.equal(new Set(wizardReview.map(x=>x.signature)).size,8);
 if(width===1440){
 const bases=await page.evaluate(async()=>{const {ownership,paintOwnership}=await import("/ownership-bases.mjs");return ownership.map((id,i)=>{const c=document.createElement("canvas");c.width=c.height=64;const ctx=c.getContext("2d");paintOwnership(ctx,i,32,20,48,{contrast:true});const mono=c.toDataURL();ctx.clearRect(0,0,64,64);paintOwnership(ctx,i,32,20,48);return {name:id.name,color:id.color,shape:id.shape,mono,signature:c.toDataURL()}})});
 const layered=await page.evaluate(async()=>{const {groundedArt}=await import("/scene.mjs");const src=document.createElement("canvas");src.width=src.height=32;const p=src.getContext("2d");p.fillStyle="#ff00ff";p.fillRect(0,0,32,32);const c=groundedArt(src,{name:"Wizard",wizard:true,owner:0},false,false,1,true);const q=c.getContext("2d");return {body:Array.from(q.getImageData(48,60,1,1).data),base:Array.from(q.getImageData(48,77,1,1).data),size:[c.width,c.height]}});assert.deepEqual(layered.body,[255,0,255,255],"Creature body must remain unobscured");assert.deepEqual(layered.base,[67,139,199,255],"Foreground ownership colour must remain visible over opaque sprites");assert.deepEqual(layered.size,[96,112]);
 const exposed=await page.evaluate(async()=>{const {groundedArt}=await import("/scene.mjs");const a=document.createElement("canvas");a.width=a.height=32;const p=a.getContext("2d");p.fillStyle="#ff00ff";p.fillRect(0,0,32,32);return Array.from({length:8},(_,owner)=>{const c=groundedArt(a,{name:"Wizard",wizard:true,owner},true,false,1,true);return Array.from(c.getContext("2d").getImageData(26,66,44,22).data).join(",")})});assert.equal(new Set(exposed).size,8,"All foreground ownership shapes remain different in monochrome over opaque artwork");const widths=await page.evaluate(async()=>{const {paintOwnership}=await import("/ownership-bases.mjs");return [false,true].map(secondary=>{const c=document.createElement("canvas");c.width=c.height=96;const p=c.getContext("2d");paintOwnership(p,0,40,30,48,{secondary});const d=p.getImageData(0,0,96,96).data;let min=96,max=-1;for(let y=0;y<96;y++)for(let x=0;x<96;x++)if(d[(y*96+x)*4+3]>127){min=Math.min(min,x);max=Math.max(max,x)}return max-min+1})});assert.ok(widths[0]>=41&&widths[0]<=48,JSON.stringify(widths));assert.ok(widths[1]<widths[0]);
 const depth=await page.evaluate(async()=>{const {paintOwnership}=await import('/ownership-bases.mjs');const c=document.createElement('canvas');c.width=c.height=96;const p=c.getContext('2d');paintOwnership(p,0,40,30,48);const d=p.getImageData(0,0,96,96).data;let min=96,max=-1;for(let y=0;y<96;y++)for(let x=0;x<96;x++)if(d[(y*96+x)*4+3]>127){min=Math.min(min,y);max=Math.max(max,y)}return max-min+1});assert.ok(depth>=25&&depth<=30,'Screen-space Y depth: '+depth);const bounds=await page.evaluate(async()=>{const {paintOwnership}=await import("/ownership-bases.mjs");const results=[];for(const size of [16,24,48,64])for(const contrast of [false,true])for(const secondary of [false,true])for(let owner=0;owner<8;owner++){const c=document.createElement("canvas");c.width=c.height=128;const ctx=c.getContext("2d");paintOwnership(ctx,owner,64,64,size,{contrast,secondary});const pixels=ctx.getImageData(0,0,128,128).data;let minX=128,maxX=-1,minY=128,maxY=-1;for(let y=0;y<128;y++)for(let x=0;x<128;x++)if(pixels[(y*128+x)*4+3]>0){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}results.push({size,owner,contrast,secondary,minX,maxX,minY,maxY})}return results});for(const b of bounds){const lo=64-b.size/2,hi=64+b.size/2;assert.ok(b.minX>=lo&&b.minY>=lo&&b.maxX<hi&&b.maxY<hi&&b.maxX>=b.minX,JSON.stringify(b));}assert.equal(bases.length,8);for(const field of ["color","shape","mono","signature"])assert.equal(new Set(bases.map(x=>x[field])).size,8,field);
 await page.evaluate(items=>{const strip=document.createElement("div");strip.id="ownership-review";strip.style.cssText="position:fixed;left:12px;top:12px;z-index:9999;background:#68734b;padding:8px;display:grid;grid-template-columns:repeat(8,64px);gap:4px";for(const key of ["signature","mono"])for(const item of items){const im=new Image();im.src=item[key];im.alt=item.name;im.style.cssText="width:64px;height:64px";strip.append(im)}document.body.append(strip)},bases);
 await page.locator("#ownership-review").screenshot({path:"artifacts/mb11-ownership-bases.png"});await page.locator("#ownership-review").evaluate(e=>e.remove());
 }
 if(width===1440){
 const mounted=await page.evaluate(async()=>{const {sprite}=await import("/scene.mjs"),{saddlePositions}=await import("/mounted-art.mjs");return Object.keys(saddlePositions).flatMap(name=>Array.from({length:8},(_,owner)=>{const c=sprite({name,owner,id:-100}, {owner,equipment:owner===0?{weapon:"Magic Sword",armour:"Magic Armour"}:{}});const p=c.getContext("2d"),pixels=p.getImageData(0,0,48,48).data;return {name,owner,width:c.width,height:c.height,upper:p.getImageData(0,0,c.width,c.height===144?96:16).data.some((v,i)=>i%4===3&&v>0),signature:c.toDataURL()}}))});
 assert.equal(mounted.length,48);assert.ok(mounted.every(m=>[48,144].includes(m.width)&&m.height===m.width&&m.upper));assert.equal(new Set(mounted.map(m=>m.signature)).size,48);
 await page.evaluate(items=>{const g=document.createElement("div");g.id="mounted-review";g.style.cssText="position:fixed;left:12px;top:12px;z-index:9999;background:#e7cc98;padding:8px;display:grid;grid-template-columns:repeat(8,72px);gap:4px";for(const item of items){const im=new Image();im.src=item.signature;im.alt=item.name+" "+item.owner;im.style.cssText="width:72px;height:72px;background:#68734b;image-rendering:pixelated";g.append(im)}document.body.append(g)},mounted);
 await page.locator("#mounted-review").screenshot({path:"artifacts/mb10-mounted-wizards.png"});await page.locator("#mounted-review").evaluate(e=>e.remove());
 }
 if(width===1440){await page.evaluate(items=>{const strip=document.createElement("div");strip.id="wizard-review";strip.style.cssText="position:fixed;left:12px;top:12px;z-index:9999;background:#e7cc98;padding:12px;display:flex;gap:12px";for(const item of items){const im=new Image();im.src=item.signature;im.style.cssText="width:64px;height:64px;background:#68734b;image-rendering:pixelated";strip.append(im)}document.body.append(strip)},wizardReview);await page.locator("#wizard-review").screenshot({path:"artifacts/mb06a-wizard-review.png"});await page.locator("#wizard-review").evaluate(e=>e.remove())}
 const animals=await page.evaluate(async()=>{const {makeAnimalArt,animalNames}=await import("/lpc-animals.mjs");const art=makeAnimalArt();if(!await art.ready)throw Error("Animal artwork decode failed");const result=[];for(const name of animalNames){const c=document.createElement("canvas");c.width=c.height=32;const ctx=c.getContext("2d");if(!art.draw(ctx,name))throw Error("Missing "+name);const {data}=ctx.getImageData(0,0,32,32);let pixels=0,magenta=0;const colors=new Set();for(let i=0;i<data.length;i+=4)if(data[i+3]>32){pixels++;colors.add(data.slice(i,i+3).join(","));if(data[i]>220&&data[i+1]<80&&data[i+2]>115&&data[i]-data[i+1]>150&&data[i+2]-data[i+1]>90)magenta++}result.push({name,pixels,colors:colors.size,magenta,signature:c.toDataURL()})}return result});
 assert.deepEqual(animals.map(x=>x.name),["Dire Wolf","Bear","Lion","Giant Rat","Crocodile","Gorilla","Hydra","Manticore","Gryphon","Harpy"]);assert.ok(animals.every(x=>x.pixels>90&&x.pixels<850&&x.colors>5&&x.magenta===0),JSON.stringify(animals.map(({signature,...x})=>x)));assert.equal(new Set(animals.map(x=>x.signature)).size,10);
 // Save a real-size sample strip alongside the existing screenshot artifacts.
 if(width===1440){await page.evaluate(items=>{const strip=document.createElement("div");strip.id="animal-review";strip.style.cssText="position:fixed;left:12px;top:12px;z-index:9999;background:#e7cc98;padding:12px;display:flex;gap:12px;font:16px Georgia;color:#211a13";for(const item of items){const col=document.createElement("div"),im=new Image();im.src=item.signature;im.style.cssText="display:block;width:48px;height:48px;background:#68734b;image-rendering:pixelated";col.append(im,document.createTextNode(item.name));strip.append(col)}document.body.append(strip)},animals);await page.locator("#animal-review").screenshot({path:"artifacts/mb05j-animal-review.png"});await page.locator("#animal-review").evaluate(e=>e.remove())}
 const fantasy=await page.evaluate(async()=>{const {makeFantasyArt,fantasyNames}=await import("/fantasy-creatures.mjs");const art=makeFantasyArt();if(!await art.ready)throw Error("Fantasy artwork decode failed");const result=[];for(const name of fantasyNames){const c=document.createElement("canvas");c.width=c.height=32;const ctx=c.getContext("2d");if(!art.draw(ctx,name))throw Error("Missing "+name);const {data}=ctx.getImageData(0,0,32,32);let pixels=0,magenta=0;const colors=new Set();for(let i=0;i<data.length;i+=4)if(data[i+3]>32){pixels++;colors.add(data.slice(i,i+3).join(","));if(data[i]>220&&data[i+1]<80&&data[i+2]>115&&data[i]-data[i+1]>150&&data[i+2]-data[i+1]>90)magenta++}result.push({name,pixels,colors:colors.size,magenta,signature:c.toDataURL()})}return result});
 assert.deepEqual(fantasy.map(x=>x.name),["Goblin","Orc","Centaur","Unicorn"]);assert.ok(fantasy.every(x=>x.pixels>90&&x.pixels<850&&x.colors>5&&x.magenta===0),JSON.stringify(fantasy.map(({signature,...x})=>x)));assert.equal(new Set(fantasy.map(x=>x.signature)).size,4);
 // Save a real-size sample strip alongside the existing screenshot artifacts.
 if(width===1440){await page.evaluate(items=>{const strip=document.createElement("div");strip.id="fantasy-review";strip.style.cssText="position:fixed;left:12px;top:12px;z-index:9999;background:#e7cc98;padding:12px;display:flex;gap:12px;font:16px Georgia;color:#211a13";for(const item of items){const col=document.createElement("div"),im=new Image();im.src=item.signature;im.style.cssText="display:block;width:48px;height:48px;background:#68734b;image-rendering:pixelated";col.append(im,document.createTextNode(item.name));strip.append(col)}document.body.append(strip)},fantasy);await page.locator("#fantasy-review").screenshot({path:"artifacts/mb05c-fantasy-review.png"});await page.locator("#fantasy-review").evaluate(e=>e.remove())}
 const winged=await page.evaluate(async()=>{const {makeWingedArt,wingedNames}=await import("/winged-creatures.mjs");const art=makeWingedArt();if(!await art.ready)throw Error("Winged artwork decode failed");const result=[];for(const name of wingedNames){const c=document.createElement("canvas");c.width=c.height=32;const ctx=c.getContext("2d");if(!art.draw(ctx,name))throw Error("Missing "+name);const {data}=ctx.getImageData(0,0,32,32);let pixels=0,magenta=0;const colors=new Set();for(let i=0;i<data.length;i+=4)if(data[i+3]>32){pixels++;colors.add(data.slice(i,i+3).join(","));if(data[i]>220&&data[i+1]<80&&data[i+2]>115&&data[i]-data[i+1]>150&&data[i+2]-data[i+1]>90)magenta++}result.push({name,pixels,colors:colors.size,magenta,signature:c.toDataURL()})}return result});
 assert.deepEqual(winged.map(x=>x.name),["Pegasus","Red Dragon","Golden Dragon","Green Dragon"]);assert.ok(winged.every(x=>x.pixels>90&&x.pixels<850&&x.colors>5&&x.magenta===0),JSON.stringify(winged.map(({signature,...x})=>x)));assert.equal(new Set(winged.map(x=>x.signature)).size,4);
 // Save a real-size sample strip alongside the existing screenshot artifacts.
 if(width===1440){await page.evaluate(items=>{const strip=document.createElement("div");strip.id="winged-review";strip.style.cssText="position:fixed;left:12px;top:12px;z-index:9999;background:#e7cc98;padding:12px;display:flex;gap:12px;font:16px Georgia;color:#211a13";for(const item of items){const col=document.createElement("div"),im=new Image();im.src=item.signature;im.style.cssText="display:block;width:48px;height:48px;background:#68734b;image-rendering:pixelated";col.append(im,document.createTextNode(item.name));strip.append(col)}document.body.append(strip)},winged);await page.locator("#winged-review").screenshot({path:"artifacts/mb05d-winged-review.png"});await page.locator("#winged-review").evaluate(e=>e.remove())}
 const spirit=await page.evaluate(async()=>{const {makeSpiritArt,spiritNames}=await import("/spirit-creatures.mjs");const art=makeSpiritArt();if(!await art.ready)throw Error("Spirit artwork decode failed");const result=[];for(const name of spiritNames){const c=document.createElement("canvas");c.width=c.height=32;const ctx=c.getContext("2d");if(!art.draw(ctx,name))throw Error("Missing "+name);const {data}=ctx.getImageData(0,0,32,32);let pixels=0,magenta=0;const colors=new Set();for(let i=0;i<data.length;i+=4)if(data[i+3]>32){pixels++;colors.add(data.slice(i,i+3).join(","));if(data[i]>220&&data[i+1]<80&&data[i+2]>115&&data[i]-data[i+1]>150&&data[i+2]-data[i+1]>90)magenta++}result.push({name,pixels,colors:colors.size,magenta,signature:c.toDataURL()})}return result});
 assert.deepEqual(spirit.map(x=>x.name),["Vampire","Spectre","Wraith"]);assert.ok(spirit.every(x=>x.pixels>90&&x.pixels<850&&x.colors>5&&x.magenta===0),JSON.stringify(spirit.map(({signature,...x})=>x)));assert.equal(new Set(spirit.map(x=>x.signature)).size,3);
 // Save a real-size sample strip alongside the existing screenshot artifacts.
 if(width===1440){await page.evaluate(items=>{const strip=document.createElement("div");strip.id="spirit-review";strip.style.cssText="position:fixed;left:12px;top:12px;z-index:9999;background:#e7cc98;padding:12px;display:flex;gap:12px;font:16px Georgia;color:#211a13";for(const item of items){const col=document.createElement("div"),im=new Image();im.src=item.signature;im.style.cssText="display:block;width:48px;height:48px;background:#68734b;image-rendering:pixelated";col.append(im,document.createTextNode(item.name));strip.append(col)}document.body.append(strip)},spirit);await page.locator("#spirit-review").screenshot({path:"artifacts/mb05e-spirit-review.png"});await page.locator("#spirit-review").evaluate(e=>e.remove())}
 const humanoid=await page.evaluate(async()=>{const {makeHumanoidArt,humanoidNames}=await import("/lpc-humanoids.mjs");const art=makeHumanoidArt();if(!await art.ready)throw Error("Humanoid artwork decode failed");const result=[];for(const name of humanoidNames){const c=document.createElement("canvas");c.width=c.height=32;const ctx=c.getContext("2d");if(!art.draw(ctx,name))throw Error("Missing "+name);const {data}=ctx.getImageData(0,0,32,32);let pixels=0,magenta=0;const colors=new Set();for(let i=0;i<data.length;i+=4)if(data[i+3]>32){pixels++;colors.add(data.slice(i,i+3).join(","));if(data[i]>220&&data[i+1]<80&&data[i+2]>115&&data[i]-data[i+1]>150&&data[i+2]-data[i+1]>90)magenta++}result.push({name,pixels,colors:colors.size,magenta,signature:c.toDataURL()})}return result});
 assert.deepEqual(humanoid.map(x=>x.name),["Giant","Ogre","Elf","Faun"]);assert.ok(humanoid.every(x=>x.pixels>90&&x.pixels<850&&x.colors>5&&x.magenta===0),JSON.stringify(humanoid.map(({signature,...x})=>x)));assert.equal(new Set(humanoid.map(x=>x.signature)).size,4);
 // Save a real-size sample strip alongside the existing screenshot artifacts.
 if(width===1440){await page.evaluate(items=>{const strip=document.createElement("div");strip.id="humanoid-review";strip.style.cssText="position:fixed;left:12px;top:12px;z-index:9999;background:#e7cc98;padding:12px;display:flex;gap:12px;font:16px Georgia;color:#211a13";for(const item of items){const col=document.createElement("div"),im=new Image();im.src=item.signature;im.style.cssText="display:block;width:48px;height:48px;background:#68734b;image-rendering:pixelated";col.append(im,document.createTextNode(item.name));strip.append(col)}document.body.append(strip)},humanoid);await page.locator("#humanoid-review").screenshot({path:"artifacts/mb05g-humanoid-review.png"});await page.locator("#humanoid-review").evaluate(e=>e.remove())}
 const undead=await page.evaluate(async()=>{const {makeUndeadArt,undeadNames}=await import("/lpc-undead.mjs");const art=makeUndeadArt();if(!await art.ready)throw Error("LPC undead decoding/compositing failed");const result=[];for(const name of undeadNames){const c=document.createElement("canvas");c.width=c.height=32;const ctx=c.getContext("2d");if(!art.draw(ctx,name))throw Error("Missing "+name);const {data}=ctx.getImageData(0,0,32,32);let pixels=0;const colors=new Set();for(let i=0;i<data.length;i+=4)if(data[i+3]>32){pixels++;colors.add(data.slice(i,i+3).join(","))}result.push({name,pixels,colors:colors.size,signature:c.toDataURL()})}return result});
 assert.deepEqual(undead.map(x=>x.name),["Skeleton","Zombie"]);assert.ok(undead.every(x=>x.pixels>100&&x.colors>5));assert.notEqual(undead[0].signature,undead[1].signature);
 const art=await page.evaluate(async()=>{const {lpcData}=await import("/lpc-decorations.mjs");const im=new Image();im.src=lpcData;await im.decode();return [im.naturalWidth,im.naturalHeight]});assert.deepEqual(art,[128,32]);
 const atlas=await page.evaluate(async()=>{const {creatureAtlas,atlasSlots}=await import("/lpc-creatures.mjs");const im=new Image();im.src=creatureAtlas;await im.decode();const c=document.createElement("canvas");c.width=256;c.height=32;const ctx=c.getContext("2d");ctx.drawImage(im,0,0);return {size:[im.naturalWidth,im.naturalHeight],cells:Object.values(atlasSlots).map(i=>ctx.getImageData(i*32,0,32,32).data.some((v,j)=>j%4===3&&v>0))}});assert.deepEqual(atlas.size,[256,32]);assert.ok(atlas.cells.every(Boolean));
 const mounts=await page.evaluate(async()=>{const {mountAtlas}=await import("/lpc-mounts.mjs");const im=new Image();im.src=mountAtlas;await im.decode();const c=document.createElement("canvas");c.width=160;c.height=32;const ctx=c.getContext("2d");ctx.drawImage(im,0,0);return {size:[im.naturalWidth,im.naturalHeight],cells:[0,1,2,3,4].map(i=>ctx.getImageData(i*32,0,32,32).data.some((v,j)=>j%4===3&&v>0))}});assert.deepEqual(mounts.size,[160,32]);assert.ok(mounts.cells.every(Boolean));
 // Verify the supplied illustration is a decodable independent asset and
 // the menu remains real accessible buttons, not a composited screenshot.
 const portrait=await page.evaluate(async()=>{const xml=new DOMParser().parseFromString(await (await fetch("/merlin-panel.svg")).text(),"image/svg+xml");const href=xml.querySelector("image").getAttribute("xlink:href");const im=new Image();im.src=href;await im.decode();return [im.naturalWidth,im.naturalHeight]});
 assert.deepEqual(portrait,[309,659]);
 const menu=await page.evaluate(()=>{const q=document.querySelector("#command").getBoundingClientRect(),a=document.querySelector("#arena").getBoundingClientRect(),h=document.querySelector("header").getBoundingClientRect(),buttons=[...document.querySelectorAll("#choices button")];return {count:buttons.length,icons:document.querySelectorAll(".menu-icon[aria-hidden='true']").length,clipped:buttons.some(b=>{const r=b.getBoundingClientRect();return r.bottom>q.bottom+1||r.right>q.right+1||r.top<q.top-1}),art:getComputedStyle(document.querySelector("#illustration")).display,area:a.width*a.height,header:h.bottom,overflow:document.documentElement.scrollHeight>innerHeight+1||document.documentElement.scrollWidth>innerWidth+1}});
 assert.equal(menu.count,6);assert.equal(menu.icons,6);assert.equal(menu.clipped,false,JSON.stringify(menu));assert.equal(menu.overflow,false,JSON.stringify(menu));
 const illustrated=(width>=1200&&height>=680)||(width>=1000&&height>=460&&width/height>=1.5);
 assert.equal(menu.art!=="none",illustrated,JSON.stringify({width,height,menu}));
 if(illustrated){const layout=await page.evaluate(async()=>{const img=document.querySelector("#illustration img");await img.decode();const a=document.querySelector("#illustration").getBoundingClientRect(),b=document.querySelector("#arena").getBoundingClientRect(),c=document.querySelector("#command").getBoundingClientRect(),f=document.querySelector("#landscape-frieze").getBoundingClientRect();return {artWidth:a.width,artHeight:a.height,ordered:a.right<=b.left&&b.right<=c.left,footer:f.height,decoded:img.naturalWidth>0,boardWidth:b.width,commandWidth:c.width}});assert.ok(layout.artWidth>=128&&layout.artHeight>=180&&layout.ordered&&layout.footer>=18&&layout.decoded&&layout.boardWidth>layout.commandWidth,JSON.stringify(layout));}
 await check(page,"#command-kicker","The grimoire");
 await page.screenshot({path:"artifacts/illustrated-menu-"+width+"x"+height+".png"});
 // Windows voices have long vendor/locale names: visible text is concise,
 // full scan and accessible labels stay intact. All settings pages must fit.
 await page.evaluate(()=>{window.NarbeVoiceManager.getCurrentVoice=()=>({name:"Microsoft George - English (United Kingdom)",lang:"en-GB"})});
 await page.getByRole("button",{name:"Settings",exact:true}).click();
 const voiceButton=page.locator('[data-id="voice"]');
 assert.equal(await voiceButton.textContent(),"Voice: George");
 assert.equal(await voiceButton.getAttribute("aria-label"),"Voice: Microsoft George - English (United Kingdom)");
 async function settingsFit(){
  const bad=await page.evaluate(()=>{const q=document.querySelector("#command").getBoundingClientRect();return [...document.querySelectorAll("#choices button")].flatMap(b=>{const r=b.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(b);const tr=range.getBoundingClientRect();return r.bottom>q.bottom+1||r.right>q.right+1||r.top<q.top-1||tr.bottom>r.bottom+1||tr.right>r.right+1||r.height<63?[{text:b.textContent,button:r.toJSON(),textRect:tr.toJSON(),panel:q.toJSON()}]:[]})});
  assert.deepEqual(bad,[],JSON.stringify({width,height,bad}));
 }
 await settingsFit();
 await page.getByRole("button",{name:"Next settings page",exact:true}).click();
 await settingsFit();
 await page.getByRole("button",{name:"Large text: Off",exact:true}).click();
 await settingsFit();
 await page.getByRole("button",{name:"Large text: On",exact:true}).click();
 for(let p=2;p<6;p++){await page.getByRole("button",{name:"Next settings page",exact:true}).click();await settingsFit()}
 assert.equal(await page.locator("#game").evaluate(e=>e.classList.contains("ownership-badges")),false);await page.getByRole("button",{name:"ID badges: Off",exact:true}).click();assert.equal(await page.locator("#game").evaluate(e=>e.classList.contains("ownership-badges")),true);assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("merlin-options-v1")).ownershipBadges),true);await page.getByRole("button",{name:"ID badges: On",exact:true}).click();assert.equal(await page.locator("#game").evaluate(e=>e.classList.contains("ownership-badges")),false);await page.getByRole("button",{name:"Next settings page",exact:true}).click();await settingsFit();
 await page.getByRole("button",{name:"Quick creature moves: Off",exact:true}).click();await settingsFit();
 await page.getByRole("button",{name:"Quick creature moves: On",exact:true}).click();
 await page.getByRole("button",{name:"Rival narration: Full",exact:true}).click();await page.getByRole("button",{name:"Rival narration: Brief",exact:true}).click();
 await page.getByRole("button",{name:"Back",exact:true}).click();
 await page.getByRole("button",{name:"Continue saved battle",exact:true}).click();
 assert.ok(await page.locator("#game").evaluate(e=>e.classList.contains("battle-deck")),"Saved battle opens the tactical table");
 assert.equal(await page.locator("#summary .battle-stat").count(),4,"Actual round, alignment, wizards and HP remain visible");
 const commands=await page.locator("#choices button").evaluateAll(es=>es.map(e=>e.dataset.id));
 assert.equal(commands.length,5,"Presentation does not add scan targets");
 if(width>=1000&&height>=561&&width/height>=1.5){
  const layout=await page.evaluate(()=>{const a=document.querySelector("#arena").getBoundingClientRect(),c=document.querySelector("#command").getBoundingClientRect();return {arena:a.width,deck:c.width,art:getComputedStyle(document.querySelector("#illustration")).display,footer:getComputedStyle(document.querySelector("#landscape-frieze")).display,ordered:a.right<=c.left}});
  assert.ok(layout.arena>layout.deck*2&&layout.art==="none"&&layout.footer==="none"&&layout.ordered,JSON.stringify(layout));
 }
 if(width===1440){
  await press(page,"Space");
  const selected=page.locator("#choices button.scan");
  assert.equal(await selected.getAttribute("data-id"),commands[0],"Original first switch target is retained");
  const mark=await selected.evaluate(e=>({outline:getComputedStyle(e).outlineWidth,triangle:getComputedStyle(e,"::before").borderLeftWidth}));
  assert.equal(mark.outline,"4px");assert.equal(mark.triangle,"7px");
  await page.screenshot({path:"artifacts/mb-battle-table.png"});
 }
 await page.getByRole("button",{name:"Spellbook",exact:true}).click();
 assert.ok(await page.locator("#game").evaluate(e=>e.classList.contains("battle-deck")));
 await page.getByRole("button",{name:/Giant Rat/}).click();
 await page.getByRole("button",{name:"Cast real creature",exact:true}).click();
 await press(page,"Space");await check(page,"#board-current","Row 4, column 1");
 await press(page,"Enter");await check(page,"#title","Cast Giant Rat?");
 await page.getByRole("button",{name:"Cancel",exact:true}).click();
 await check(page,"#board-current","Row 4, column 1");
 await page.locator("#board-prev").click();await page.locator("#board-prev").click();await page.locator("#board-prev").click();await check(page,"#board-current","Back");await page.locator("#board-current").click();
 await page.getByRole("button",{name:"Back",exact:true}).click();
 await page.getByRole("button",{name:/Wall/}).click();
 await page.getByRole("button",{name:"Choose target",exact:true}).click();
 await press(page,"Space");await check(page,"#board-current","Row 1");
 await page.locator("#board-prev").click();await page.locator("#board-prev").click();await page.locator("#board-prev").click();await check(page,"#board-current","Back");await page.locator("#board-current").click();
 await page.getByRole("button",{name:"Back",exact:true}).click();await page.getByRole("button",{name:"Back",exact:true}).click();
 await page.getByRole("button",{name:"Read battlefield",exact:true}).click();
 await check(page,"#title","Inspect battlefield");
 assert.equal(await page.locator("#game").getAttribute("data-choice-index"),"-1");
 await press(page,"Space");await press(page,"Space");await check(page,"#board-current","Row 1");
 await press(page,"Enter");await check(page,"#title","row 1");
 await press(page,"Space");await press(page,"Space");await check(page,"#board-current","Column 1");
 await press(page,"Enter");await check(page,"#title","Square information");
 await page.getByRole("button",{name:"Back to square",exact:true}).click();
 await check(page,"#board-current","Column 1");
 assert.equal(await page.locator("#caption").isVisible(),true,"Selection guidance remains available while choosing squares");
 // An overhead board uses the same layout for display and pointer coordinates.
 const rect=await page.locator("#fallback").boundingBox(),layout=await page.evaluate(async({w,h})=>{const {boardLayout}=await import("/board-view.mjs");const l=boardLayout(w,h);return {x0:l.x0,y0:l.y0,scale:l.scale}}, {w:rect.width,h:rect.height});
 await page.mouse.click(rect.x+layout.x0+layout.scale*2.5,rect.y+layout.y0+layout.scale*.5);
 await check(page,"#title","Square information");await check(page,"#message","Row 1, column 3");
 await page.getByRole("button",{name:"Back to square",exact:true}).click();
 await check(page,"#board-current","Column 3");
 assert.ok(await page.locator("#board-overlay").isVisible());
 const surround=await page.evaluate(async()=>{const {paintBoardSurround}=await import("/scene.mjs"),{boardLayout}=await import("/board-view.mjs");const c=document.createElement("canvas");c.width=640;c.height=480;const ctx=c.getContext("2d"),l=boardLayout(640,480);paintBoardSurround(ctx,l);const [x,y]=l.pos(7,4);return {inside:ctx.getImageData(Math.floor(x),Math.floor(y),1,1).data[3],outside:ctx.getImageData(12,12,1,1).data[3]}});assert.equal(surround.inside,0,"Surround must not cover battlefield");assert.equal(surround.outside,255);
 await page.screenshot({path:"artifacts/selector-"+width+"x"+height+".png"});
 const dimensions=await page.evaluate(()=>{const a=document.querySelector("#arena").getBoundingClientRect(),c=document.querySelector("#command").getBoundingClientRect(),b=document.querySelector("#board-controls").getBoundingClientRect();return {aw:a.width,ah:a.height,cw:c.width,ch:c.height,controlsBottom:b.bottom,commandBottom:c.bottom,scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight}});
 assert.ok(dimensions.aw*dimensions.ah>dimensions.cw*dimensions.ch,JSON.stringify(dimensions));
 assert.ok(dimensions.controlsBottom<=dimensions.commandBottom+1,JSON.stringify(dimensions));
 assert.ok(dimensions.scrollW<=width+1&&dimensions.scrollH<=height+1,JSON.stringify(dimensions));
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("merlin-battle-v1")).round),1);
 assert.deepEqual(errors,[]);
 await page.close();
 }
 // Brief mode keeps the same event cursor and pause/resume semantics,
 // but does not require a speech ticket for unambiguous routine movement.
 {const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:"reduce"});
 const state=R.createGame(4,4,91),expected=structuredClone(state);R.beginMovement(expected);R.endRound(expected);
 await page.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
 await page.addInitScript(s=>{localStorage.setItem("merlin-battle-v1",JSON.stringify(s));localStorage.setItem("merlin-options-v1",JSON.stringify({rivalAuto:true,rivalBrief:true,rivalPace:2,soundMode:"Off"}));localStorage.setItem("narbe-voice-settings",JSON.stringify({ttsEnabled:true}));localStorage.setItem("narbe-scan-settings",JSON.stringify({autoScan:false,parking:"off"}))},state);
 await page.goto(url);
 await page.evaluate(()=>{const v=window.NarbeVoiceManager,old=v.speak;window.briefSpoken=[];v.speak=(text,...args)=>{if(!document.querySelector('[data-id="pause"]')?.textContent.includes("either switch"))return old(text,...args);window.briefSpoken.push(text);return {started:Promise.resolve(true),finished:Promise.resolve({reason:"end",started:true}),cancel(){}}}});
 const hit=id=>page.locator('#choices button[data-id="'+id+'"]').click(),saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("merlin-battle-v1")));
 await hit("continue");await hit("skip");await hit("yes");
 await page.locator('button[data-id="pause"]').filter({hasText:"Pause (either switch)"}).waitFor();
 await page.keyboard.down("Enter");const cursor=await saved();await page.waitForTimeout(1000);
 assert.deepEqual(await saved(),cursor,"Holding a switch pauses brief playback");
 await page.keyboard.up("Enter");await page.locator('[data-id="resume"]').waitFor();await hit("resume");
 await check(page,"#title","Move and fight");await hit("end");await hit("yes");await check(page,"#title","Choose a spell");
 assert.deepEqual(await saved(),JSON.parse(JSON.stringify(expected)));
 const spoken=await page.evaluate(()=>window.briefSpoken);
 assert.ok(spoken.length>0,"Important events must be spoken");
 assert.ok(!spoken.some(x=>/(prepares a spell|commands their army)\.$/.test(x)||/^[^.]+ moves to [A-O]\d+\.$/.test(x)),"Routine events should not require speech");
 await page.close();}
 // Full eight-wizard casting phase, speech ticket ownership, pause and
 // resume, manual step, saved cursor and return to a stationary choice.
 const p=await browser.newPage({viewport:{width:1440,height:900}});
 await p.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
 const initial=R.createGame(8,4,91);
 const expected=structuredClone(initial);R.beginMovement(expected);
 await p.addInitScript(s=>{localStorage.setItem("merlin-battle-v1",JSON.stringify(s));localStorage.setItem("merlin-options-v1",JSON.stringify({rivalAuto:true,rivalPace:2}));localStorage.setItem("narbe-voice-settings",JSON.stringify({ttsEnabled:false}));localStorage.setItem("narbe-scan-settings",JSON.stringify({autoScan:false,parking:"off"}))},initial);
 await p.goto(url);
 // Synthetic owned speech: do not release the first rival event until
 // the test says so, independently of menu announcements.
 await p.evaluate(()=>{const v=window.NarbeVoiceManager,old=v.speak;window.rivalSpoken=[];window.rivalFinish=null;v.speak=(text,...args)=>{if(!document.querySelector('[data-id="pause"]')?.textContent.includes("either switch"))return old(text,...args);window.rivalSpoken.push(text);let finish;const finished=new Promise(r=>finish=r);window.rivalFinish=()=>finish({reason:"end",started:true});return {started:Promise.resolve(true),finished,cancel:()=>finish({reason:"cancelled",started:true})}}});
 await p.getByRole("button",{name:"Continue saved battle",exact:true}).click();
 await p.getByRole("button",{name:"Pass casting",exact:true}).click();
 await p.getByRole("button",{name:"Confirm",exact:true}).click();
 await p.getByRole("button",{name:"Pause (either switch)",exact:true}).waitFor();
 const snapshot=()=>p.evaluate(()=>localStorage.getItem("merlin-battle-v1"));
 const first=await snapshot();
 assert.equal(await p.locator("#game").getAttribute("data-choice-active"),"false");
 await p.waitForTimeout(650);assert.equal(await snapshot(),first,"Unfinished speech cannot advance");
 await p.keyboard.down("Enter");await p.evaluate(()=>window.rivalFinish());await p.waitForTimeout(650);assert.equal(await snapshot(),first,"Held switch must not advance into another state");
 await p.keyboard.up("Enter");await p.getByRole("button",{name:"Play automatically",exact:true}).waitFor();
 assert.equal(await snapshot(),first,"Pause preserves the current saved event");
 assert.equal(await p.locator("#game").getAttribute("data-choice-index"),"-1");
 await p.getByRole("button",{name:"Repeat information",exact:true}).click();assert.equal(await snapshot(),first);
 await p.getByRole("button",{name:"Next event",exact:true}).click();const stepped=await snapshot();assert.notEqual(stepped,first);
 await p.waitForTimeout(650);assert.equal(await snapshot(),stepped,"Manual review remains untimed");
 await p.getByRole("button",{name:"Play automatically",exact:true}).click();
 await p.getByRole("button",{name:"Pause (either switch)",exact:true}).waitFor();
 // Complete each owned narration immediately in this test, but require
 // the real pacing timer to move the rules cursor without any input.
 await p.clock.install();
 for(let i=0;i<150;i++){if(await p.locator("#title").textContent()==="Move and fight")break;await p.evaluate(()=>window.rivalFinish?.());await p.clock.fastForward(800);await p.waitForTimeout(10)}
 await check(p,"#title","Move and fight");
 const final=JSON.parse(await snapshot());assert.deepEqual(final,JSON.parse(JSON.stringify(expected)),"Automatic playback must not alter seeded rules or replay actions (both states in persisted JSON format)");
 assert.equal(await p.locator("#game").getAttribute("data-choice-index"),"-1");
 assert.ok((await p.evaluate(()=>window.rivalSpoken)).some(x=>x.includes(initial.players[7].name)));
 await p.close();
 // Reproduce the reported failure with TTS enabled and two failed tickets.
 const recovery=await browser.newPage({viewport:{width:1440,height:900}});
 await recovery.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
 const recoverySeed=R.createGame(2,4,91);
 await recovery.addInitScript(s=>{localStorage.setItem("merlin-battle-v1",JSON.stringify(s));localStorage.setItem("merlin-options-v1",JSON.stringify({rivalAuto:true,rivalPace:2,soundMode:"Off"}));localStorage.setItem("narbe-voice-settings",JSON.stringify({ttsEnabled:true}));localStorage.setItem("narbe-scan-settings",JSON.stringify({autoScan:false,parking:"off"}))},recoverySeed);
 await recovery.goto(url);
 await recovery.evaluate(()=>{const v=window.NarbeVoiceManager;v.speak=()=>({started:Promise.resolve(false),finished:Promise.resolve({reason:v.getSettings().ttsEnabled?"failed-to-start":"disabled",started:false}),cancel(){}})});
 await recovery.getByRole("button",{name:"Continue saved battle",exact:true}).click();
 await recovery.getByRole("button",{name:"Pass casting",exact:true}).click();
 await recovery.getByRole("button",{name:"Confirm",exact:true}).click();
 await recovery.getByRole("button",{name:"Continue automatically without speech",exact:true}).waitFor();
 const failed=await recovery.evaluate(()=>localStorage.getItem("merlin-battle-v1"));
 await recovery.getByRole("button",{name:"Continue automatically without speech",exact:true}).click();
 await recovery.waitForFunction(s=>localStorage.getItem("merlin-battle-v1")!==s,failed);
 assert.equal(await recovery.evaluate(()=>window.NarbeVoiceManager.getSettings().ttsEnabled),false);
 await recovery.close();
 const safePage=await browser.newPage({viewport:{width:1440,height:900}});
 await safePage.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
 await safePage.addInitScript(()=>{localStorage.setItem("merlin-options-v1",JSON.stringify({level:8,count:2}));localStorage.setItem("narbe-voice-settings",JSON.stringify({ttsEnabled:false}));localStorage.setItem("narbe-scan-settings",JSON.stringify({autoScan:false,parking:"off"}))});
 await safePage.goto(url);
 await safePage.locator('[data-id="new"]').click();
 await safePage.getByRole("button",{name:"Safe Mode: Off",exact:true}).click();
 await safePage.getByRole("button",{name:"Safe Mode: On",exact:true}).waitFor();
 await safePage.getByRole("button",{name:"Begin as Merlin",exact:true}).click();
 assert.equal(await safePage.evaluate(()=>JSON.parse(localStorage.getItem("merlin-battle-v1")).safeMode),true);
 await check(safePage,"#phase-label","Safe Mode");
 await safePage.reload();
 await safePage.getByRole("button",{name:"Continue saved battle",exact:true}).click();
 await check(safePage,"#phase-label","Safe Mode");
 await safePage.close();

 // A04c.3: actual small hub content viewport, including saved-battle choices.
 for(const [width,height] of [[632,304],[640,360]]) {
  const page=await browser.newPage({viewport:{width,height}});
  try{
   await page.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
   await page.addInitScript(s=>{localStorage.setItem("merlin-battle-v1",JSON.stringify(s));localStorage.setItem("narbe-voice-settings",JSON.stringify({ttsEnabled:false}));localStorage.setItem("narbe-scan-settings",JSON.stringify({autoScan:false,parking:"off"}))},seed);
   await page.goto(url);await page.locator('[data-id="continue"]').waitFor();await page.evaluate(()=>document.fonts.ready);
   const fit=async(label)=>{const bad=await page.evaluate(()=>{
    const panel=document.querySelector("#command").getBoundingClientRect();
    return [...document.querySelectorAll("#title,#message,#choices button,#board-controls button")].filter(e=>e.getClientRects().length&&!(e.closest("#choices")&&document.querySelector("#game").classList.contains("board-picker"))).flatMap(e=>{
     const r=e.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(e);const t=range.getBoundingClientRect();
     return r.bottom>panel.bottom+1||r.right>panel.right+1||r.left<panel.left-1||t.bottom>r.bottom+1||t.right>r.right+1||r.bottom>innerHeight+1?[{label:e.textContent,rect:r.toJSON(),text:t.toJSON(),panel:panel.toJSON()}]:[];
    });
   });assert.deepEqual(bad,[],JSON.stringify({width,height,label,bad}));};
   await fit("saved title");
   await page.locator('[data-id="settings"]').click();await fit("settings");
   await page.locator('[data-id="page"]').click();await page.locator('[data-id="text"]').click();await fit("large settings");
   await page.locator('[data-id="back"]').click();await fit("large title");
   await page.locator('[data-id="continue"]').click();await fit("casting");
   await page.locator('[data-id="book"]').click();await fit("spellbook");
   await page.locator('[data-id="spell-Giant Rat"]').click();await fit("spell");
   await page.locator('[data-id="illusion"]').click();await fit("board selector");
   await page.screenshot({path:"artifacts/a04c-merlin-"+width+"x"+height+".png"});
  }finally{await page.close()}
 }
 // Exercise the deployed game in a real same-origin hub iframe, with two distinct identities.
 const profilesPage=await browser.newPage({viewport:{width:1440,height:900}});
 try{
  await profilesPage.route("**/vendor/three-r170/three.module.min.js",r=>r.abort());
  await profilesPage.route(url+"switch/",r=>r.fulfill({contentType:"text/html",body:'<!doctype html><iframe id="profile-game" style="width:100vw;height:95vh;border:0"></iframe>'}));
  await profilesPage.goto(url+"switch/");
  const p1="a".repeat(32),p2="b".repeat(32),prefix=id=>"switch-hub-save-v1:"+id+":merlin:";
  await profilesPage.evaluate(seed=>{localStorage.setItem("merlin-battle-v1",JSON.stringify(seed));localStorage.setItem("narbe-voice-settings",JSON.stringify({ttsEnabled:false}));localStorage.setItem("narbe-scan-settings",JSON.stringify({autoScan:false,parking:"off"}))},seed);
  const child=profilesPage.frameLocator("#profile-game");
  const launch=async id=>{await profilesPage.locator("#profile-game").evaluate((f,u)=>f.src=u,url+"?hubProfile="+id);await child.locator('[data-id="new"]').waitFor()};
  await launch(p1);
  assert.equal(await child.locator('[data-id="continue"]').count(),0);
  await child.locator('[data-id="new"]').click();
  await child.getByRole("button",{name:"Begin as Merlin",exact:true}).click();
  const first=await profilesPage.evaluate(key=>localStorage.getItem(key),prefix(p1)+"battle");assert.ok(JSON.parse(first)?.version===1);
  await launch(p2);
  assert.equal(await child.locator('[data-id="continue"]').count(),0);
  await child.locator('[data-id="new"]').click();
  await child.getByRole("button",{name:"Begin as Merlin",exact:true}).click();
  assert.ok(await profilesPage.evaluate(key=>localStorage.getItem(key),prefix(p2)+"battle"));
  await launch(p1);
  await child.locator('[data-id="continue"]').waitFor();
  assert.equal(await profilesPage.evaluate(key=>localStorage.getItem(key),prefix(p1)+"battle"),first);
  assert.deepEqual(JSON.parse(await profilesPage.evaluate(()=>localStorage.getItem("merlin-battle-v1"))),seed);
 }finally{await profilesPage.close()}
 }finally{await browser.close();server.close()}

// Additional Hub-profile pacing and movement safety regression.
await import("./pacing-browser.mjs");
