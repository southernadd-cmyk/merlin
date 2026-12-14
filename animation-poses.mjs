// Pure presentation poses: no rules or state mutation.
export const clamp=t=>Math.max(0,Math.min(1,t));
export const timing=Object.freeze({move:320,death:720,spread:600,attack:700,spell:620});
export function travelPose(progress,flying=false){const t=clamp(progress),ease=t*t*(3-2*t),wave=Math.sin(Math.PI*t);return {progress:ease,lift:flying?wave*8:Math.abs(Math.sin(t*Math.PI*3))*wave*3,scale:1+(flying?.02:.035)*wave*Math.sin(t*Math.PI*6)}}
export function arrivalPose(progress,hazard=false){const t=clamp(progress),ease=1-(1-t)**3;return {opacity:ease,scale:hazard?.35+.65*ease:.75+.25*ease}}
export function fallPose(progress,spirit=false){const t=clamp(progress),fall=clamp(t/.65);return {opacity:1-t,angle:spirit?0:fall*fall*Math.PI/2,height:spirit?1+t*.3:1-fall*.55}}

// Real bodies settle into the persistent corpse; other deaths fade away.
export function corpseFallPose(progress){const t=clamp(progress),ease=t*t*(3-2*t);return {progress:ease,angle:ease*Math.PI/2,compression:1-.32*ease,saturation:1-.45*ease,brightness:1-.28*ease}}

export function resurrectionPose(progress){const t=clamp(progress),ease=t*t*(3-2*t);return {fall:1-ease,drop:18*(1-ease),glow:.55*Math.sin(Math.PI*t)}}

export function actionProgress(now,start,kind){return clamp((now-start)/timing[kind])}

export function deathProfile(unit,corpse=false){
 if(unit.illusion)return "illusion";
 if(corpse)return unit.flying?"airborne":unit.name.includes("Dragon")||["Giant","Ogre","Hydra","Bear","Gorilla"].includes(unit.name)?"heavy":"ground";
 if(["Ghost","Spectre","Wraith"].includes(unit.name))return "spirit";
 if(unit.undead)return "undead";
 if(unit.stationary)return "wither";
 return "vanish";
}
export function creatureFallProgress(progress,profile){
 const t=clamp(progress);
 if(profile==="airborne")return t*t;
 if(profile==="heavy")return 1-(1-t)**2;
 return t;
}
export function disappearancePose(progress,profile){
 const t=clamp(progress),base=fallPose(t,profile==="spirit");
 if(profile==="illusion")return {opacity:(1-t)*(1-.28*Math.sin(t*Math.PI*8)**2),angle:0,height:1,scale:1+.18*t,lift:0};
 if(profile==="spirit")return {...base,scale:1+.12*t,lift:18*t};
 if(profile==="undead"||profile==="wither")return {opacity:1-t,angle:0,height:Math.max(.1,1-t*.9),scale:1,lift:0};
 return {...base,scale:1,lift:0};
}
