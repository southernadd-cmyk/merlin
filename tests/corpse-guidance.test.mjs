import test from "node:test";
import assert from "node:assert/strict";
import {createGame,wizard,describe,kill,castTargets} from "../rules.mjs";
test("exposed corpse is identified by name and Raise Dead eligibility",()=>{
 const s=createGame(2,4,123),w=wizard(s,0);
 const u={id:s.nextId++,name:"Goblin",owner:1,x:w.x+1,y:w.y,attack:2,defence:2};s.units.push(u);kill(s,u);
 assert.ok(castTargets(s,0,"Raise Dead").some(p=>p.x===u.x&&p.y===u.y));
 assert.match(describe(s,u),/fallen Goblin, corpse, eligible/);
 u.x=14;u.y=9;assert.match(describe(s,u),/outside Merlin/);
});
test("living undead creature description retains owner",()=>{
 const s=createGame(2,4,123),w=wizard(s,0);
 const u={id:s.nextId++,name:"Goblin",owner:0,x:w.x+1,y:w.y,undead:true};s.units.push(u);
 assert.match(describe(s,u),/Merlin's Goblin, undead/);
});
