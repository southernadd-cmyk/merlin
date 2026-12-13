import {W,H} from "./rules.mjs";
// One projection for both renderers, labels, highlighting and pointer input.
// Leave a gutter for coordinates and a separate strip for the caption.
export function boardLayout(width,height){
 const left=width<480?22:34,top=30,right=8,bottom=42;
 const scale=Math.max(.1,Math.min((width-left-right)/W,(height-top-bottom)/H));
 const x0=left+(width-left-right-W*scale)/2,y0=top+(height-top-bottom-H*scale)/2;
 const cx=x0+W*scale/2,cy=y0+H*scale/2;
 return {width,height,scale,x0,y0,cx,cy,pos:(x,y)=>[x0+(x+.5)*scale,y0+(y+.5)*scale]};
}
export function squareFromPoint(layout,x,y){
 const col=Math.floor((x-layout.x0)/layout.scale),row=Math.floor((y-layout.y0)/layout.scale);
 return col>=0&&col<W&&row>=0&&row<H?{x:col,y:row}:null;
}
export function cameraBounds(layout){
 const {width,height,scale,cx,cy}=layout;
 return {left:-cx/scale,right:(width-cx)/scale,top:cy/scale,bottom:-(height-cy)/scale};
}
