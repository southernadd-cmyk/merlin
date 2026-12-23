import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";

// Pages may take time after a successful deployment. Never mistake an older
// published game for the release under test.
export async function verifyPublished(url){
 const files=["hub.config.json","index.html","app.mjs","keyboard-navigation.mjs","style.css","fantasy-hud.css","shared/platform.js","shared/scan-manager.js","profile-storage.mjs"];
 const digest=bytes=>createHash("sha256").update(bytes).digest("hex");
 const expected=Object.fromEntries(await Promise.all(files.map(async file=>[file,digest(await readFile(file))])));
 const deadline=Date.now()+300000;
 let pending=files,attempt=0;
 while(Date.now()<deadline){
  attempt++;
  const results=await Promise.all(files.map(async name=>{
   try{
    const address=new URL(name,url);
    address.searchParams.set("release",process.env.GITHUB_SHA||"manual");
    address.searchParams.set("probe",String(attempt));
    const response=await fetch(address,{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(15000)});
    if(!response.ok)return name+": HTTP "+response.status;
    const bytes=Buffer.from(await response.arrayBuffer());
    if(digest(bytes)!==expected[name])return name+": older or different release";
    if(name==="hub.config.json"){
     const m=JSON.parse(bytes.toString("utf8"));
     assert.equal(m.keyboardNavigation,1);assert.equal(m.profileSaves,1);
     assert.equal(m.standalone,true);assert.deepEqual(m.hubs,{switch:true,benny:false});
    }
    return null;
   }catch(error){return name+": "+error.message}
  }));
  pending=results.filter(Boolean);
  if(!pending.length){console.log("Published MERLIN keyboard receiver, manifest, styles, shared input and save adapter match this checkout.");return}
  console.log("Waiting for published MERLIN release:",pending.join("; "));
  await delay(10000);
 }
 throw Error("Published release did not converge: "+pending.join("; "));
}
