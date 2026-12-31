import test from "node:test";import assert from "node:assert/strict";
import * as R from "../rules.mjs";
import {quickMoveAllowed} from "../quick-movement.mjs";
const fixture=()=>{
 const s=R.createGame(2,4,42);s.phase="move";
 const u={...R.spells.Orc,id:s.nextId++,owner:0,x:3,y:4,remaining:3};s.units.push(u);
 return {s,u,t:{x:4,y:4}};
};
test("only explicitly enabled, ordinary unoccupied creature squares can skip confirmation",()=>{
 const {s,u,t}=fixture();
 assert.equal(quickMoveAllowed(s,u,t,false),false);
 const before=structuredClone(s);assert.equal(quickMoveAllowed(s,u,t,true),true);assert.deepEqual(s,before);
 assert.equal(quickMoveAllowed(s,u,{x:10,y:8},true),false);
 assert.equal(quickMoveAllowed(s,R.wizard(s,0),{x:2,y:4},true),false);
 for(const extra of [{engaged:true},{stationary:true},{flying:true},{remaining:0}]){
  const a=fixture();Object.assign(a.u,extra);assert.equal(quickMoveAllowed(a.s,a.u,a.t,true),false);
 }
 const corpse={...R.spells.Orc,id:s.nextId++,owner:1,x:t.x,y:t.y,dead:true,corpse:true};s.units.push(corpse);
 assert.equal(quickMoveAllowed(s,u,t,true),false);s.units.pop();
 s.terrain=[{name:"Magic Wood",owner:0,...t}];assert.equal(quickMoveAllowed(s,u,t,true),false);s.terrain=[];
 const enemy={...R.spells["Giant Rat"],id:s.nextId++,owner:1,x:5,y:4};s.units.push(enemy);
 assert.equal(quickMoveAllowed(s,u,t,true),false,"Nearby threat at destination");
 enemy.x=4;assert.equal(quickMoveAllowed(s,u,t,true),false,"Attacks always confirm");
 enemy.x=13;R.wizard(s,0).mountedOn=u.id;
 assert.equal(quickMoveAllowed(s,u,t,true),false,"Mounted wizard requires confirmation");
});
