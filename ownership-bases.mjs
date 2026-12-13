// Tabletop ownership identities. Shape is independent of colour.
export const ownership=Object.freeze([
 {name:"blue circle",color:"#438bc7",shape:"circle"},
 {name:"red diamond",color:"#d84d51",shape:"diamond"},
 {name:"green triangle",color:"#63b55d",shape:"triangle"},
 {name:"purple square",color:"#a788db",shape:"square"},
 {name:"gold hexagon",color:"#e8c24a",shape:"hexagon"},
 {name:"teal octagon",color:"#39b8ae",shape:"octagon"},
 {name:"orange star",color:"#ed933d",shape:"star"},
 {name:"silver shield",color:"#d8e1ec",shape:"shield"}
].map(Object.freeze));
export function ownershipName(owner){return ownership[owner]?.name||"neutral stone"}
function outline(ctx,shape,x,y,r){
 ctx.beginPath();
 if(shape==="circle"){ctx.arc(x,y,r,0,Math.PI*2);return}
 const custom={diamond:[[0,-1],[1,0],[0,1],[-1,0]],square:[[-.82,-.82],[.82,-.82],[.82,.82],[-.82,.82]],shield:[[-.85,-.8],[.85,-.8],[.72,.35],[0,1],[-.72,.35]]};
 let points=custom[shape];if(!points){const n=shape==="triangle"?3:shape==="hexagon"?6:shape==="octagon"?8:10;points=Array.from({length:n},(_,i)=>{const a=-Math.PI/2+i*Math.PI*2/n,k=shape==="star"&&i%2?.46:1;return [Math.cos(a)*k,Math.sin(a)*k]})}
 points.forEach(([a,b],i)=>i?ctx.lineTo(x+a*r,y+b*r):ctx.moveTo(x+a*r,y+b*r));ctx.closePath();
}
// Tabletop rim and silhouette in the lower cell strip.
export function paintOwnership(ctx,owner,x,y,size,{contrast=false,alpha=1,secondary=false}={}){
 const id=ownership[owner]||{color:"#9c9b92",shape:"circle"},r=Math.max(3,size*(secondary?.15:.31)),cy=y+size*.39,cx=x+(secondary?size*.30:0);
 ctx.save();ctx.globalAlpha=alpha;ctx.lineJoin="round";ctx.translate(cx,cy);ctx.scale(1,.46);ctx.translate(-cx,-cy);
 outline(ctx,id.shape,cx,cy+Math.max(1,r*.10),r);ctx.fillStyle="#151710";ctx.fill();
 outline(ctx,id.shape,cx,cy,r);ctx.fillStyle=contrast?"#fff":id.color;ctx.fill();ctx.strokeStyle=contrast?"#000":"#182017";ctx.lineWidth=Math.max(1.2,r*.14);ctx.stroke();
 outline(ctx,id.shape,cx,cy,r*.73);ctx.strokeStyle=contrast?"#000":"#fff7d1";ctx.lineWidth=Math.max(.8,r*.075);ctx.stroke();
 ctx.restore();
}
