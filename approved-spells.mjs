// Approved spell and terrain art. Coordinates mirror spell-art-manifest.json.
export const spellArt=Object.freeze({"Magic Wood":{"column":0,"row":0},"Shadow Wood":{"column":1,"row":0},"Magic Castle":{"column":2,"row":0},"Dark Citadel":{"column":3,"row":0},"Wall":{"column":4,"row":0},"Gooey Blob":{"column":5,"row":0},"Magic Fire":{"column":6,"row":0},"Magic Shield":{"column":0,"row":1},"Magic Armour":{"column":1,"row":1},"Magic Sword":{"column":2,"row":1},"Magic Knife":{"column":3,"row":1},"Magic Bow":{"column":4,"row":1},"Magic Wings":{"column":5,"row":1},"Shadow Form":{"column":6,"row":1},"Magic Bolt":{"column":0,"row":2},"Lightning":{"column":1,"row":2},"Vengeance":{"column":2,"row":2},"Decree":{"column":3,"row":2},"Dark Power":{"column":4,"row":2},"Justice":{"column":5,"row":2},"Law-1":{"column":0,"row":3},"Law-2":{"column":1,"row":3},"Chaos-1":{"column":2,"row":3},"Chaos-2":{"column":3,"row":3},"Disbelieve":{"column":4,"row":3},"Subversion":{"column":5,"row":3},"Raise Dead":{"column":6,"row":3},"Turmoil":{"column":7,"row":3}});
export const terrainArt=Object.freeze({"Wall":"wall-autotiles.png","Magic Fire":"fire-autotiles.png","Gooey Blob":"blob-autotiles.png"});
export const spellArtFiles=["spell-atlas.png",...Object.values(terrainArt)];
const images=new Map(),CELL=96;
export function loadSpellArt(){
 return Promise.all(spellArtFiles.map(file=>new Promise(resolve=>{
 const im=new Image();im.onload=()=>{const width=file==="spell-atlas.png"?768:384;if(im.naturalWidth!==width||im.naturalHeight!==384){resolve(false);return}images.set(file,im);resolve(true)};im.onerror=()=>resolve(false);im.src=new URL(file,import.meta.url).href
 }))).then(results=>results.every(Boolean))
}
export function paintSpellArt(ctx,name,x,y,size){
 const p=spellArt[name],im=images.get("spell-atlas.png");if(!p||!im)return false;
 ctx.imageSmoothingEnabled=false;ctx.drawImage(im,p.column*CELL,p.row*CELL,CELL,CELL,x,y,size,size);return true
}
export function paintTerrainArt(ctx,name,mask,x,y,size){
 const im=images.get(terrainArt[name]);if(!im)return false;
 const m=mask&15;ctx.imageSmoothingEnabled=false;ctx.drawImage(im,(m%4)*CELL,Math.floor(m/4)*CELL,CELL,CELL,x,y,size,size);return true
}
