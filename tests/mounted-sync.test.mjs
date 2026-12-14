import test from "node:test";
import assert from "node:assert/strict";
import {mountedSaddlePose,saddleFor,saddles} from "../approved-equipment.mjs";
test("all supported mounts return to their directional saddle anchor",()=>{
 for(const name of Object.keys(saddles))for(let dir=0;dir<4;dir++)for(const action of ["walk","fly","melee","cast","ranged"]){
  const [x,y]=saddleFor(name,dir);
  for(const progress of [0,1]){const p=mountedSaddlePose(name,dir,{action,progress});assert.ok(Math.abs(p.x-x)<1e-9);assert.ok(Math.abs(p.y-y)<1e-9);assert.ok(Math.abs(p.tilt)<1e-9)}
 }
});
test("flight lifts the rider and melee leans toward the attack direction",()=>{
 const [x,y]=saddleFor("Pegasus",1);
 assert.ok(mountedSaddlePose("Pegasus",1,{action:"fly",progress:.5}).y<y);
 assert.ok(mountedSaddlePose("Pegasus",1,{action:"melee",progress:.5}).x>x);
 assert.ok(mountedSaddlePose("Horse",3,{action:"melee",progress:.5}).x<saddleFor("Horse",3)[0]);
});
