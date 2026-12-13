import test from "node:test";
import assert from "node:assert/strict";
import {creatureNames,paintCreature,paintWizard} from "../pixel-art.mjs";
import {spells} from "../rules.mjs";
function pixels(draw){const cells=new Array(32*32).fill("");const ctx={fillStyle:"",globalCompositeOperation:"source-over",fillRect(x,y,w,h){for(let j=Math.max(0,Math.floor(y));j<Math.min(32,Math.ceil(y+h));j++)for(let i=Math.max(0,Math.floor(x));i<Math.min(32,Math.ceil(x+w));i++)cells[j*32+i]=this.fillStyle}};draw(ctx);return cells}
test("each summon has a nonempty distinct pixel image",()=>{const expected=Object.values(spells).filter(s=>s.kind==="summon").map(s=>s.name).sort();assert.deepEqual([...creatureNames].sort(),expected);const art=creatureNames.map(n=>pixels(c=>paintCreature(c,n)));assert.ok(art.every(a=>a.filter(Boolean).length>=60));assert.equal(new Set(art.map(a=>a.join("|"))).size,32)});
test("all eight literary wizards have distinct sprites",()=>{const art=Array.from({length:8},(_,owner)=>pixels(c=>paintWizard(c,{owner})));assert.equal(new Set(art.map(a=>a.join("|"))).size,8);assert.ok(art.every(a=>a.filter(Boolean).length>=60))});
test("equipment changes wizard pixels",()=>{const a=pixels(c=>paintWizard(c,{owner:0}));const b=pixels(c=>paintWizard(c,{owner:0,equipment:{armour:true,weapon:"Magic Sword",wings:true,bow:true}}));assert.notDeepEqual(a,b)});
