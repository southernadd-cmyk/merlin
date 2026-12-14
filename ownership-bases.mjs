// Tabletop ownership identities. Shape is independent of colour.
export const ownership=Object.freeze([
 {name:"blue circle",color:"#438bc7",shape:"circle"},
 {name:"red diamond",color:"#d84d51",shape:"diamond"},
 {name:"green triangle",color:"#63b55d",shape:"triangle"},
 {name:"purple square",color:"#a788db",shape:"square"},
 {name:"gold cross",color:"#e8c24a",shape:"cross"},
 {name:"teal crescent",color:"#39b8ae",shape:"crescent"},
 {name:"orange star",color:"#ed933d",shape:"star"},
 {name:"silver shield",color:"#d8e1ec",shape:"shield"}
].map(Object.freeze));
export function ownershipName(owner){return ownership[owner]?.name||"neutral stone"}
function outline(ctx,shape,x,y,r){
 ctx.beginPath();
 if(shape==="circle"){ctx.arc(x,y,r,0,Math.PI*2);return}
 if(shape==="crescent"){ctx.arc(x,y,r,0,Math.PI*2);ctx.moveTo(x+r*.62,y-r*.48);ctx.arc(x+r*.05,y-r*.48,r*.57,0,Math.PI*2,true);return}
 const custom={cross:[[-.34,-1],[.34,-1],[.34,-.34],[1,-.34],[1,.34],[.34,.34],[.34,1],[-.34,1],[-.34,.34],[-1,.34],[-1,-.34],[-.34,-.34]],diamond:[[0,-1],[1,0],[0,1],[-1,0]],square:[[-.82,-.82],[.82,-.82],[.82,.82],[-.82,.82]],shield:[[-.85,-.8],[.85,-.8],[.72,.35],[0,1],[-.72,.35]]};
 let points=custom[shape];if(!points){const n=shape==="triangle"?3:shape==="hexagon"?6:shape==="octagon"?8:10;points=Array.from({length:n},(_,i)=>{const a=-Math.PI/2+i*Math.PI*2/n,k=shape==="star"&&i%2?.46:1;return [Math.cos(a)*k,Math.sin(a)*k]})}
 points.forEach(([a,b],i)=>i?ctx.lineTo(x+a*r,y+b*r):ctx.moveTo(x+a*r,y+b*r));ctx.closePath();
}
// Tabletop rim and silhouette in the lower cell strip.
export function paintOwnership(ctx,owner,x,y,size,{contrast=false,alpha=1,secondary=false}={}){
 const id=ownership[owner]||{color:"#9c9b92",shape:"circle"},r=size*(secondary?.135:.31),cy=y+size*(secondary?.30:.17),cx=x+(secondary?size*.29:0);
 ctx.save();ctx.beginPath();ctx.rect(x-size*.48,y-size*.48,size*.96,size*.96);ctx.clip();ctx.globalAlpha=alpha;ctx.lineJoin="round";ctx.translate(cx,cy);ctx.scale(1.4,.82);ctx.translate(-cx,-cy);
 outline(ctx,id.shape,cx,cy+Math.max(1,r*.10),r);ctx.fillStyle="#151710";ctx.fill();
 outline(ctx,id.shape,cx,cy,r);ctx.fillStyle=contrast?"#fff":id.color;ctx.fill();ctx.strokeStyle=contrast?"#000":"#182017";ctx.lineWidth=Math.max(1.2,r*.14);ctx.stroke();
 outline(ctx,id.shape,cx,cy,r*.73);ctx.strokeStyle=contrast?"#000":"#fff7d1";ctx.lineWidth=Math.max(.8,r*.075);ctx.stroke();
 ctx.restore();
 // A second, independent visual code on the exposed front lip. Keep this
 // behind actor artwork and within the base footprint, including contrast mode.
 if(secondary)return;
 const markY=y+size*.405,markW=Math.max(1.4,size*.047),markH=Math.max(1.4,size*.045);
 ctx.save();ctx.beginPath();ctx.rect(x-size*.48,y-size*.48,size*.96,size*.96);ctx.clip();ctx.globalAlpha=alpha;ctx.fillStyle=contrast?"#000":"#182017";ctx.strokeStyle=contrast?"#fff":"#fff7d1";ctx.lineWidth=Math.max(.65,size*.015);
 const dot=(dx)=>{ctx.beginPath();ctx.arc(cx+dx*size*1.4,markY,markW*.65,0,Math.PI*2);ctx.fill();ctx.stroke()};
 const bar=(dx,w=1)=>{ctx.fillRect(cx+dx*size*1.4-markW*w/2,markY-markH/2,markW*w,markH);ctx.strokeRect(cx+dx*size*1.4-markW*w/2,markY-markH/2,markW*w,markH)};
 switch(owner){
 case 0:dot(0);break;
 case 1:bar(0,2);break;
 case 2:dot(-.052);dot(.052);break;
 case 3:bar(-.062);bar(.062);break;
 case 4:bar(0);dot(-.09);dot(.09);break;
 case 5:dot(-.09);dot(0);dot(.09);break;
 case 6:bar(-.09);bar(0);bar(.09);break;
 case 7:dot(-.085);bar(0,1.5);break;
 }
 ctx.restore();
}

 // Foreground ownership badge: stays inside the unit's cell, clear of large sprites.
 export function ownershipBadgeLayout(x,y,size,secondary=false){
  return {x:x+(secondary?.30:0)*size,y:y+size*(secondary?.30:.27),radius:size*(secondary?.145:.175)};
 }
 export function paintOwnershipBadge(ctx,owner,x,y,size,{contrast=false,alpha=1,secondary=false,badges=true}={}){
  const id=ownership[owner]||{color:"#9c9b92",shape:"circle"};
  const b=ownershipBadgeLayout(x,y,size,secondary),r=b.radius;
  ctx.save();ctx.globalAlpha=alpha;ctx.lineJoin="round";
  if(!secondary){
   // A contrasting front rim, drawn above the actor, makes the base visible again.
   ctx.beginPath();ctx.ellipse(x,y+size*.23,size*.39,size*.19,0,0,Math.PI);ctx.strokeStyle="#101510";ctx.lineWidth=size*.11;ctx.stroke();
   ctx.strokeStyle=contrast?"#fff":id.color;ctx.lineWidth=size*.065;ctx.stroke();
  }
  if(!badges){ctx.restore();return}
  // The dark backing separates the identity shape from any sprite or terrain colour.
  ctx.beginPath();ctx.arc(b.x,b.y,r*1.12,0,Math.PI*2);ctx.fillStyle="#101510";ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=Math.max(1,size*.026);ctx.stroke();
  outline(ctx,id.shape,b.x,b.y,r*.77);ctx.fillStyle=contrast?"#fff":id.color;ctx.fill();
  ctx.strokeStyle="#101510";ctx.lineWidth=Math.max(.8,size*.018);ctx.stroke();ctx.restore();
 }
