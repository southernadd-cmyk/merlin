import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../rules.mjs";
import {inspectionContext} from "../battlefield-context.mjs";
const fixture=()=>{const s=R.createGame(2,4,42);Object.assign(s.units[0],{x:5,y:5});return s};
function summon(s,name,owner,x,y,props={}){
 const u={...R.spells[name],id:s.nextId++,owner,x,y,...props};s.units.push(u);return u;
}
test("visible adjacent melee and clear ranged attacks are reported without mutating the battle",()=>{
 const s=fixture(),m=R.wizard(s,0);
 summon(s,"Giant Rat",1,5,4,{remaining:0});
 summon(s,"Elf",1,7,5,{remaining:0,shot:true});
 const before=structuredClone(s),text=inspectionContext(s,m);
 assert.match(text,/Giant Rat F5 \(melee\)/);
 assert.match(text,/Elf H6 \(ranged\)/);
 assert.match(text,/No multi-step paths, spells or spreading hazards predicted/);
 assert.deepEqual(s,before);
});
test("obstructed ranged threat and distant ordinary melee are not direct threats; flying attackers are",()=>{
 const s=fixture(),m=R.wizard(s,0);
 summon(s,"Elf",1,8,5);
 s.terrain.push({name:"Wall",owner:0,x:6,y:5});
 summon(s,"Giant Rat",1,5,2);
 assert.match(inspectionContext(s,m),/No direct weapon threat/);
 summon(s,"Eagle",1,2,5);
 assert.match(inspectionContext(s,m),/Eagle C6 \(melee\)/);
});
test("shelter and undead restrictions agree with attack rules",()=>{
 const s=fixture(),m=R.wizard(s,0);
 summon(s,"Giant Rat",1,5,4);
 s.terrain.push({name:"Magic Wood",owner:0,x:5,y:5});
 assert.match(inspectionContext(s,m),/Shelter blocks direct melee and ranged attacks/);
 assert.match(inspectionContext(s,m),/No direct weapon threat/);
 const skeleton=summon(s,"Skeleton",0,8,7);
 const rat=summon(s,"Giant Rat",1,8,6);
 assert.match(inspectionContext(s,skeleton),/Ordinary attacks cannot strike undead/);
 assert.match(inspectionContext(s,skeleton),/No direct weapon threat/);
 rat.magicWeapon=true;
 assert.match(inspectionContext(s,skeleton),/Giant Rat I7 \(melee\)/);
});
test("enemy illusion flag never changes contextual information; blocked sight is reported honestly",()=>{
 const s=fixture(),enemy=summon(s,"Elf",1,8,5);
 s.terrain.push({name:"Wall",owner:0,x:6,y:5});
 const real=inspectionContext(s,enemy);
 assert.match(real,/Line of sight from Merlin: blocked/);
 assert.match(real,/No direct weapon threat to Merlin/);
 enemy.illusion=true;
 assert.equal(inspectionContext(s,enemy),real);
});
test("mounted Merlin is evaluated against the visible mount, not the hidden rider",()=>{
 const s=fixture(),merlin=R.wizard(s,0),mount=summon(s,"Horse",0,5,5),enemy=summon(s,"Giant Rat",1,5,4);
 merlin.mountedOn=mount.id;
 assert.match(inspectionContext(s,enemy),/Direct melee threat to Merlin’s mount/);
 assert.match(inspectionContext(s,mount),/Giant Rat F5/);
});
test("trapped units and spreading hazards are excluded; empty squares and completed battles have no context",()=>{
 const s=fixture(),m=R.wizard(s,0);
 summon(s,"Giant Rat",1,5,4,{trappedBy:99});
 summon(s,"Magic Fire",1,5,6,{hazard:true,move:0,stationary:true});
 assert.match(inspectionContext(s,m),/No direct weapon threat/);
 assert.equal(inspectionContext(s,{x:0,y:0}),"");
 s.phase="over";
 assert.equal(inspectionContext(s,m),"");
});
