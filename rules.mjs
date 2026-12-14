export const W=15,H=10;
export const startingWizardHP=level=>level<=2?3:level<=4?2:1;
export const firstRoundProtection=s=>s.round===1&&s.level<7;
export const wizardMaxHP=(u,s)=>u?.maxHP??startingWizardHP(s?.level??4);
export const wizardHP=(u,s)=>u?.dead?0:Math.max(1,Math.min(wizardMaxHP(u,s),u?.hp??wizardMaxHP(u,s)));
export const healthText=(u,s)=>wizardHP(u,s)+" of "+wizardMaxHP(u,s)+" health";
export const grid=Array.from({length:W*H},(_,i)=>({x:i%W,y:Math.floor(i/W)}));
export const same=(a,b)=>a.x===b.x&&a.y===b.y;
export const distance=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))+.5*Math.min(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
import {spells,playableSpells,magicEffects,initialSpells,attackCount} from "./spell-data.mjs";
export {spells,playableSpells,magicEffects,attackCount};
export const names=["Merlin","Morgan le Fay","Nimue","Maugis","Klingsor","Atlantes","Medea","Circe"],starts=[[1,4],[13,4],[7,1],[7,8],[1,1],[13,8],[1,8],[13,1]];
export function random(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
const die=s=>1+Math.floor(random(s)*10);
export const alive=s=>s.units.filter(u=>!u.dead&&!u.trappedBy&&!u.mountedOn);
export const at=(s,p)=>alive(s).find(u=>same(u,p));
export const wizard=(s,i)=>s.units.find(u=>!u.dead&&!u.trappedBy&&u.wizard&&u.owner===i);
export const riderOf=(s,m)=>s.units.find(w=>!w.dead&&w.mountedOn===m.id);
export const mountOf=(s,w)=>alive(s).find(m=>m.id===w.mountedOn);
function syncRider(s,m){const w=riderOf(s,m);if(w){w.x=m.x;w.y=m.y}}
export const turnLimit=s=>15+2*s.players.length;
export const terrain=s=>s.terrain||[];
export const terrainAt=(s,p)=>terrain(s).find(t=>same(t,p));
export const protectedUnit=(s,u)=>!!(u?.wizard&&terrainAt(s,u)?.name.match(/Castle|Citadel|Magic Wood/));
const vacant=(s,p)=>!at(s,p)&&!terrainAt(s,p);
const treeNear=(s,p)=>terrain(s).some(t=>t.name==="Magic Wood"&&distance(t,p)<=1.5)||alive(s).some(t=>t.name==="Shadow Wood"&&distance(t,p)<=1.5);
export const getUnit=(s,id)=>alive(s).find(u=>u.id===id);
export const say=(s,m)=>{if(s.rivalTurn?.capture)s.rivalTurn.lines.push(m);s.log.push(m);if(s.log.length>100)s.log.shift();return m};
export const STARTING_SPELLS=16;
// Dedicated role slots guarantee useful opening options without removing random hands.
const spellRoles=[
 [4,p=>p.kind==="summon"&&p.chance>=70],
 [1,p=>p.kind==="summon"&&p.mount],
 [2,p=>p.kind==="summon"&&p.chance<70&&!p.mount],
 [2,p=>p.kind==="damage"||p.kind==="alignmentAttack"],
 [2,p=>["Magic Shield","Magic Armour","Magic Castle","Dark Citadel","Shadow Form","Wall"].includes(p.name)],
 [1,p=>["Magic Wood","Magic Wings","Subversion","Raise Dead","Law-1","Law-2","Chaos-1","Chaos-2"].includes(p.name)]
];
export function dealSpellbook(s){
 const hand=[];
 const pick=pool=>{const choices=pool.filter(n=>hand.filter(x=>x===n).length<2);if(!choices.length)throw Error("Empty spell pool");hand.push(choices[Math.floor(random(s)*choices.length)])};
 for(const [count,accept] of spellRoles){const pool=initialSpells.filter(n=>accept(spells[n]));for(let i=0;i<count;i++)pick(pool)}
 while(hand.length<STARTING_SPELLS)pick(initialSpells);
 // Shuffle so guarantees do not dictate the order of the spellbook.
 for(let i=hand.length-1;i>0;i--){const j=Math.floor(random(s)*(i+1));[hand[i],hand[j]]=[hand[j],hand[i]]}
 return hand;
}
export const beginnerBonus=level=>level===1?3:level===2?2:0;
export function createGame(count=4,level=4,seed=Date.now()>>>0,safeMode=false){
 const s={version:1,seed:seed>>>0,level,round:1,phase:"cast",alignment:0,players:[],units:[],terrain:[],nextId:1,log:[]};
 if(safeMode===true)s.safeMode=true;
 for(let i=0;i<Math.min(8,Math.max(2,count));i++){
 const difficulty=i===0?0:Math.max(0,Math.min(7,level-1));
 const roll=()=>Math.floor(random(s)*10);
 const attack=1+Math.floor(roll()/2)+Math.floor(difficulty/2),defence=1+Math.floor(roll()/2)+Math.floor(difficulty/2),maneuver=3+Math.floor(roll()/2)+Math.floor(difficulty/4),resist=6+Math.floor(roll()/4);
 const ability=roll()>5-Math.floor(difficulty/2)?Math.floor(roll()/4):0;
 const hand=dealSpellbook(s);
 s.players.push({id:i,name:names[i],human:i===0,hand,alive:true,ability});
 const bonus=i===0?beginnerBonus(level):0;
 const [x,y]=starts[i];s.units.push({id:s.nextId++,owner:i,name:names[i],wizard:true,hp:startingWizardHP(level),maxHP:startingWizardHP(level),x,y,attack:attack+bonus,defence:defence+bonus,move:1,maneuver:maneuver+Math.min(2,bonus),resist,ranged:0,range:0,remaining:1});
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
export function castTargets(s,owner,name){const w=wizard(s,owner),p=spells[name];if(!w||!p?.implemented)return[];if(p.kind==="hazard"||p.kind==="structure")return terrainTargets(s,owner,name);if(p.kind==="alignmentAttack")return alignmentTargets(s,owner);if(p.kind==="turmoil"||p.kind==="self"||p.kind==="buff")return [{x:w.x,y:w.y}];if(p.kind==="raise")return exposedCorpses(s).filter(t=>distance(w,t)<=p.castRange&&los(s,w,t));if(p.kind==="subvert")return alive(s).filter(u=>u.owner!==owner&&!u.wizard&&!u.hazard&&!u.stationary&&!riderOf(s,u)&&distance(w,u)<=p.castRange&&los(s,w,u)).map(({x,y})=>({x,y}));if(p.kind==="summon")return grid.filter(t=>vacant(s,t)&&distance(w,t)<=p.castRange);return alive(s).filter(t=>t.owner!==owner&&!protectedUnit(s,t)&&(p.kind==="disbelieve"?!t.wizard&&!t.hazard&&!t.stationary:distance(w,t)<=p.range&&los(s,w,t))).map(({x,y})=>({x,y}))}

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
export function finishPlacement(s){delete s.placement;delete s.attackChain}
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
  const v=at(s,t);if(v&&(v.owner===u.owner||v.hazard||v.stationary))continue;if(v&&riderOf(s,v)){if(u.name==="Magic Fire"&&v.defence+die(s)<5+die(s)){kill(s,v);v.corpse=false}continue}
  if(v&&v.wizard){if(!kill(s,v))continue;say(s,v.name+" is consumed by "+u.name+".")}
  else if(v&&u.name==="Magic Fire"){if(v.defence+die(s)>=5+die(s))continue;kill(s,v);v.corpse=false;say(s,v.name+" burns in Magic Fire.")}
  const piece=makeTerrain(s,u.owner,u.name,t);if(v&&!v.dead&&u.name==="Gooey Blob"){v.trappedBy=piece.id;say(s,v.name+" is trapped by Gooey Blob.")}
  say(s,u.name+" spreads to "+cell(t)+".");if(terminal(s))return;
 }
 for(const t of [...terrain(s)]){if(t.name==="Wall")continue;if(random(s)>=.1)continue;
  const u=at(s,t);s.terrain=s.terrain.filter(a=>a.id!==t.id);
  if(t.name==="Magic Wood"&&u?.wizard){const hand=s.players[u.owner].hand;if(hand.length<19){const n=playableSpells[Math.floor(random(s)*playableSpells.length)];hand.push(n);say(s,u.name+" gains "+n+" from Magic Wood. The tree vanishes.")}else say(s,"Magic Wood vanishes; the spellbook is full.")}
  else say(s,t.name+" disappears at "+cell(t)+".");
 }
}


export function alignmentTargets(s,owner){return alive(s).filter(u=>u.owner!==owner&&!u.stationary&&!protectedUnit(s,u)).map(({x,y})=>({x,y}))}
function vanishCreations(s,owner){
 for(const u of s.units.filter(a=>!a.dead&&a.owner===owner&&!a.wizard)){kill(s,u);u.corpse=false}
 s.terrain=terrain(s).filter(t=>t.owner!==owner);
}
function alignmentHit(s,owner,name,t){const u=at(s,t);if(!u)return;
 const rider=riderOf(s,u),target=rider||u;
 if(random(s)*100>=resistanceChance(target)){say(s,target.name+" resists "+name+".");return}
 if(target.wizard){vanishCreations(s,target.owner);say(s,target.name+"'s creations vanish. The wizard survives.")}
 else{kill(s,target);target.corpse=false;say(s,name+" destroys "+target.name+".")}
}
export function attackMore(s,t){const q=s.attackChain;if(!q||s.phase!=="cast"||!alignmentTargets(s,q.owner).some(p=>same(p,t)))return false;
 alignmentHit(s,q.owner,q.name,t);q.left--;if(!q.left||!alignmentTargets(s,q.owner).length)delete s.attackChain;return true;
}
export function turmoil(s){
 // Move occupied cells as a group, including a shelter, its wizard, a mount
 // and rider, trapped creatures, and any corpse underneath. Fisher-Yates
 // selects distinct destination cells, preserving ownership and state.
 const groups=grid.map(p=>({p,units:s.units.filter(u=>(!u.dead||u.corpse)&&same(u,p)),terrain:terrain(s).filter(t=>same(t,p))})).filter(g=>g.units.length||g.terrain.length);
 const slots=grid.map(p=>({...p}));for(let i=slots.length-1;i>0;i--){const j=Math.floor(random(s)*(i+1));[slots[i],slots[j]]=[slots[j],slots[i]]}
 groups.forEach((g,i)=>{for(const u of [...g.units,...g.terrain])Object.assign(u,slots[i])});
 say(s,"Turmoil scatters the battlefield. All surviving wizards and creations have new positions.");
}
export function mountTargets(s,w){return w?.wizard&&!w.mountedOn&&w.remaining>0&&!w.engaged?alive(s).filter(m=>m.mount&&m.owner===w.owner&&!riderOf(s,m)&&distance(w,m)<=1.5):[]}
export function mount(s,wid,t){const w=getUnit(s,wid),m=at(s,t);if(s.phase!=="move"||!m||!mountTargets(s,w).some(u=>u.id===m.id))return false;
 w.mountedOn=m.id;w.x=m.x;w.y=m.y;w.remaining=0;m.remaining=0;m.shot=true;say(s,w.name+" mounts "+m.name+".");return true;
}
export function dismountTargets(s,m){const w=riderOf(s,m);return w&&m.remaining>0&&!m.engaged?grid.filter(t=>vacant(s,t)&&distance(m,t)>0&&distance(m,t)<=1.5):[]}
export function dismount(s,mid,t){const m=getUnit(s,mid),w=m&&riderOf(s,m);if(s.phase!=="move"||!w||!dismountTargets(s,m).some(p=>same(p,t)))return false;
 delete w.mountedOn;w.x=t.x;w.y=t.y;w.remaining=0;m.remaining=0;m.shot=true;say(s,w.name+" dismounts from "+m.name+".");return true;
}

export function kill(s,u){if(u.dead)return true;if(u.wizard){const safe=s.safeMode===true&&u.owner===0;u.hp=Math.max(safe||firstRoundProtection(s)?1:0,wizardHP(u,s)-1);if(u.hp>0){say(s,u.name+" survives the hit. "+healthText(u,s)+(safe?". Safe Mode protects Merlin.":firstRoundProtection(s)?". First-round protection is active.":"."));return false}}const w=riderOf(s,u);if(w){delete w.mountedOn;w.x=u.x;w.y=u.y;w.remaining=0;say(s,w.name+" survives the loss of "+u.name+".")}u.dead=true;releaseBlob(s,u);u.corpse=!u.wizard&&!u.illusion&&!u.undead&&!u.stationary;if(u.wizard){s.players[u.owner].alive=false;vanishCreations(s,u.owner);say(s,u.name+" falls. Their creations vanish.")}return true}
export function terminal(s){if(s.phase==="over")return true;const living=s.players.filter(p=>p.alive);if(s.demo?living.length<=1:!s.players[0].alive||living.length===1){s.phase="over";s.winner=living.length===1?living[0].name:null;say(s,s.demo?(s.winner?s.winner+" wins the battle!":"The battle ends in a draw."):s.players[0].alive?"Merlin wins the battle!":"Merlin has fallen.");return true}return false}
export function cast(s,owner,name,t,illusion=false,onResolved){
 const p=spells[name],w=wizard(s,owner),hand=s.players[owner]?.hand;
 if(s.placement||s.attackChain||!w||!p||!hand||s.phase!=="cast"||name!=="Disbelieve"&&!hand.includes(name)||!castTargets(s,owner,name).some(a=>same(a,t)))return false;
 if(!p.implemented)return false;
 if(name!=="Disbelieve")hand.splice(hand.indexOf(name),1);
 if(!(illusion&&p.kind==="summon")&&random(s)*100>=chance(s,name,owner)){say(s,w.name+"'s "+name+" fails.");return true}
 let applied=true;
 if(p.kind==="summon"){s.units.push({...p,id:s.nextId++,owner,x:t.x,y:t.y,illusion:!!illusion,remaining:p.move});say(s,w.name+" summons "+name+".")}
 else if(p.kind==="disbelieve"){const u=at(s,t);if(u.illusion){kill(s,u);u.corpse=false;say(s,w.name+" exposes "+u.name+" as an illusion.")}else {applied=false;say(s,u.name+" is real.")}}
 else if(p.kind==="damage"){const u=at(s,t);if((name==="Lightning"?6:3)+die(s)>u.defence+die(s)){say(s,w.name+" strikes "+u.name+".");kill(s,u)}else {applied=false;say(s,u.name+" survives "+name+".")}}
 else if(p.kind==="alignmentAttack"){alignmentHit(s,owner,name,t);const left=attackCount(name)-1;if(left&&alignmentTargets(s,owner).length)s.attackChain={name,owner,left}}
 else if(p.kind==="turmoil"){turmoil(s)}
 else if(p.kind==="structure"||p.kind==="hazard"){castTerrain(s,owner,name,t)}
 else if(p.kind==="buff"){applyBuff(w,name);say(s,w.name+" casts "+name+". "+magicEffects[name])}
 else if(p.kind==="subvert"){const u=at(s,t);if(u.illusion||random(s)*100>=resistanceChance(u)){applied=false;say(s,u.name+" resists Subversion.")}else{u.owner=owner;say(s,u.name+" joins "+w.name+".")}}
 else if(p.kind==="raise"){const u=corpseAt(s,t);u.dead=false;u.corpse=false;u.owner=owner;u.undead=true;u.illusion=false;u.remaining=0;say(s,w.name+" raises "+u.name+" as an undead servant.")}
 else say(s,w.name+" casts "+name+".");
 if(p.kind!=="disbelieve")s.alignment=Math.max(-127,Math.min(127,s.alignment+p.align));
 terminal(s);if(applied&&typeof onResolved==="function")onResolved({owner,name,kind:p.kind,illusion:!!illusion});return true
}
// Difficulty controls evaluation accuracy, not access to hidden enemy illusion flags.
export const aiProfile=level=>({skill:(Math.max(1,Math.min(8,level))-1)/7,noise:[4,3.2,2.5,1.8,1.2,.7,.3,.08][Math.max(1,Math.min(8,level))-1],mistake:[.55,.40,.20,.12,.07,.03,.01,0][Math.max(1,Math.min(8,level))-1]});
export function hitProbability(attack,defence){let wins=0;for(let a=1;a<=10;a++)for(let d=1;d<=10;d++)if(attack+a>defence+d)wins++;return wins/100}
const hostile=(s,owner)=>alive(s).filter(v=>v.owner!==owner&&!v.hazard);
const near=(units,p)=>Math.min(20,...units.map(v=>distance(v,p)));
const unitValue=u=>u.wizard?12:2+(u.attack+u.defence)*.25+(u.ranged||0)*.35+(u.undead?1:0);
const lethalValue=(s,u)=>u.wizard?(s.safeMode&&u.owner===0||firstRoundProtection(s)?3: wizardHP(u,s)===1?15:6):unitValue(u)+(riderOf(s,u)?4:0);
function danger(s,u,p){
 return hostile(s,u.owner).reduce((sum,v)=>{
 const d=distance(v,p),melee=(!u.undead||v.undead||v.magicWeapon)&&d<=Math.max(1.5,v.flying?v.move+.5:1.5+Math.max(0,v.move-1))?hitProbability(v.attack,u.defence):0;
 const ranged=v.ranged&&d<=v.range+.5&&(!u.undead||v.undead||v.magicBow)&&los(s,v,p)?hitProbability(v.ranged,u.defence):0;
 return sum+Math.max(melee,ranged);
 },0)
}
function terrainScore(s,owner,name,t){const w=wizard(s,owner),enemies=hostile(s,owner),d=distance(w,t),e=near(enemies,t);
 if(name==="Magic Castle"||name==="Dark Citadel"||name==="Magic Wood")return 5-d*.9+danger(s,w,w)*2;
 if(name==="Wall")return 3-d*.35-Math.abs(d+e-near(enemies,w))*.4;
 return 5-e*.65-d*.08;
}
function alignmentScore(s,owner,t){const u=at(s,t);if(!u)return 0;const v=riderOf(s,u)||u;const value=v.wizard?alive(s).filter(a=>a.owner===v.owner&&!a.wizard).reduce((sum,a)=>sum+unitValue(a)*.65,0)+terrain(s).filter(a=>a.owner===v.owner).length:unitValue(v);return resistanceChance(v)/100*value}
function bestTarget(s,targets,score,owner){const {noise}=aiProfile(s.players[owner]?.aiLevel??s.level);return targets.map(t=>({t,score:score(t)+random(s)*noise})).sort((a,b)=>b.score-a.score)[0]?.t}
export function chooseAICast(s,owner){
 const w=wizard(s,owner);if(!w||s.phase==="over")return;
 const {skill,noise,mistake}=aiProfile(s.players[owner]?.aiLevel??s.level),enemies=hostile(s,owner),army=alive(s).filter(v=>v.owner===owner&&!v.wizard&&!v.hazard),risk=danger(s,w,w);
 const opts=[];for(const name of new Set(["Disbelieve",...s.players[owner].hand])){const p=spells[name];for(const t of castTargets(s,owner,name)){
 const u=at(s,t),prob=chance(s,name,owner)/100;let value=0,illusion=false;
 if(p.kind==="summon"){
 const real=2+unitValue(p)*.75+(army.length<2?3:0)+(p.mount&&!w.mountedOn?1.5:0)+(near(enemies,t)<near(enemies,w)?1:0);
 // An illusion is certain to appear but discounted for exposure to Disbelieve.
 const fake=real*(.54+.12*(1-skill));illusion=prob<.7&&fake>real*prob&&random(s)<.55+skill*.35;
 value=(illusion?fake:real*prob)*(1-.18*skill*Math.min(1,army.length/4));
 }else if(p.kind==="damage")value=prob*hitProbability(name==="Lightning"?6:3,u.defence)*lethalValue(s,u)*(1+skill*.4);
 else if(p.kind==="alignmentAttack")value=prob*alignmentScore(s,owner,t)*(attackCount(name)===3?1.5:1);
 else if(p.kind==="subvert")value=prob*resistanceChance(u)/100*unitValue(u)*1.6;
 else if(p.kind==="raise")value=prob*(unitValue(corpseAt(s,t))+2);
 else if(p.kind==="disbelieve"){const suspicion=1-spells[u.name]?.chance/100;value=(Number.isFinite(suspicion)?suspicion:.15)*unitValue(u)*.7}
 else if(p.kind==="structure"||p.kind==="hazard")value=prob*terrainScore(s,owner,name,t);
 else if(p.kind==="buff"){const e=w.equipment||{};let gain=0;
 if(name==="Magic Shield")gain=e.armour?0:2;
 else if(name==="Magic Armour")gain=e.armour==="Magic Armour"?0:e.armour==="Magic Shield"?2:4;
 else if(name==="Magic Knife")gain=e.weapon?0:2;
 else if(name==="Magic Sword")gain=e.weapon==="Magic Sword"?0:e.weapon==="Magic Knife"?2:4;
 else if(name==="Magic Wings")gain=e.wings?0:4;
 else if(name==="Magic Bow")gain=e.bow?0:3;
 else if(name==="Shadow Form")gain=e.shadow?0:4;
 if(!gain)continue;value=prob*(gain+((name==="Magic Armour"||name==="Magic Shield"||name==="Shadow Form")?risk*3:0));
 }else if(p.kind==="turmoil")value=prob*(risk*3+(wizardHP(w,s)===1?1:0));
 else if(p.kind==="self"){const matching=s.players[owner].hand.filter(n=>Math.sign(spells[n].align)===Math.sign(p.align)).length;value=prob*(matching*.23+(Math.sign(s.alignment)!==Math.sign(p.align)?1:0))}
 opts.push({name,t,score:value+random(s)*noise,illusion})
 }}
 opts.sort((a,b)=>b.score-a.score);if(opts.length>1&&mistake>0&&random(s)<mistake){const alternatives=opts.filter(o=>o.name!==opts[0].name);if(alternatives.length)return alternatives[Math.floor(random(s)*alternatives.length)]}return opts[0]||null
}
const demoOpenings=[["Horse","Magic Sword"],["Gooey Blob","Magic Bolt"],["Elf","Magic Shield"],["Magic Fire","Lightning"],["Orc","Wall"],["Pegasus","Magic Wings"],["Skeleton","Law-1"],["Dire Wolf","Chaos-1"]];
export function createDemoBattle(seed=20261213){
 const s=createGame(8,4,seed);s.demo=true;
 for(const p of s.players){p.human=false;p.aiLevel=4;const opening=demoOpenings[p.id];p.hand=[...opening,...p.hand.filter(n=>!opening.includes(n))].slice(0,STARTING_SPELLS)}
 const first=wizard(s,0),peer=wizard(s,1);for(const k of ["attack","defence","maneuver","resist"])first[k]=peer[k];s.players[0].ability=s.players[1].ability;
 s.log=["Eight wizards enter the clearing."];return s
}
function chooseDemoCast(s,owner){
 const name=demoOpenings[owner]?.[s.round-1];if(!name||!s.players[owner].hand.includes(name))return null;
 const targets=castTargets(s,owner,name);if(!targets.length)return null;
 const t=targets.slice().sort((a,b)=>distance(a,{x:7,y:4})-distance(b,{x:7,y:4}))[0];
 return {name,t,illusion:false}
}
export function chooseAIMove(s,u){
 const {skill,noise,mistake}=aiProfile(s.players[u.owner]?.aiLevel??s.level),enemies=hostile(s,u.owner);if(!enemies.length)return null;
 const leader=u.wizard||riderOf(s,u),currentRisk=danger(s,u,u),currentNear=near(enemies,u);
 // A sheltered wizard with room for a spell should wait for Magic Wood to expire.
 if(u.wizard&&terrainAt(s,u)?.name==="Magic Wood"&&s.players[u.owner].hand.length<19)return null;
 const rivals=enemies.filter(v=>v.wizard||riderOf(s,v)),objectives=rivals.length?rivals:enemies;
 const urgency=Math.min(1,s.round/turnLimit(s));
 const allies=alive(s).filter(v=>v.owner===u.owner&&v.id!==u.id&&!v.hazard&&!v.wizard);
 const advantage=allies.length>=2||u.attack>=6||u.ranged>=3;
 const score=t=>{const v=at(s,t);if(v)return hitProbability(u.attack,v.defence)*lethalValue(s,v)-(leader?skill*currentRisk*3:0);
 const z=terrainAt(s,t),risk=danger(s,u,t);
 if(leader){
 const approach=near(objectives,u)-near(objectives,t);
 // Preserve retreat from genuine danger, but exploit safe opportunities
 // and advance behind a capable army rather than fleeing indefinitely.
 const initiative=(advantage?.8+skill*2:skill*.55)+urgency*skill;
 return (currentRisk-risk)*(4+skill*3)+approach*initiative+(z?2:0)+(u.wizard&&z?.name==="Magic Wood"&&s.players[u.owner].hand.length<19?4:0)-.5;
 }
 const progress=currentNear-near(enemies,t),objectiveProgress=near(objectives,u)-near(objectives,t);
 const firePosition=u.ranged&&enemies.some(e=>distance(t,e)<=u.range+.5&&los(s,t,e));
 return progress*(1.1-skill*.35)+objectiveProgress*(.3+skill*1.6+urgency*.7)-risk*skill*.3+(firePosition?1.5:0);
 };
 const candidates=legalMoves(s,u).map(t=>({t,score:score(t)+random(s)*noise*.35})).sort((a,b)=>b.score-a.score);
 const best=candidates[0];if(!leader&&candidates.length>1&&mistake>0&&random(s)<mistake)return candidates[Math.floor(random(s)*candidates.length)].t;return best&&best.score>(leader?.25:0)?best.t:null
}
export function chooseAIShot(s,u){return bestTarget(s,shots(s,u),v=>hitProbability(u.ranged,v.defence)*lethalValue(s,v),u.owner)}

function prepareMovement(s){
 if(s.phase==="over")return;for(const u of alive(s)){u.remaining=u.name==="Shadow Wood"?1:u.move;u.shot=false;u.engaged=undefined}s.phase="move";say(s,s.demo?"Movement phase.":"Movement phase. Choose Merlin or a summoned creature.")
}
function nextRound(s){
 if(s.phase==="over")return;
 if(s.round>=turnLimit(s)){s.phase="over";s.winner=null;s.draw=true;say(s,s.safeMode?"Safe Mode complete. Merlin survives "+s.round+" rounds. The battle ends in a draw.":"The battle ends in a draw after "+s.round+" rounds.");return}
 s.round++;s.phase="cast";say(s,"Round "+s.round+(s.demo?". Casting phase.":". Choose Merlin's spell."))
}
export function startRivals(s,kind){
 if(s.rivalTurn||s.phase!==kind||s.placement||s.attackChain)return false;
 if(kind!=="cast"&&kind!=="move")return false;
 s.rivalTurn={kind,owner:s.demo?0:1,stage:"intro",units:null,index:0,lines:[],current:null,page:0};return true
}
function rivalEvent(s,title,point,action,caption="",effect="",spellEffect="",origin=null,attackKind=""){
 const q=s.rivalTurn;q.lines=[];q.capture=true;const source=origin?{x:origin.x,y:origin.y,...(attackKind&&origin.id!=null?{id:origin.id}:{})}:null,target=point?{x:point.x,y:point.y}:null;
 try{action()}finally{q.capture=false}
 q.current={title,caption,effect,spellEffect,origin:source,...(attackKind?{attackKind}:{}),lines:q.lines.length?q.lines.slice():["No change to the battlefield."],point:target};q.page=0;
 return q.current
}
export function advanceRivals(s){
 const q=s.rivalTurn;if(!q)return null;
 q.current=null;q.page=0;
 if(s.phase==="over"){delete s.rivalTurn;return null}
 while(q.owner<s.players.length){
  const owner=q.owner,name=s.players[owner].name,w=wizard(s,owner);
  if(!w){q.owner++;q.stage="intro";continue}
  const title=name+(q.kind==="cast"?" — casting":" — movement");
  if(q.stage==="intro"){q.stage=q.kind==="cast"?"spell":"units";q.units=null;q.index=0;return rivalEvent(s,title,w,()=>say(s,name+(q.kind==="cast"?" prepares a spell.":" commands their army.")))}
  if(q.kind==="cast"){
   if(s.attackChain){const spell=s.attackChain.name,targets=alignmentTargets(s,owner);if(!targets.length){delete s.attackChain;continue}const t=bestTarget(s,targets,t=>alignmentScore(s,owner,t),owner);return rivalEvent(s,title,t,()=>attackMore(s,t),name+" uses "+spell+" at "+cell(t)+".","magic",spell,w)}
   if(s.placement){const spell=s.placement.name,targets=terrainTargets(s,owner,spell);if(!targets.length){finishPlacement(s);continue}const t=bestTarget(s,targets,t=>terrainScore(s,owner,spell,t),owner);return rivalEvent(s,title,t,()=>placeMore(s,t),name+" places "+spell+" at "+cell(t)+".","magic",spell,w)}
   if(q.stage==="spell"){q.stage="done";const o=(s.demo&&s.round<=2?chooseDemoCast(s,owner):null)||chooseAICast(s,owner);if(!o)return rivalEvent(s,title,w,()=>say(s,name+" passes casting."));return rivalEvent(s,title,o.t,()=>cast(s,owner,o.name,o.t,o.illusion),name+" casts "+o.name+" at "+cell(o.t)+".","magic",o.name,w)}
   q.owner++;q.stage="intro";continue
  }
  if(!q.units)q.units=alive(s).filter(u=>u.owner===owner&&!u.hazard).map(u=>u.id);
  if(q.index>=q.units.length){q.owner++;q.stage="intro";continue}
  const u=getUnit(s,q.units[q.index]);if(!u){q.index++;continue}
  if(u.wizard){const mounts=mountTargets(s,u);if(mounts.length){q.index++;const m=mounts[0];return rivalEvent(s,title,m,()=>mount(s,u.id,m),name+" chooses "+m.name+".","move")}}
  if(u.remaining>0){const t=chooseAIMove(s,u);if(t){const v=at(s,t);return rivalEvent(s,title,t,()=>move(s,u.id,t),name+"'s "+u.name+(v?" attacks "+v.name:" moves toward "+cell(t))+".",v?"combat":"move","",v?u:null,v?"melee":"")}
  }
  finishUnit(s,u.id);const v=chooseAIShot(s,u);q.index++;
  if(v)return rivalEvent(s,title,v,()=>shoot(s,u.id,v),name+"'s "+u.name+" fires at "+v.name+".","combat","",u,"ranged")
 }
 if(q.kind==="cast"&&q.stage!=="hazards"){q.stage="hazards";return rivalEvent(s,"Wild magic",null,()=>advanceTerrain(s),"Fire, blobs and magical shelters resolve.","magic")}
 const kind=q.kind;delete s.rivalTurn;if(kind==="cast")prepareMovement(s);else nextRound(s);return null
}
export function beginMovement(s){if(!startRivals(s,"cast"))return;while(s.rivalTurn)advanceRivals(s)}
export const adjacentEnemies=(s,u)=>alive(s).filter(v=>v.owner!==u.owner&&!v.hazard&&!protectedUnit(s,v)&&distance(u,v)<=1.5);
export function legalMoves(s,u){if(!u||u.remaining<=0||u.hazard)return[];return grid.filter(t=>{const d=distance(u,t),v=at(s,t),z=terrainAt(s,t);const limit=u.engaged?1.5:u.flying?u.remaining+.5:(u.remaining>=1?1.5:0);return d>0&&d<=limit&&(!z||(u.wizard&&z.name!=="Wall"&&(z.name==="Magic Wood"||z.owner===u.owner)&&!v))&&(!v||v.owner!==u.owner&&!protectedUnit(s,v)&&v.name!=="Magic Fire")&&(!u.stationary||!!v)&&(!v?.undead||u.undead||u.magicWeapon)&&(!u.engaged||!!v)})}
export function finishUnit(s,id){const u=getUnit(s,id);if(!u||s.phase!=="move")return false;u.remaining=0;return true}
export function move(s,id,t){const u=getUnit(s,id);if(s.phase!=="move"||!u||!legalMoves(s,u).some(a=>same(a,t)))return false;
 const v=at(s,t);if(!v&&!u.equipment?.shadow&&u.engaged===undefined&&adjacentEnemies(s,u).length){u.engaged=die(s)-1>=u.maneuver;if(u.engaged){say(s,u.name+" is engaged and cannot move away. Attack an adjacent enemy or finish movement.");return true}}if(v){u.remaining=0;breakShadow(u);if(v.undead&&!u.undead&&!u.magicWeapon){say(s,u.name+" cannot strike the undead.");return true}if(u.attack+die(s)>v.defence+die(s)){if(v.wizard){say(s,u.name+" hits "+v.name+".");kill(s,v)}else{say(s,u.name+" defeats "+v.name+".");kill(s,v)}if(!u.stationary&&!at(s,t)){u.x=t.x;u.y=t.y}}else say(s,u.name+" fails to defeat "+v.name+".")}else{u.remaining=u.flying?0:Math.max(0,u.remaining-distance(u,t));u.engaged=undefined;u.x=t.x;u.y=t.y;say(s,u.name+" moves to "+cell(t)+".")}syncRider(s,u);terminal(s);return true}
export const shots=(s,u)=>u&&u.ranged&&!u.shot&&u.remaining<=0?alive(s).filter(v=>v.owner!==u.owner&&!protectedUnit(s,v)&&v.name!=="Magic Fire"&&(!v.undead||u.undead||u.magicBow)&&distance(u,v)<=u.range+.5&&los(s,u,v)):[];
export function shoot(s,id,t){const u=getUnit(s,id),v=at(s,t);if(s.phase!=="move"||!u||!v||!shots(s,u).some(a=>a.id===v.id))return false;u.shot=true;u.remaining=0;breakShadow(u);if(v.undead&&!u.undead&&!u.magicBow){say(s,u.name+" cannot strike the undead.");return true}if(u.ranged+die(s)>v.defence+die(s)){say(s,u.name+" shoots "+v.name+".");kill(s,v)}else say(s,u.name+"'s shot misses.");terminal(s);return true}
export function endRound(s){if(!startRivals(s,"move"))return;while(s.rivalTurn)advanceRivals(s)}
export const cell=p=>String.fromCharCode(65+p.x)+(p.y+1);
export const alignment=s=>s.alignment===0?"Neutral":s.alignment>0?"Law "+s.alignment:"Chaos "+(-s.alignment);
export function describe(s,p){const u=at(s,p),c=corpseAt(s,p),z=terrainAt(s,p);return cell(p)+": "+(u?s.players[u.owner].name+"'s "+(u.wizard?"wizard, "+healthText(u,s):u.name)+(u.owner===0&&u.illusion?", illusion":"")+(u.undead?", undead":"")+(riderOf(s,u)?", ridden by "+riderOf(s,u).name+", "+healthText(riderOf(s,u),s):"")+(z?", sheltered in "+z.name:"")+(u.name==="Gooey Blob"&&s.units.some(v=>!v.dead&&v.trappedBy===u.id)?", holding a creature":""):z?z.name:c?"fallen "+c.name+", corpse"+(castTargets(s,0,"Raise Dead").some(t=>same(t,p))?", eligible for Merlin’s Raise Dead":", outside Merlin’s Raise Dead reach or line of sight"):"empty");}
