import test from "node:test";
import assert from "node:assert/strict";
import {actionProgress,timing} from "../animation-poses.mjs";
import {directionFor} from "../approved-sprites.mjs";
import {animationCell,frameCounts} from "../animation-banks.mjs";
test("sprite and effects share clamped action progress",()=>{
 for(const kind of ["move","attack","spell"]){
  assert.equal(actionProgress(999,1000,kind),0);
  assert.equal(actionProgress(1000+timing[kind]/2,1000,kind),.5);
  assert.equal(actionProgress(1000+timing[kind],1000,kind),1);
  assert.equal(actionProgress(2000,1000,kind),1);
 }
});
test("directional art rows agree with movement and attack direction",()=>{
 for(const [dx,dy,row] of [[0,1,0],[1,0,1],[0,-1,2],[-1,0,3]])for(const action of Object.keys(frameCounts)){
  assert.equal(animationCell(action,directionFor(dx,dy),.5).row,row);
 }
});
