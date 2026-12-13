import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {spriteMap} from "../approved-sprites.mjs";
import {frameCounts} from "../animation-banks.mjs";
const root=new URL("../",import.meta.url);
const manifest=JSON.parse(readFileSync(new URL("animation-manifest.json",root),"utf8"));
test("animation manifest covers the complete approved roster",()=>{
 assert.equal(manifest.cell,96);
 assert.deepEqual(Object.keys(manifest.banks).sort(),Object.keys(spriteMap).sort());
 const files=new Set();
 for(const [name,actions] of Object.entries(manifest.banks)){
  if(spriteMap[name].atlas==="wizards.png")assert.ok(actions.cast,name+" missing casting");
  else {assert.ok(actions.walk||actions.fly,name+" missing movement");assert.ok(actions.melee,name+" missing melee")}
  for(const [action,file] of Object.entries(actions)){
   assert.ok(Object.hasOwn(frameCounts,action),name+" unknown action "+action);
   assert.match(file,/^anim-[a-z0-9-]+\.png$/);
   assert.ok(!files.has(file),"Duplicate asset reference: "+file);files.add(file);
  }
 }
});
for(const [name,actions] of Object.entries(manifest.banks))for(const [action,file] of Object.entries(actions)){
 test(name+" "+action+" has a valid PNG header and frame dimensions",()=>{
  const png=readFileSync(new URL(file,root));
  assert.ok(png.length>45,file+" truncated");
  assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a",file);
  assert.equal(png.readUInt32BE(8),13);
  assert.equal(png.toString("ascii",12,16),"IHDR");
  assert.equal(png.readUInt32BE(16),manifest.cell*frameCounts[action],file+" width");
  assert.equal(png.readUInt32BE(20),manifest.cell*4,file+" height");
  assert.equal(png.toString("ascii",png.length-8,png.length-4),"IEND",file+" missing end chunk");
 });
}
