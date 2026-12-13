import test from "node:test";
import assert from "node:assert/strict";
import {corpseFallPose,fallPose} from "../animation-poses.mjs";
test("persistent corpse settles to the same final pose as static art",()=>{
 assert.deepEqual(corpseFallPose(0),{progress:0,angle:0,compression:1,saturation:1,brightness:1});
 const end=corpseFallPose(1);
 assert.equal(end.angle,Math.PI/2);
 assert.ok(Math.abs(end.compression-.68)<1e-9);
 assert.ok(Math.abs(end.saturation-.55)<1e-9);
 assert.ok(Math.abs(end.brightness-.72)<1e-9);
 assert.deepEqual(corpseFallPose(2),end);
});
test("nonpersistent deaths still fade completely",()=>{
 assert.equal(fallPose(1).opacity,0);
 assert.equal(fallPose(1,true).opacity,0);
});
