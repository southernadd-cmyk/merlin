import test from "node:test";
import assert from "node:assert/strict";
import {ownership,ownershipBadgeLayout,paintOwnershipBadge} from "../ownership-bases.mjs";
test("foreground ownership markers fit within their own board cell",()=>{
 for(const secondary of [false,true]){
  const b=ownershipBadgeLayout(48,64,48,secondary);
  const r=b.radius*1.12+1;
  assert.ok(b.x-r>=24&&b.x+r<=72);
  assert.ok(b.y-r>=40&&b.y+r<=88);
 }
});
test("all eight ownership identities render with contrasting foreground shapes",()=>{
 for(const contrast of [false,true])for(const secondary of [false,true])for(let i=0;i<ownership.length;i++){
  const fills=[],strokes=[];
  const ctx=new Proxy({fill(){fills.push(this.fillStyle)},stroke(){strokes.push(this.strokeStyle)}},{get(o,k){return k in o?o[k]:()=>{}}});
  paintOwnershipBadge(ctx,i,48,64,48,{contrast,secondary});
  assert.ok(fills.includes("#101510"));assert.ok(fills.includes(contrast?"#fff":ownership[i].color));assert.ok(strokes.includes("#fff"));
 }
});

test("disabling identity badges retains the foreground rim but omits the badge backing and symbol",()=>{
 for(const secondary of [false,true]){
  const fills=[],strokes=[];
  const ctx=new Proxy({fill(){fills.push(this.fillStyle)},stroke(){strokes.push(this.strokeStyle)}},{get(o,k){return k in o?o[k]:()=>{}}});
  paintOwnershipBadge(ctx,0,48,64,48,{secondary,badges:false});
  assert.equal(fills.length,0);
  assert.equal(strokes.includes(ownership[0].color),!secondary);
 }
});
