import test from "node:test";
import assert from "node:assert/strict";
import {defaultRivalPace,rivalTiming,rivalMessage} from "../rival-presentation.mjs";
test("new games default to Normal; Relaxed retains its reading allowance",()=>{
 assert.equal(defaultRivalPace,1);
 assert.deepEqual(rivalTiming("A short line",0),{pace:2000,reading:2500});
 assert.deepEqual(rivalTiming("A short line",1),{pace:400,reading:1200});
 assert.deepEqual(rivalTiming("A short line",2),{pace:250,reading:750});
 const long=Array(35).fill("word").join(" ");
 assert.equal(rivalTiming(long,1).reading,10000);
 assert.equal(rivalTiming(long,2).reading,7000);
});
test("matching movement messages are compact but all distinct outcomes remain",()=>{
 const event={caption:"Nimue's Nimue moves toward A10.",lines:["Nimue moves to A10.","Engaged by a goblin."]};
 assert.equal(rivalMessage(event,0),"Nimue moves to A10.");
 assert.equal(rivalMessage(event,1),"Engaged by a goblin.");
 assert.equal(event.lines[0],"Nimue moves to A10.");
 const creature={caption:"Nimue's Goblin moves toward C4.",lines:["Goblin moves to C4."]};
 assert.equal(rivalMessage(creature,0),"Nimue's Goblin moves to C4.");
 for(const result of ["Goblin cannot escape engagement.","Goblin moves to C5.","Goblin carries Nimue."]){
  assert.equal(rivalMessage({...creature,lines:[result]},0),creature.caption+" "+result);
 }
});

test("replayed four-wizard round preserves the event cursor and reduces Normal idle/duplicate reading",async()=>{
 const R=await import("../rules.mjs"),s=R.createGame(4,4,91);
 let before=0,after=0,pages=0,compact=0;
 for(const kind of ["cast","move"]){
  R.startRivals(s,kind);
  while(s.rivalTurn){
   const e=s.rivalTurn.current||R.advanceRivals(s);
   if(!e)break;
   for(let p=0;p<e.lines.length;p++){
    const old=(p===0&&e.caption?e.caption+" ":"")+e.lines[p],fresh=rivalMessage(e,p);
    before+=Math.max(1500,Math.ceil(old.trim().split(/\s+/).length/3.5*1000));
    after+=rivalTiming(fresh,1).reading;pages++;if(old!==fresh)compact++;
   }
   R.advanceRivals(s);
  }
 }
 assert.equal(pages,15);assert.equal(compact,5);
 assert.ok(after<before*.8);
 const expected=R.createGame(4,4,91);R.beginMovement(expected);R.endRound(expected);assert.deepEqual(s,expected);
});

test("brief narration only skips unambiguous routine events",async()=>{
 const {briefRivalEvent}=await import("../rival-presentation.mjs");
 const move={effect:"move",caption:"Nimue's Goblin moves toward C4.",lines:["Goblin moves to C4."]};
 assert.equal(briefRivalEvent(move,0),true);
 assert.equal(briefRivalEvent(move,1),false);
 for(const e of [
  {...move,lines:["Goblin moves to C4.","Merlin falls."]},
  {...move,lines:["Goblin is engaged and cannot move away."]},
  {...move,lines:["Goblin moves to C5."]},
  {...move,effect:"combat"}, {...move,effect:"magic"},
  {effect:"move",caption:"Nimue chooses an Eagle.",lines:["Nimue mounts Eagle."]},
  {effect:"",caption:"",lines:["Nimue passes casting."]}
 ])assert.equal(briefRivalEvent(e,0),false);
 assert.equal(briefRivalEvent({effect:"",caption:"",lines:["Nimue commands their army."]},0),true);
 const R=await import("../rules.mjs"),g=R.createGame(4,4,91),expected=structuredClone(g);
 let skipped=0,read=0;
 for(const kind of ["cast","move"]){R.startRivals(g,kind);while(g.rivalTurn){const e=g.rivalTurn.current||R.advanceRivals(g);if(!e)break;for(let p=0;p<e.lines.length;p++)if(briefRivalEvent(e,p))skipped++;else read++;R.advanceRivals(g);}}
 R.beginMovement(expected);R.endRound(expected);
 assert.deepEqual(g,expected);assert.ok(skipped>=6&&read>0);console.log("Brief mode skips",skipped,"routine pages while retaining",read,"important pages");
});
