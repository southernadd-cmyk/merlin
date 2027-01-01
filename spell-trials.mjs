// Fixed fictional training positions using the unmodified battle rules.
// The real battle and its saved progress never enter this module.
import * as R from "./rules.mjs";
export const spellTrials=[
 {id:"illusion",title:"The phantom",spell:"Disbelieve",goal:"Dispel the false creature without harming the real one. The apprentice witnessed Morgan use the Illusion option for the northern creation; the other was a real cast.",hint:"Disbelieve is always available and only destroys illusions. Choose the northern Ogre."},
 {id:"raise",title:"An undead archer",spell:"Raise Dead",goal:"Raise a fallen creature that can shoot at range. Choose carefully: Merlin has one Raise Dead spell.",hint:"An Elf has ranged combat 2 and range 6. An Ogre cannot shoot. Both corpses are exposed and in reach."},
 {id:"subversion",title:"Turn the tide",spell:"Subversion",goal:"Recruit the rival with the weaker magic resistance. The Crocodile has resistance 2; the Unicorn has resistance 9.",hint:"Subversion is more effective against lower magic resistance. Resistance 2 gives a 70 percent conversion chance; resistance 9 gives zero."},
 {id:"mounted",title:"Unseat the army",spell:"Decree",goal:"Morgan rides a Horse and commands a Crocodile. Remove both creations with a single Decree while leaving Morgan alive.",hint:"Aim at Morgan's ridden Horse. Decree tests the rider's magic resistance there (7, giving a 20 percent chance after casting). A successful hit on a wizard removes all their creations, but the wizard survives. These fixed trial rolls are repeatable."},
 {id:"undead",title:"Blade against bone",spells:["Magic Sword","Magic Shield"],goal:"A Skeleton stands next to Merlin. Prepare him to strike it in melee next movement phase. Choose one enchantment; do not attack yet.",hint:"Only an undead attacker or an enchanted melee weapon may attack the undead. Magic Sword supplies that weapon; Magic Shield only improves defence."},
 {id:"alignment",title:"The balance of Law",spells:["Law-2","Chaos-2"],goal:"The world is 4 towards Law. Your real Pegasus summon has a 70 percent casting chance. Change the alignment to improve that chance for a later turn.",hint:"Pegasus is Law-aligned. Every 4 points of alignment in its favour adds 10 percentage points. Law-2 adds 4 Law; Chaos-2 adds 4 Chaos."}
];
export const trialSpells=spec=>spec.spells??[spec.spell];
export function createSpellTrial(id){
 const spec=spellTrials.find(t=>t.id===id);if(!spec)return null;
 const game=R.createGame(2,4,42);game.players[0].hand=trialSpells(spec).filter(n=>n!=="Disbelieve");game.players[1].hand=[];
 const creature=(name,x,y,illusion=false)=>{
  const unit={...R.spells[name],id:game.nextId++,owner:1,x,y,illusion,remaining:R.spells[name].move};game.units.push(unit);return unit;
 };
 let target,decoy;
 if(id==="illusion"){target=creature("Ogre",3,3,true);decoy=creature("Unicorn",3,5);}
 else if(id==="raise"){target=creature("Elf",3,3);decoy=creature("Ogre",3,5);R.kill(game,target);R.kill(game,decoy);}
 else if(id==="subversion"){target=creature("Crocodile",3,3);decoy=creature("Unicorn",3,5);}
 else if(id==="mounted"){
  const rival=R.wizard(game,1);Object.assign(rival,{x:3,y:4});
  target=creature("Horse",3,3);decoy=creature("Crocodile",3,5);
  // Establish the position using the real mounting rule before returning to casting.
  game.phase="move";if(!R.mount(game,rival.id,target))throw Error("Invalid mounted trial position");game.phase="cast";
  game.log=["Morgan rides a Horse. Choose your Decree target."];
 }else if(id==="undead"){
  target=creature("Skeleton",2,4);decoy=R.wizard(game,0);
 }else if(id==="alignment"){
  game.alignment=4;game.players[0].hand.push("Pegasus");target=R.wizard(game,0);decoy=target;
 }
 // Fixed valid RNG start for repeatable exercises, not altered casting or resistance rules.
 game.seed=42;
 return {spec,game,targetId:target.id,decoyId:decoy.id,attempted:false,won:false};
}
export function attemptSpellTrial(session,point,spell=session?.spec.spell){
 if(!session||session.attempted||!trialSpells(session.spec).includes(spell))return false;
 const {game,spec,targetId,decoyId}=session;
 const previousChance=spec.id==="alignment"?R.chance(game,"Pegasus"):null;
 if(!R.cast(game,0,spell,point,false))return false;
 session.attempted=true;
 const target=game.units.find(u=>u.id===targetId),decoy=game.units.find(u=>u.id===decoyId);
 session.won=Boolean(spec.id==="illusion"?target.dead&&!target.corpse&&!decoy.dead:
  spec.id==="raise"?!target.dead&&target.owner===0&&target.undead&&target.ranged>0&&decoy.dead:
  spec.id==="subversion"?!target.dead&&target.owner===0&&decoy.owner===1:
  spec.id==="mounted"?target.dead&&decoy.dead&&R.wizard(game,1)&&!R.wizard(game,1).mountedOn:
  spec.id==="undead"?R.legalMoves(game,R.wizard(game,0)).some(p=>R.same(p,target)):
  R.chance(game,"Pegasus")>previousChance);
 if(spec.id==="alignment")session.feedback="Pegasus casting chance: "+R.chance(game,"Pegasus")+" percent, previously "+previousChance+" percent.";
 if(spec.id==="undead")session.feedback=session.won?"Merlin can now target the adjacent Skeleton in melee.":"Merlin still cannot target the Skeleton in melee.";
 return true;
}
