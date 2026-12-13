export const W=15,H=10;
export const grid=Array.from({length:W*H},(_,i)=>({x:i%W,y:Math.floor(i/W)}));
export const same=(a,b)=>a.x===b.x&&a.y===b.y;
export const distance=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))+.5*Math.min(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
import {spells,playableSpells,magicEffects} from "./spell-data.mjs";
export {spells,playableSpells,magicEffects};
const names=["Merlin","Morgana","Mordred","Nimue","Circe","Blaise","Taliesin","Viviane"],starts=[[1,4],[13,4],[7,1],[7,8],[1,1],[13,8],[1,8],[13,1]];
export function random(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
const die=s=>1+Math.floor(random(s)*10);
export const alive=s=>s.units.filter(u=>!u.dead&&!u.trappedBy);
export const at=(s,p)=>alive(s).find(u=>same(u,p));
export const wizard=(s,i)=>alive(s).find(u=>u.wizard&&u.owner===i);
export const terrain=s=>s.terrain||[];
export const terrainAt=(s,p)=>terrain(s).find(t=>same(t,p));
export const protectedUnit=(s,u)=>!!(u?.wizard&&terrainAt(s,u)?.name.match(/Castle|Citadel|Magic Wood/));
const vacant=(s,p)=>!at(s,p)&&!terrainAt(s,p);
const treeNear=(s,p)=>terrain(s).some(t=>t.name==="Magic Wood"&&distance(t,p)<=1.5)||alive(s).some(t=>t.name==="Shadow Wood"&&distance(t,p)<=1.5);
export const getUnit=(s,id)=>alive(s).find(u=>u.id===id);
export const say=(s,m)=>{s.log.push(m);if(s.log.length>100)s.log.shift();return m};
export function createGame(count=4,level=4,seed=Date.now()>>>0){
 const s={version:1,seed:seed>>>0,level,round:1,phase:"cast",alignment:0,players:[],units:[],terrain:[],nextId:1,log:[]};
 const pool=playableSpells;
 for(let i=0;i<Math.min(8,Math.max(2,count));i++){
 const difficulty=i===0?0:Math.max(0,Math.min(7,level-1));
 const roll=()=>Math.floor(random(s)*10);
 const attack=1+Math.floor(roll()/2)+Math.floor(difficulty/2),defence=1+Math.floor(roll()/2)+Math.floor(difficulty/2),maneuver=3+Math.floor(roll()/2)+Math.floor(difficulty/4),resist=6+Math.floor(roll()/4);
 const count=Math.min(19,10+Math.floor(roll()/2)+difficulty);
 const ability=roll()>5-Math.floor(difficulty/2)?Math.floor(roll()/4):0;
 const hand=Array.from({length:count},()=>pool[Math.floor(random(s)*pool.length)]);
 s.players.push({id:i,name:names[i],human:i===0,hand,alive:true,ability});
 const [x,y]=starts[i];s.units.push({id:s.nextId++,owner:i,name:names[i],wizard:true,x,y,attack,defence,move:1,maneuver,resist,ranged:0,range:0,remaining:1});
 }
 say(s,"Round 1. Choose Merlin's spell.");return s;
}
export function chance(s,name,owner=0){const p=spells[name];if(!p)return 0;const bonus=p.align&&Math.sign(p.align)===Math.sign(s.alignment)?Math.floor(Math.abs(s.alignment)/4)*10:0;return Math.min(100,p.chance+bonus+(s.players[owner]?.ability||0)*10)}
export function los(s,a,b){const n=Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));for(let i=1;i<n;i++){if(!vacant(s,{x:Math.round(a.x+(b.x-a.x)*i/n),y:Math.round(a.y+(b.y-a.y)*i/n)}))return false}return true}
export const corpseAt=(s,p)=>s.units.findLast(u=>u.dead&&u.corpse&&same(u,p));
export const exposedCorpses=s=>grid.filter(p=>vacant(s,p)&&corpseAt(s,p));
function baseStats(w){if(!w.baseStats)w.baseStats={attack:w.attack,defence:w.defence,move:w.move,flying:!!w.flying,ranged:w.ranged,range:w.range};return w.baseStats}
export function equipment(w){const b=baseStats(w),e=w.equipment||{};w.attack=b.attack+(e.weapon==="Magic Sword"?4:e.weapon==="Magic Knife"?2:0);w.defence=b.defence+(e.armour==="Magic Armour"?4:e.armour==="Magic Shield"?2:0)+(e.shadow?3:0);w.move=e.wings?6:e.shadow?3:b.move;w.flying=e.wings||b.flying;w.ranged=e.bow?3:b.ranged;w.range=e.bow?6:b.range;w.magicWeapon=!!e.weapon;w.magicBow=!!e.bow;return e}
function applyBuff(w,name){baseStats(w);const e=w.equipment??={};if(name==="Magic Armour"||name==="Magic Shield")e.armour=name;else if(name==="Magic Sword"||name==="Magic Knife")e.weapon=name;else if(name==="Magic Bow")e.bow=true;else if(name==="Magic Wings")e.wings=true;else if(name==="Shadow Form"){e.shadow=true;w.engaged=undefined}equipment(w)}
function breakShadow(w){if(w.equipment?.shadow){w.equipment.shadow=false;equipment(w)}}
export const resistanceChance=u=>Math.max(0,Math.min(100,(9-u.resist)*10));
export function castTargets(s,owner,name){const w=wizard(s,owner),p=spells[name];if(!w||!p?.implemented)return[];if(p.kind==="hazard"||p.kind==="structure")return terrainTargets(s,owner,name);if(p.kind==="self"||p.kind==="buff")return [{x:w.x,y:w.y}];if(p.kind==="raise")return exposedCorpses(s).filter(t=>distance(w,t)<=p.castRange&&los(s,w,t));if(p.kind==="subvert")return alive(s).filter(u=>u.owner!==owner&&!u.wizard&&!u.hazard&&!u.stationary&&distance(w,u)<=p.castRange&&los(s,w,u)).map(({x,y})=>({x,y}));if(p.kind==="summon")return grid.filter(t=>vacant(s,t)&&distance(w,t)<=p.castRange);return alive(s).filter(t=>t.owner!==owner&&!protectedUnit(s,t)&&(p.kind==="disbelieve"?!t.wizard&&!t.hazard&&!t.stationary:distance(w,t)<=p.range&&los(s,w,t))).map(({x,y})=>({x,y}))}

// Terrain occupies its own layer; shelter may coexist with a wizard.
// Stationary attackers and hazards occupy the creature layer for combat.
export function terrainTargets(s,owner,name){
 const w=wizard(s,owner),p=spells[name];if(!w||!p)return[];
 const pending=s.placement,placed=pending?.name===name&&pending.owner===owner?pending.placed:[];
 return grid.filter(t=>vacant(s,t)&&distance(w,t)<=p.castRange&&los(s,w,t)
  &&(!["Magic Wood","Shadow Wood"].includes(name)||!treeNear(s,t))
  &&(name!=="Wall"||!placed.length||placed.some(q=>distance(q,t)<=1.5)));
}
function makeTerrain(s,owner,name,t){
 if(name==="Shadow Wood"||name==="Gooey Blob"||name==="Magic Fire"){
  const shadow=name==="Shadow Wood",blob=name==="Gooey Blob";
  const u={name,id:s.nextId++,owner,x:t.x,y:t.y,stationary:true,hazard:!shadow,attack:shadow?2:0,defence:shadow?4:blob?1:0,maneuver:0,resist:shadow?9:blob?0:9,move:0,ranged:0,range:0,remaining:0};s.units.push(u);return u;
 }
 const item={name,owner,x:t.x,y:t.y,id:s.nextId++};(s.terrain??=[]).push(item);return item;
}
export function placeMore(s,t){
 const q=s.placement;if(!q||!terrainTargets(s,q.owner,q.name).some(p=>same(p,t)))return false;
 makeTerrain(s,q.owner,q.name,t);q.placed.push({x:t.x,y:t.y});q.left--;say(s,q.name+" placed at "+cell(t)+". "+q.left+" placements left.");
 if(!q.left||!terrainTargets(s,q.owner,q.name).length)delete s.placement;return true;
}
export function finishPlacement(s){delete s.placement}
function castTerrain(s,owner,name,t){
 makeTerrain(s,owner,name,t);say(s,name+" appears at "+cell(t)+".");
 if(name==="Wall"||name==="Shadow Wood"){s.placement={name,owner,left:name==="Wall"?3:7,placed:[{x:t.x,y:t.y}]};if(!terrainTargets(s,owner,name).length)finishPlacement(s)}
 else if(name==="Magic Wood"){for(let i=1;i<8;i++){const options=terrainTargets(s,owner,name).sort((a,b)=>distance(wizard(s,owner),a)-distance(wizard(s,owner),b));if(!options.length)break;makeTerrain(s,owner,name,options[0])}say(s,"Magic Wood grows around "+s.players[owner].name+".")}
}
function releaseBlob(s,u){for(const v of s.units.filter(v=>v.trappedBy===u.id)){delete v.trappedBy;if(!v.dead)say(s,v.name+" is freed from Gooey Blob.")}}
export function advanceTerrain(s){
 // Snapshot: new cells never spread twice in the same phase.
 const hazards=alive(s).filter(u=>u.hazard);
 for(const u of hazards){
  if(u.dead)continue;
  const roll=random(s);
  if(roll<(u.name==="Magic Fire"?.1:.06)){u.dead=true;releaseBlob(s,u);say(s,u.name+" disappears at "+cell(u)+".");continue}
  if(roll>.85)continue;
  const dirs=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]],d=dirs[Math.floor(random(s)*8)],t={x:u.x+d[0],y:u.y+d[1]};
  if(t.x<0||t.x>=W||t.y<0||t.y>=H||terrainAt(s,t))continue;
  const v=at(s,t);if(v&&(v.owner===u.owner||v.hazard||v.stationary))continue;
  if(v&&v.wizard){kill(s,v);say(s,v.name+" is consumed by "+u.name+".")}
  else if(v&&u.name==="Magic Fire"){if(v.defence+die(s)>=5+die(s))continue;kill(s,v);v.corpse=false;say(s,v.name+" burns in Magic Fire.")}
  const piece=makeTerrain(s,u.owner,u.name,t);if(v&&!v.dead&&u.name==="Gooey Blob"){v.trappedBy=piece.id;say(s,v.name+" is trapped by Gooey Blob.")}
  say(s,u.name+" spreads to "+cell(t)+".");if(terminal(s))return;
 }
 for(const t of [...terrain(s)]){if(t.name==="Wall")continue;if(random(s)>=.1)continue;
  const u=at(s,t);s.terrain=s.terrain.filter(a=>a.id!==t.id);
  if(t.name==="Magic Wood"&&u?.wizard){const hand=s.players[u.owner].hand;if(hand.length<19){const n=playableSpells[Math.floor(random(s)*playableSpells.length)];hand.push(n);say(s,u.name+" gains "+n+" from Magic Wood.")}else say(s,"Magic Wood vanishes; the spellbook is full.")}
  else say(s,t.name+" disappears at "+cell(t)+".");
 }
}

function kill(s,u){u.dead=true;releaseBlob(s,u);u.corpse=!u.wizard&&!u.illusion&&!u.undead&&!u.stationary;if(u.wizard){s.players[u.owner].alive=false;for(const a of s.units.filter(a=>!a.dead&&a.owner===u.owner)){a.dead=true;a.corpse=false;releaseBlob(s,a)}say(s,u.name+" falls. Their creations vanish.")}}
export function terminal(s){if(s.phase==="over")return true;const living=s.players.filter(p=>p.alive);if(!s.players[0].alive||living.length===1){s.phase="over";s.winner=living.length===1?living[0].name:null;say(s,s.players[0].alive?"Merlin wins the battle!":"Merlin has fallen.");return true}return false}
export function cast(s,owner,name,t,illusion=false){
 const p=spells[name],w=wizard(s,owner),hand=s.players[owner]?.hand;
 if(s.placement||!w||!p||!hand||s.phase!=="cast"||name!=="Disbelieve"&&!hand.includes(name)||!castTargets(s,owner,name).some(a=>same(a,t)))return false;
 if(!p.implemented)return false;
 if(name!=="Disbelieve")hand.splice(hand.indexOf(name),1);
 if(!(illusion&&p.kind==="summon")&&random(s)*100>=chance(s,name,owner)){say(s,w.name+"'s "+name+" fails.");return true}
 if(p.kind==="summon"){s.units.push({...p,id:s.nextId++,owner,x:t.x,y:t.y,illusion:!!illusion,remaining:p.move});say(s,w.name+" summons "+name+".")}
 else if(p.kind==="disbelieve"){const u=at(s,t);if(u.illusion){u.dead=true;say(s,w.name+" exposes "+u.name+" as an illusion.")}else say(s,u.name+" is real.")}
 else if(p.kind==="damage"){const u=at(s,t);if((name==="Lightning"?6:3)+die(s)>u.defence+die(s)){say(s,w.name+" strikes "+u.name+".");kill(s,u)}else say(s,u.name+" survives "+name+".")}
 else if(p.kind==="structure"||p.kind==="hazard"){castTerrain(s,owner,name,t)}
 else if(p.kind==="buff"){applyBuff(w,name);say(s,w.name+" casts "+name+". "+magicEffects[name])}
 else if(p.kind==="subvert"){const u=at(s,t);if(u.illusion||random(s)*100>=resistanceChance(u)){say(s,u.name+" resists Subversion.")}else{u.owner=owner;say(s,u.name+" joins "+w.name+".")}}
 else if(p.kind==="raise"){const u=corpseAt(s,t);u.dead=false;u.corpse=false;u.owner=owner;u.undead=true;u.illusion=false;u.remaining=0;say(s,w.name+" raises "+u.name+" as an undead servant.")}
 else say(s,w.name+" casts "+name+".");
 if(p.kind!=="disbelieve")s.alignment=Math.max(-127,Math.min(127,s.alignment+p.align));
 terminal(s);return true
}
function aiCast(s,owner){
 const w=wizard(s,owner);if(!w||s.phase==="over")return;
 const opts=[];for(const name of new Set(["Disbelieve",...s.players[owner].hand])){const p=spells[name];for(const t of castTargets(s,owner,name)){
 const u=at(s,t);let score=random(s)*(9-s.level)*.5;
 if(p.kind==="structure"||p.kind==="hazard"){const enemies=alive(s).filter(v=>v.owner!==owner&&!v.stationary);score+=p.kind==="hazard"?4-Math.min(4,...enemies.map(v=>distance(t,v)))*.4:2.5}
 else if(p.kind==="buff"){const e=w.equipment||{};const duplicate=(name==="Magic Shield"||name==="Magic Armour")?e.armour===name:(name==="Magic Sword"||name==="Magic Knife")?e.weapon===name:name==="Magic Bow"?e.bow:name==="Magic Wings"?e.wings:e.shadow;score+=duplicate?-20:3.8}
 else if(p.kind==="raise"){const corpse=corpseAt(s,t);score+=3+(corpse.attack+corpse.defence)*.2}
 else if(p.kind==="subvert")score+=2+resistanceChance(u)/100*(u.attack+u.defence)*.5;
 else if(p.kind==="summon")score+=2+(p.attack+p.defence)*.25+chance(s,name,owner)/100;else if(p.kind==="damage")score+=u.wizard?8:4;else if(p.kind==="disbelieve")score+=u.attack*.35;else score+=.1;
 opts.push({name,t,score,illusion:p.kind==="summon"&&chance(s,name,owner)<50&&random(s)<.6})
 }}
 opts.sort((a,b)=>b.score-a.score);if(opts.length){const o=opts[0];cast(s,owner,o.name,o.t,o.illusion);while(s.placement){const targets=terrainTargets(s,owner,o.name);if(!targets.length){finishPlacement(s);break}placeMore(s,targets[Math.floor(random(s)*targets.length)])}}
}
export function beginMovement(s){if(s.phase!=="cast"||s.placement)return;for(let i=1;i<s.players.length;i++){aiCast(s,i);if(s.phase==="over")return}advanceTerrain(s);if(s.phase==="over")return;for(const u of alive(s)){u.remaining=u.name==="Shadow Wood"?1:u.move;u.shot=false;u.engaged=undefined}s.phase="move";say(s,"Movement phase. Choose Merlin or a summoned creature.")}
export const adjacentEnemies=(s,u)=>alive(s).filter(v=>v.owner!==u.owner&&!v.hazard&&!protectedUnit(s,v)&&distance(u,v)<=1.5);
export function legalMoves(s,u){if(!u||u.remaining<=0||u.hazard)return[];return grid.filter(t=>{const d=distance(u,t),v=at(s,t),z=terrainAt(s,t);const limit=u.engaged?1.5:u.flying?u.remaining+.5:(u.remaining>=1?1.5:0);return d>0&&d<=limit&&(!z||(u.wizard&&z.name!=="Wall"&&(z.name==="Magic Wood"||z.owner===u.owner)&&!v))&&(!v||v.owner!==u.owner&&!protectedUnit(s,v)&&v.name!=="Magic Fire")&&(!u.stationary||!!v)&&(!v?.undead||u.undead||u.magicWeapon)&&(!u.engaged||!!v)})}
export function finishUnit(s,id){const u=getUnit(s,id);if(!u||s.phase!=="move")return false;u.remaining=0;return true}
export function move(s,id,t){const u=getUnit(s,id);if(s.phase!=="move"||!u||!legalMoves(s,u).some(a=>same(a,t)))return false;
 const v=at(s,t);if(!v&&!u.equipment?.shadow&&u.engaged===undefined&&adjacentEnemies(s,u).length){u.engaged=die(s)-1>=u.maneuver;if(u.engaged){say(s,u.name+" is engaged and cannot move away. Attack an adjacent enemy or finish movement.");return true}}if(v){u.remaining=0;breakShadow(u);if(v.undead&&!u.undead&&!u.magicWeapon){say(s,u.name+" cannot strike the undead.");return true}if(u.attack+die(s)>v.defence+die(s)){say(s,u.name+" defeats "+v.name+".");kill(s,v);if(!u.stationary&&!at(s,t)){u.x=t.x;u.y=t.y}}else say(s,u.name+" fails to defeat "+v.name+".")}else{u.remaining=u.flying?0:Math.max(0,u.remaining-distance(u,t));u.engaged=undefined;u.x=t.x;u.y=t.y;say(s,u.name+" moves to "+cell(t)+".")}terminal(s);return true}
export const shots=(s,u)=>u&&u.ranged&&!u.shot&&u.remaining<=0?alive(s).filter(v=>v.owner!==u.owner&&!protectedUnit(s,v)&&v.name!=="Magic Fire"&&(!v.undead||u.undead||u.magicBow)&&distance(u,v)<=u.range+.5&&los(s,u,v)):[];
export function shoot(s,id,t){const u=getUnit(s,id),v=at(s,t);if(s.phase!=="move"||!u||!v||!shots(s,u).some(a=>a.id===v.id))return false;u.shot=true;u.remaining=0;breakShadow(u);if(v.undead&&!u.undead&&!u.magicBow){say(s,u.name+" cannot strike the undead.");return true}if(u.ranged+die(s)>v.defence+die(s)){say(s,u.name+" shoots "+v.name+".");kill(s,v)}else say(s,u.name+"'s shot misses.");terminal(s);return true}
export function endRound(s){if(s.phase!=="move")return;for(let i=1;i<s.players.length;i++){for(const u of alive(s).filter(u=>u.owner===i)){while(u.remaining>0&&s.phase==="move"){
 const targets=alive(s).filter(v=>v.owner!==i);if(!targets.length)break;const options=legalMoves(s,u).map(t=>{const v=at(s,t);return {t,score:v?(v.wizard?-20:-8):Math.min(...targets.map(a=>distance(a,t)))+random(s)*.4}}).sort((a,b)=>a.score-b.score);if(!options.length)break;move(s,u.id,options[0].t);
 }if(s.phase==="over")return;finishUnit(s,u.id);const v=shots(s,u)[0];if(v)shoot(s,u.id,v);if(s.phase==="over")return;}}
 s.round++;s.phase="cast";say(s,"Round "+s.round+". Choose Merlin's spell.");}
export const cell=p=>String.fromCharCode(65+p.x)+(p.y+1);
export const alignment=s=>s.alignment===0?"Neutral":s.alignment>0?"Law "+s.alignment:"Chaos "+(-s.alignment);
export function describe(s,p){const u=at(s,p),c=corpseAt(s,p),z=terrainAt(s,p);return cell(p)+": "+(u?s.players[u.owner].name+"'s "+(u.wizard?"wizard":u.name)+(u.owner===0&&u.illusion?", illusion":"")+(u.undead?", undead":"")+(z?", sheltered in "+z.name:"")+(u.name==="Gooey Blob"&&s.units.some(v=>!v.dead&&v.trappedBy===u.id)?", holding a creature":""):z?z.name:c?"fallen "+c.name+", corpse":"empty");}
