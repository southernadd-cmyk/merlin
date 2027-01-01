import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../rules.mjs";
import {spellTrials,trialSpells,createSpellTrial,attemptSpellTrial} from "../spell-trials.mjs";
test("six independent, fixed trials have a verified legal winning move and a losing alternative",()=>{
 assert.equal(spellTrials.length,6);
 for(const spec of spellTrials){
  const session=createSpellTrial(spec.id),target=R.castTargets(session.game,0,trialSpells(spec)[0]);
  assert.equal(target.length,spec.spells?1:2,spec.title);
  const point=spec.spells?target[0]:session.game.units.find(u=>u.id===session.targetId);
  assert.ok(attemptSpellTrial(session,point,trialSpells(spec)[0]));assert.equal(session.won,true,spec.title);
  assert.equal(attemptSpellTrial(session,point,trialSpells(spec)[0]),false,"one attempt per trial");
  const wrong=createSpellTrial(spec.id),decoy=spec.spells?point:wrong.game.units.find(u=>u.id===wrong.decoyId);
  assert.ok(attemptSpellTrial(wrong,decoy,trialSpells(spec).at(-1)));assert.equal(wrong.won,false,spec.title);
  const retry=createSpellTrial(spec.id);
  assert.deepEqual(retry,createSpellTrial(spec.id));
  assert.equal(attemptSpellTrial(retry,{x:14,y:9},trialSpells(spec)[0]),false);
  assert.equal(retry.attempted,false);
  assert.equal(attemptSpellTrial(retry,point,"Pegasus"),false,"spells outside the exercise cannot be used");
 }
});
test("Decree hits a mounted wizard, not just the mount, and removes both creations",()=>{
 const trial=createSpellTrial("mounted"),g=trial.game,rider=R.wizard(g,1),mount=R.mountOf(g,rider),hp=rider.hp;
 assert.equal(mount.name,"Horse");assert.equal(R.riderOf(g,mount),rider);
 assert.equal(R.resistanceChance(rider),20);
 assert.ok(attemptSpellTrial(trial,mount));assert.ok(trial.won);
 assert.equal(rider.hp,hp);assert.equal(rider.mountedOn,undefined);assert.equal(R.alive(g).filter(u=>!u.wizard&&u.owner===1).length,0);
});
test("an enchanted weapon opens undead melee; armour does not",()=>{
 for(const spell of ["Magic Sword","Magic Shield"]){
  const session=createSpellTrial("undead"),g=session.game,w=R.wizard(g,0),s=R.at(g,{x:2,y:4});
  assert.equal(R.legalMoves(g,w).some(p=>R.same(p,s)),false);
  assert.ok(attemptSpellTrial(session,w,spell));assert.equal(session.won,spell==="Magic Sword");
  assert.equal(R.legalMoves(g,w).some(p=>R.same(p,s)),spell==="Magic Sword");assert.equal(s.dead,undefined);
 }
});
test("alignment raises or reduces the actual later Pegasus cast chance",()=>{
 for(const [spell,alignment,chance] of [["Law-2",8,80],["Chaos-2",0,60]]){
  const session=createSpellTrial("alignment"),g=session.game;
  assert.equal(R.chance(g,"Pegasus"),70);assert.ok(attemptSpellTrial(session,R.wizard(g,0),spell));
  assert.equal(g.alignment,alignment);assert.equal(R.chance(g,"Pegasus"),chance);assert.match(session.feedback,new RegExp(chance+" percent"));
 }
});
