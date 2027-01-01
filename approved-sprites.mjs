// Approved directional artwork, uploaded at repository root.
export const spriteMap=Object.freeze({"Merlin":{"atlas":"wizards.png","column":0},"Morgan le Fay":{"atlas":"wizards.png","column":1},"Maugis":{"atlas":"wizards.png","column":2},"Medea":{"atlas":"wizards.png","column":3},"Nimue":{"atlas":"wizards.png","column":4},"Atlantes":{"atlas":"wizards.png","column":5},"Circe":{"atlas":"wizards.png","column":6},"Klingsor":{"atlas":"wizards.png","column":7},"Goblin":{"atlas":"humanoids.png","column":0},"Orc":{"atlas":"humanoids.png","column":1},"Elf":{"atlas":"humanoids.png","column":2},"Faun":{"atlas":"humanoids.png","column":3},"Ogre":{"atlas":"humanoids.png","column":4},"Giant":{"atlas":"humanoids.png","column":5},"King Cobra":{"atlas":"animals.png","column":0},"Dire Wolf":{"atlas":"animals.png","column":1},"Crocodile":{"atlas":"animals.png","column":2},"Bear":{"atlas":"animals.png","column":3},"Gorilla":{"atlas":"animals.png","column":4},"Lion":{"atlas":"animals.png","column":5},"Giant Rat":{"atlas":"animals.png","column":6},"Horse":{"atlas":"mounts.png","column":0},"Unicorn":{"atlas":"mounts.png","column":1},"Centaur":{"atlas":"mounts.png","column":2},"Pegasus":{"atlas":"mounts.png","column":3},"Gryphon":{"atlas":"flying.png","column":0},"Manticore":{"atlas":"flying.png","column":1},"Eagle":{"atlas":"flying.png","column":2},"Bat":{"atlas":"flying.png","column":3},"Harpy":{"atlas":"flying.png","column":4},"Hydra":{"atlas":"dragons.png","column":0},"Green Dragon":{"atlas":"dragons.png","column":1},"Red Dragon":{"atlas":"dragons.png","column":2},"Golden Dragon":{"atlas":"dragons.png","column":3},"Vampire":{"atlas":"undead.png","column":0},"Ghost":{"atlas":"undead.png","column":1},"Spectre":{"atlas":"undead.png","column":2},"Wraith":{"atlas":"undead.png","column":3},"Skeleton":{"atlas":"undead.png","column":4},"Zombie":{"atlas":"undead.png","column":5}});
export const CELL=96;
export const directions=["front","right","back","left"];
export function directionFor(dx,dy){if(!dx&&!dy)return 0;return Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy<0?2:0)}
const images=new Map();
export function loadApproved(onReady=()=>{},include=()=>true){
 return Promise.all([...new Set(Object.values(spriteMap).map(p=>p.atlas))].filter(include).map(atlas=>new Promise(resolve=>{
 const im=new Image();im.onload=()=>{const columns=Object.values(spriteMap).filter(p=>p.atlas===atlas).length;if(im.naturalWidth===columns*CELL&&im.naturalHeight===4*CELL){images.set(atlas,im);resolve(true)}else resolve(false)};im.onerror=()=>resolve(false);im.src=new URL(atlas,import.meta.url).href;
 }))).then(results=>{onReady();return results.every(Boolean)})
}
export function paintApproved(ctx,name,dir=0,x=0,y=0,size=96){
 const p=spriteMap[name],im=p&&images.get(p.atlas);if(!im)return false;
 ctx.imageSmoothingEnabled=false;ctx.drawImage(im,p.column*CELL,Math.max(0,Math.min(3,dir|0))*CELL,CELL,CELL,x,y,size,size);return true
}
