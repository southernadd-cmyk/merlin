import test from "node:test";
import assert from "node:assert/strict";
import {resurrectionPose} from "../animation-poses.mjs";
test("resurrection rises from fallen pose with a temporary glow",()=>{
 assert.deepEqual(resurrectionPose(0),{fall:1,drop:18,glow:0});
 const middle=resurrectionPose(.5);assert.equal(middle.fall,.5);assert.equal(middle.drop,9);assert.equal(middle.glow,.55);
 const end=resurrectionPose(1);assert.equal(end.fall,0);assert.equal(end.drop,0);assert.ok(end.glow<1e-9);
});
