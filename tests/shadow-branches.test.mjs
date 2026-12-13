import test from "node:test";
import assert from "node:assert/strict";
import {branchReach} from "../attack-effects.mjs";
test("branch strikes extend, hold and retract",()=>{
 assert.equal(branchReach(0),0);
 assert.ok(branchReach(.25)>0&&branchReach(.25)<1);
 assert.equal(branchReach(.4),1);
 assert.ok(branchReach(.7)>0&&branchReach(.7)<1);
 assert.equal(branchReach(1),0);
 for(let i=0;i<=100;i++)assert.ok(branchReach(i/100)>=0&&branchReach(i/100)<=1);
});
