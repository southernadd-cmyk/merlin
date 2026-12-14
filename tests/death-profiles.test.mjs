import test from "node:test";
import assert from "node:assert/strict";
import {deathProfile,creatureFallProgress,disappearancePose,corpseFallPose} from "../animation-poses.mjs";
test("death profiles distinguish flying, heavy, ordinary and disappearing creatures",()=>{
 assert.equal(deathProfile({name:"Red Dragon",flying:true},true),"airborne");
 assert.equal(deathProfile({name:"Giant"},true),"heavy");
 assert.equal(deathProfile({name:"Goblin"},true),"ground");
 assert.equal(deathProfile({name:"Goblin",illusion:true}),"illusion");
 assert.equal(deathProfile({name:"Ghost",undead:true}),"spirit");
 assert.equal(deathProfile({name:"Skeleton",undead:true}),"undead");
 assert.equal(deathProfile({name:"Shadow Wood",stationary:true}),"wither");
});
test("different fall speeds converge on identical persistent corpse endpoints",()=>{
 assert.ok(creatureFallProgress(.5,"heavy")>creatureFallProgress(.5,"ground"));
 assert.ok(creatureFallProgress(.5,"airborne")<creatureFallProgress(.5,"ground"));
 for(const profile of ["heavy","ground","airborne"]){
  assert.deepEqual(corpseFallPose(creatureFallProgress(0,profile)),corpseFallPose(0));
  assert.deepEqual(corpseFallPose(creatureFallProgress(1,profile)),corpseFallPose(1));
 }
});
test("all nonpersistent death profiles fade completely",()=>{
 for(const profile of ["illusion","spirit","undead","wither","vanish"])assert.equal(disappearancePose(1,profile).opacity,0);
 assert.ok(disappearancePose(.5,"spirit").lift>0);
 assert.ok(disappearancePose(.5,"undead").height<1);
});
