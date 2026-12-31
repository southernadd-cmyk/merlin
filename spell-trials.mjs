// Fixed fictional training positions using the unmodified battle rules.
// The real battle and its saved progress never enter this module.
import * as R from "./rules.mjs";
export const spellTrials=[
 {id:"illusion",title:"The phantom",spell:"Disbelieve",goal:"Dispel the false creature without harming the real one. The apprentice witnessed Morgan use the Illusion option for the northern creation; the other was a real cast.",hint:"Disbelieve is always available and only destroys illusions. Choose the northern Ogre."},
 {id:"raise",title:"An undead archer",spell:"Raise Dead",goal:"Raise a fallen creature that can shoot at range. Choose carefully: Merlin has one Raise Dead spell.",hint:"An Elf has ranged combat 2 and range 6. An Ogre cannot shoot. Both corpses are exposed and in reach."},
 {id:"subversion",title:"Turn the tide",spell:"Subversion",goal:"Recruit the rival with the weaker magic resistance. The Crocodile has resistance 2; the Unicorn has resistance 9.",hint:"Subversion is more effective against lower magic resistance. Resistance 2 gives a 70 percent conversion chance; resistance 9 gives zero."}
];
export function createSpellTrial(id){
 const spec=spellTrials.find(t=>t.id===id);if(!spec)return null;
 const game=R.createGame(2,4,42);game.players[0].hand=spec.spell==="Disbelieve"?[]:[spec.spell];game.players[1].hand=[];
 const creature=(name,x,y,illusion=false)=>{
  const unit={...R.spells[name],id:game.nextId++,owner:1,x,y,illusion,remaining:R.spells[name].move};game.units.push(unit);return unit;
 };
 let target,decoy;
 if(id==="illusion"){target=creature("Ogre",3,3,true);decoy=creature("Unicorn",3,5);}
 else if(id==="raise"){target=creature("Elf",3,3);decoy=creature("Ogre",3,5);R.kill(game,target);R.kill(game,decoy);}
 else {target=creature("Crocodile",3,3);decoy=creature("Unicorn",3,5);}
 // Fixed valid RNG start for repeatable exercises, not altered casting or resistance rules.
 game.seed=42;
 return {spec,game,targetId:target.id,decoyId:decoy.id,attempted:false,won:false};
}
export function attemptSpellTrial(session,point){
 if(!session||session.attempted)return false;
 const {game,spec,targetId,decoyId}=session;
 if(!R.cast(game,0,spec.spell,point,false))return false;
 session.attempted=true;
 const target=game.units.find(u=>u.id===targetId),decoy=game.units.find(u=>u.id===decoyId);
 session.won=Boolean(spec.id==="illusion"?target.dead&&!target.corpse&&!decoy.dead:
  spec.id==="raise"?!target.dead&&target.owner===0&&target.undead&&target.ranged>0&&decoy.dead:
  !target.dead&&target.owner===0&&decoy.owner===1);
 return true;
}
