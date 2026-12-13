import {spells,magicEffects} from "./spell-data.mjs";
export const categories=[
 {name:"Summoned creatures",kinds:["summon"]},
 {name:"Attack and counter spells",kinds:["damage","alignmentAttack","disbelieve"]},
 {name:"Terrain and hazards",kinds:["structure","hazard"]},
 {name:"Equipment and other magic",kinds:["buff","self","subvert","raise","turmoil"]}
];
export function categorySpells(category){return Object.values(spells).filter(p=>p.implemented&&category.kinds.includes(p.kind)).sort((a,b)=>a.name.localeCompare(b.name))}
const effects={
 "Magic Bolt":"A ranged magical attack against an enemy. Combat strength 3.",
 "Lightning":"A stronger ranged magical attack against an enemy. Combat strength 6.",
 "Disbelieve":"Destroys an enemy illusion if suspected correctly. Reusable; real creatures survive.",
 "Law-1":"Shifts the universe towards Law.","Law-2":"Shifts the universe further towards Law.",
 "Chaos-1":"Shifts the universe towards Chaos.","Chaos-2":"Shifts the universe further towards Chaos."
};
export function libraryPages(name){
 const p=spells[name];if(!p?.implemented)return [];
 const alignment=p.align===0?"Neutral":(p.align>0?"Law ":"Chaos ")+Math.abs(p.align);
 const base="Base casting chance "+p.chance+"%. Alignment: "+alignment+".";
 if(p.kind==="summon")return [
 base+" Summons a creature beside the wizard. Illusions always cast but can be Disbelieved.",
 "Combat "+p.attack+". Defence "+p.defence+". Movement "+p.move+". Manoeuvre "+p.maneuver+". Resistance "+p.resist+".",
 (p.ranged?"Ranged combat "+p.ranged+", range "+p.range+". ":"No ranged attack. ")+(p.flying?"Can fly. ":"Ground movement. ")+(p.undead?"Undead; ordinary attacks cannot harm it. ":"")+(p.mount?"Can carry a friendly wizard.":"Cannot be ridden.")
 ];
 const targeting=p.kind==="disbelieve"?"Targets enemy creatures, excluding stationary units and hazards.":p.kind==="alignmentAttack"?"Targets enemy units anywhere on the board; protected wizards excluded.":p.kind==="turmoil"?"Cast on the wizard; affects the whole battlefield.":p.kind==="self"||p.kind==="buff"?"Cast on your own wizard.":"Casting range "+p.castRange+". Line of sight required.";
 return [base+" "+targeting,magicEffects[name]||effects[name]||"See the full rules."];
}
