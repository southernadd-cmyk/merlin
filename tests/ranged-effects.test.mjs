import test from "node:test";
import assert from "node:assert/strict";
import {attackStyle,breathPalette,rangedTravel} from "../attack-effects.mjs";
test("dragon breath, manticore spines and arrows have distinct presentation",()=>{
 for(const [name,style] of [["Green Dragon","green-breath"],["Red Dragon","red-breath"],["Golden Dragon","golden-breath"]]){assert.equal(attackStyle("ranged",name),style);assert.equal(breathPalette[style].length,3);assert.equal(attackStyle("melee",name),"melee")}
 assert.equal(attackStyle("ranged","Manticore"),"spine");
 for(const name of ["Elf","Centaur","Merlin"])assert.equal(attackStyle("ranged",name),"ranged");
 assert.equal(attackStyle("melee","Shadow Wood"),"branch");
});
test("ranged projectiles arrive at the target before impact",()=>{
 assert.equal(rangedTravel(0),0);assert.equal(rangedTravel(.12),0);assert.ok(Math.abs(rangedTravel(.3)-.5)<1e-9);assert.equal(rangedTravel(.48),1);assert.equal(rangedTravel(1),1);
});
