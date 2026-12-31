import {alive,at,cell,legalMoves,los,mountOf,protectedUnit,same,shots,wizard} from "./rules.mjs";

// Evaluate only direct attacks from the visible positions, with fresh movement
// allowances. We don't predict paths, spells, hazard spread or AI choices.
// Copies cannot spend moves, set engagement or reveal an illusion's identity.
function attackModes(s,attacker,target){
 if(attacker.owner===target.owner||attacker.hazard)return [];
 const fresh={...attacker,remaining:attacker.name==="Shadow Wood"?1:attacker.move,shot:false,engaged:undefined};
 const modes=[];
 if(legalMoves(s,fresh).some(p=>same(p,target)))modes.push("melee");
 if(shots(s,{...fresh,remaining:0}).some(p=>same(p,target)))modes.push("ranged");
 return modes;
}

export function inspectionContext(s,p){
 const u=at(s,p);
 if(!u||s.phase==="over")return "";
 const notes=[];
 if(protectedUnit(s,u))notes.push("Shelter blocks direct melee and ranged attacks.");
 if(u.undead)notes.push("Ordinary attacks cannot strike undead without an undead attacker or magical weapon or bow.");
 if(u.owner===0){
   const threats=alive(s).map(v=>({v,modes:attackModes(s,v,u)})).filter(x=>x.modes.length);
   if(threats.length){
    const examples=threats.slice(0,2).map(({v,modes})=>v.name+" "+cell(v)+" ("+modes.join(" or ")+")");
    const more=threats.length-examples.length;
    notes.push("Direct threats with fresh moves: "+examples.join(", ")+(more?", plus "+more+" more":"")+".");
   }else notes.push("No direct weapon threat from current positions.");
 }else if(!u.hazard){
   const merlin=wizard(s,0),target=merlin&&(mountOf(s,merlin)||merlin);
   if(target){
    notes.push("Line of sight from Merlin: "+(los(s,merlin,u)?"clear":"blocked")+".");
    const modes=attackModes(s,u,target);
    const name=target===merlin?"Merlin":"Merlin’s mount";
    notes.push(modes.length?"Direct "+modes.join(" or ")+" threat to "+name+" with fresh moves.":"No direct weapon threat to "+name+" from here.");
   }
 }
 if(!notes.length)return "";
 return ". "+notes.join(" ")+" No multi-step paths, spells or spreading hazards predicted.";
}
