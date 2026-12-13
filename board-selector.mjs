// Row/column selector, independent of the renderer and input device.
// Only legal candidate squares appear, with stable row and cell IDs.
export function groupSquares(points){
 const rows=new Map();
 for(const p of points){if(!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<0||p.x>=15||p.y<0||p.y>=10)continue;if(!rows.has(p.y))rows.set(p.y,new Map());rows.get(p.y).set(p.x,p)}
 return [...rows.entries()].sort((a,b)=>a[0]-b[0]).map(([y,cells])=>({y,id:"row-"+y,cells:[...cells.values()].sort((a,b)=>a.x-b.x)}))
}
export const squareId=p=>"square-"+p.x+"-"+p.y;
export const coordinates=p=>"Row "+(p.y+1)+", column "+(p.x+1);
