import test from "node:test";
import assert from "node:assert/strict";
import {createGame,wizard,move,legalMoves,advanceTerrain,chooseAIMove,playableSpells,beginMovement} from "../rules.mjs";
function fixture(){const s=createGame(2,4,123);s.phase="move";s.round=2;return s}
function tree(s,owner,x,y){const t={id:s.nextId++,name:"Magic Wood",owner,x,y};s.terrain.push(t);return t}
test("any wizard may enter an opponent's Magic Wood and receive a random spell on expiry",()=>{
 const s=fixture(),w=wizard(s,0),t=tree(s,1,w.x+1,w.y);
 assert.ok(legalMoves(s,w).some(p=>p.x===t.x&&p.y===t.y));assert.equal(move(s,w.id,t),true);
 const before=s.players[0].hand.slice();s.seed=12345;advanceTerrain(s);
 assert.equal(s.terrain.length,0);assert.equal(s.players[0].hand.length,before.length+1);
 assert.ok(playableSpells.includes(s.players[0].hand.at(-1)));assert.match(s.log.at(-1),/gains .* from Magic Wood/);
});
test("occupied wood may persist across rounds and AI waits for a spell",()=>{
 const s=fixture(),w=wizard(s,1);tree(s,0,w.x,w.y);const before=s.players[1].hand.length;
 s.seed=123;advanceTerrain(s);assert.equal(s.terrain.length,1);assert.equal(s.players[1].hand.length,before);assert.equal(chooseAIMove(s,w),null);
 s.seed=12345;advanceTerrain(s);assert.equal(s.players[1].hand.length,before+1);
});
test("empty wood expiry gives no spell; full spellbook receives no extra spell",()=>{
 const s=fixture(),w=wizard(s,0);tree(s,1,w.x,w.y);s.players[0].hand=Array(19).fill("Goblin");s.seed=12345;advanceTerrain(s);assert.equal(s.players[0].hand.length,19);assert.equal(s.terrain.length,0);
 tree(s,0,5,5);const before=s.players.map(p=>p.hand.length);s.seed=12345;advanceTerrain(s);assert.deepEqual(s.players.map(p=>p.hand.length),before);assert.equal(s.terrain.length,0);
});
test("Shadow Wood receives an action, strikes adjacent enemies and stays rooted",()=>{
 const s=fixture();s.phase="cast";const t={id:s.nextId++,name:"Shadow Wood",owner:0,x:5,y:5,stationary:true,hazard:false,attack:20,defence:4,maneuver:0,resist:9,move:0,ranged:0,range:0,remaining:0};
 s.units.push(t);s.players[1].hand=[];beginMovement(s);assert.equal(t.remaining,1);
 const enemy={id:s.nextId++,name:"Goblin",owner:1,x:6,y:5,attack:1,defence:1,move:1,remaining:1};s.units.push(enemy);
 assert.deepEqual(legalMoves(s,t),[{x:6,y:5}]);assert.equal(move(s,t.id,enemy),true);assert.equal(enemy.dead,true);assert.equal(t.x,5);assert.equal(t.y,5);assert.equal(t.remaining,0);assert.deepEqual(legalMoves(s,t),[]);
});
test("AI Shadow Wood selects an adjacent hostile creature",()=>{
 const s=fixture();const t={id:s.nextId++,name:"Shadow Wood",owner:1,x:5,y:5,stationary:true,hazard:false,attack:20,defence:4,move:0,remaining:1};
 s.units.push(t,{id:s.nextId++,name:"Goblin",owner:0,x:6,y:5,attack:1,defence:1,move:1,remaining:1});assert.deepEqual(chooseAIMove(s,t),{x:6,y:5});
});
