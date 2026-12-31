import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../rules.mjs";
import {spellTrials,createSpellTrial,attemptSpellTrial} from "../spell-trials.mjs";
test("three independent, fixed trials have a verified legal winning move and a losing alternative",()=>{
 assert.equal(spellTrials.length,3);
 for(const spec of spellTrials){
  const session=createSpellTrial(spec.id),target=session.game.units.find(u=>u.id===session.targetId);
  assert.equal(R.castTargets(session.game,0,spec.spell).length,2,spec.title);
  assert.ok(attemptSpellTrial(session,target));assert.equal(session.won,true,spec.title);
  assert.equal(attemptSpellTrial(session,target),false,"one attempt per trial");
  const wrong=createSpellTrial(spec.id),decoy=wrong.game.units.find(u=>u.id===wrong.decoyId);
  assert.ok(attemptSpellTrial(wrong,decoy));assert.equal(wrong.won,false,spec.title);
  const retry=createSpellTrial(spec.id);
  assert.deepEqual(retry,createSpellTrial(spec.id));
  assert.equal(attemptSpellTrial(retry,{x:14,y:9}),false);
  assert.equal(retry.attempted,false);
 }
});
