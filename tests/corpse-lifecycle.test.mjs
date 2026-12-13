import test from "node:test";
import assert from "node:assert/strict";
import {createGame,wizard,kill,cast,castTargets,corpseAt,exposedCorpses,legalMoves,move,alive,chooseAICast} from "../rules.mjs";
function setup(){const s=createGame(2,4,123);s.round=2;s.players[0].hand=["Raise Dead"];s.players[1].hand=[];return s}
function creature(s,overrides={}){const w=wizard(s,0);const u={id:s.nextId++,name:"Goblin",owner:1,x:w.x+1,y:w.y,attack:2,defence:2,move:1,remaining:1,maneuver:5,resist:5,ranged:0,range:0,...overrides};s.units.push(u);return u}
const has=(points,u)=>points.some(p=>p.x===u.x&&p.y===u.y);
test("real corpses persist across serialization; illusions and undead do not leave corpses",()=>{
 const s=setup(),real=creature(s);kill(s,real);
 for(const props of [{illusion:true},{undead:true},{stationary:true}]){const u=creature(s,{x:5+s.nextId%3,y:7,...props});kill(s,u);assert.equal(u.corpse,false)}
 const restored=JSON.parse(JSON.stringify(s));assert.equal(corpseAt(restored,real).id,real.id);assert.ok(has(exposedCorpses(restored),real));assert.ok(!alive(restored).some(u=>u.id===real.id));
});
test("occupied or obstructed corpse cannot be raised; exposure restores eligibility",()=>{
 const s=setup(),w=wizard(s,0),u=creature(s,{x:w.x+3});kill(s,u);
 assert.ok(has(castTargets(s,0,"Raise Dead"),u));
 const blocker=creature(s,{x:u.x,y:u.y});assert.ok(!has(castTargets(s,0,"Raise Dead"),u));blocker.x=w.x+1;
 assert.ok(!has(castTargets(s,0,"Raise Dead"),u));blocker.y=w.y+2;
 assert.ok(has(castTargets(s,0,"Raise Dead"),u));u.x=14;u.y=9;assert.ok(!has(castTargets(s,0,"Raise Dead"),u));
});
test("successful Raise Dead transfers original creature and consumes spell; second death leaves no corpse",()=>{
 const s=setup(),u=creature(s);kill(s,u);s.seed=12345;
 assert.equal(cast(s,0,"Raise Dead",u),true);assert.equal(u.dead,false);assert.equal(u.corpse,false);assert.equal(u.owner,0);assert.equal(u.undead,true);assert.equal(u.remaining,0);assert.equal(s.players[0].hand.length,0);assert.ok(!corpseAt(s,u));assert.ok(alive(s).includes(u));assert.match(s.log.at(-1),/raises Goblin as an undead servant/);
 kill(s,u);assert.equal(u.corpse,false);assert.ok(!corpseAt(s,u));
});
test("failed Raise Dead consumes spell but preserves body",()=>{
 const s=setup(),u=creature(s);kill(s,u);s.seed=1500;s.players[0].ability=0;s.alignment=0; // First RNG roll is above the 50% casting chance.
 assert.equal(cast(s,0,"Raise Dead",u),true);assert.equal(u.dead,true);assert.equal(u.corpse,true);assert.equal(s.players[0].hand.length,0);assert.match(s.log.at(-1),/Raise Dead fails/);
});
test("ordinary melee cannot target a raised undead creature but magic weapons can",()=>{
 const s=setup(),u=creature(s,{undead:true}),w=wizard(s,0);s.phase="move";assert.ok(!has(legalMoves(s,w),u));assert.equal(move(s,w.id,u),false);w.magicWeapon=true;assert.ok(has(legalMoves(s,w),u));
});
test("rival wizard can raise an exposed corpse",()=>{
 const s=setup(),w=wizard(s,1),u=creature(s,{x:w.x-1,y:w.y,owner:0});kill(s,u);s.players[1].hand=["Raise Dead"];s.players[1].ability=5;s.seed=12345;
 assert.ok(has(castTargets(s,1,"Raise Dead"),u));assert.equal(cast(s,1,"Raise Dead",u),true);assert.equal(u.owner,1);assert.equal(u.undead,true);assert.equal(u.dead,false);
});
