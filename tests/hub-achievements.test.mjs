import {test} from "node:test";
import assert from "node:assert/strict";
import * as R from "../rules.mjs";
import {spellSignals,victorySignals} from "../hub-achievements.mjs";
const ids=s=>s.map(x=>x.achievementId||x.eventId);
test("real summons, illusions, AI and Raise Dead have distinct award semantics",()=>{
 assert.deepEqual(ids(spellSignals({owner:0,name:"Red Dragon",kind:"summon",illusion:false})),["apprentice","creature-summoned","dragon-master"]);
 assert.deepEqual(ids(spellSignals({owner:0,name:"Red Dragon",kind:"summon",illusion:true})),["apprentice"]);
 assert.deepEqual(spellSignals({owner:1,name:"Red Dragon",kind:"summon"}),[]);
 assert.deepEqual(ids(spellSignals({owner:0,name:"Raise Dead",kind:"raise"})),["apprentice","necromancer"]);
});
test("actual cast callback fires for a successful legal spell, not an invalid cast",()=>{
 const g=R.createGame(2,4,123);g.players[0].hand=["Giant Rat"];
 const target=R.castTargets(g,0,"Giant Rat")[0],resolved=[];
 assert.ok(target);assert.equal(R.cast(g,0,"Giant Rat",target,true,x=>resolved.push(x)),true);
 assert.equal(resolved.length,1);assert.equal(resolved[0].name,"Giant Rat");
 assert.equal(R.cast(g,0,"Giant Rat",target,true,x=>resolved.push(x)),false);
 assert.equal(resolved.length,1);
});
test("only a newly won battle qualifies, not a draw, demo or reloaded result",()=>{
 const g={phase:"over",players:[{alive:true},{alive:false}]};
 assert.deepEqual(ids(victorySignals("move",g)),["archmage"]);
 assert.deepEqual(victorySignals("over",g),[]);
 assert.deepEqual(victorySignals("move",{...g,draw:true}),[]);
 assert.deepEqual(victorySignals("move",{...g,demo:true}),[]);
 assert.deepEqual(victorySignals("move",{...g,players:[{alive:false},{alive:true}]}),[]);
});
