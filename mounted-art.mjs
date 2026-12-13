import {paintWizard} from "./pixel-art.mjs";
// Native 32px wizard heads and equipment remain identifiable. Separate
// mount and rider layers use a taller square texture without shrinking the mount.
export const saddlePositions=Object.freeze({
 Horse:[15,17],Unicorn:[14,17],Centaur:[11,19],Pegasus:[15,18],Gryphon:[15,19],Manticore:[14,19]
});
export function composeMounted(mountImage,mount,rider,{flip=false}={}){
 const c=document.createElement("canvas");c.width=c.height=48;
 const p=c.getContext("2d");p.imageSmoothingEnabled=false;
 const [sx,sy]=saddlePositions[mount.name]||[15,18],x=8+(flip?31-sx:sx),y=16+sy;
 p.drawImage(mountImage,8,16);
 const w=document.createElement("canvas");w.width=w.height=32;const q=w.getContext("2d");q.imageSmoothingEnabled=false;paintWizard(q,rider);
 // Saddle and bent boots are drawn beneath the upper body rather than
 // displaying a standing wizard on the creature's head.
 p.fillStyle="#261b15";p.fillRect(x-6,y-3,12,5);
 p.fillStyle="#956b40";p.fillRect(x-5,y-3,10,2);
 p.fillStyle="#261b15";p.fillRect(x-5,y,4,7);p.fillRect(x+2,y,4,7);
 p.fillStyle="#69503b";p.fillRect(x-4,y,2,5);p.fillRect(x+3,y,2,5);
 p.fillStyle="#201b18";p.fillRect(x-6,y+5,5,2);p.fillRect(x+2,y+5,5,2);
 // Keep the complete head, hat, robe top, armour and held equipment.
 p.drawImage(w,0,0,32,23,x-12,y-23,24,23);
 return c;
}
