// Four-bit cardinal connectivity. Same spell and owner only; never join rivals.
export const connectedKinds=new Set(["Wall","Magic Fire","Gooey Blob"]);
export const directions=[[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]];
export function connectionMask(unit,units){
 if(!connectedKinds.has(unit.name))return 0;
 return directions.reduce((mask,[dx,dy,bit])=>mask|(units.some(v=>!v.dead&&v.name===unit.name&&v.owner===unit.owner&&v.x===unit.x+dx&&v.y===unit.y+dy)?bit:0),0)
}
// Pixel-art edge connectors meet at exactly the cell boundary. The
// existing central sprite remains in front. All 16 masks are composited.
export function paintConnections(ctx,name,mask,x,y,size){
 if(!mask||!connectedKinds.has(name))return;
 const palette=name==="Wall"?["#302a32","#80756a","#b8a27c","#e2cba0"]:name==="Magic Fire"?["#612052","#ac363b","#ef7924","#ffe18a"]:["#253b13","#518921","#95c63c","#d6ed77"];
 const width=name==="Wall"?.30:.24;
 ctx.save();ctx.translate(x,y);ctx.scale(size/32,size/32);
 for(const [dx,dy,bit] of directions){if(!(mask&bit))continue;ctx.save();ctx.translate(16,16);ctx.rotate(Math.atan2(dy,dx));for(let i=0;i<4;i++){const half=Math.max(1,Math.round(16*width)-i);ctx.fillStyle=palette[i];ctx.fillRect(0,-half,16,half*2)}if(name==="Wall"){ctx.fillStyle=palette[0];for(let i=6;i<16;i+=6)ctx.fillRect(i,-4,1,3)}ctx.restore()}
 ctx.restore();
}
