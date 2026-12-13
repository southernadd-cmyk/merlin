import test from "node:test";import assert from "node:assert/strict";import {boardLayout,squareFromPoint,cameraBounds,coordinateTrack} from "../board-view.mjs";import {W,H,grid} from "../rules.mjs";
for(const [w,h] of [[1000,800],[360,390],[500,250],[320,200]])test("overhead projection and hit testing "+w+"x"+h,()=>{
 const l=boardLayout(w,h),b=cameraBounds(l);
 for(const p of grid){const [x,y]=l.pos(p.x,p.y);assert.deepEqual(squareFromPoint(l,x,y),p);assert.ok(x>0&&x<w&&y>0&&y<h);
 const wx=p.x-(W-1)/2,wz=p.y-(H-1)/2;
 assert.ok(Math.abs((wx-b.left)/(b.right-b.left)*w-x)<1e-8);
 assert.ok(Math.abs((b.top+wz)/(b.top-b.bottom)*h-y)<1e-8)}
 assert.equal(l.pos(0,0)[1],l.pos(W-1,0)[1]);assert.equal(l.pos(0,0)[0],l.pos(0,H-1)[0]);assert.equal(squareFromPoint(l,l.x0-1,l.y0),null);assert.equal(squareFromPoint(l,l.x0,l.y0+H*l.scale+1),null);
 assert.ok(l.y0+H*l.scale<=h-42+1e-8);
});

for(const [w,h] of [[1000,800],[360,390],[500,250],[320,200],[1755,790],[160,100]])test("engraved coordinate track clearance "+w+"x"+h,()=>{
 const l=boardLayout(w,h),t=coordinateTrack(l);
 assert.ok(l.y0-t.columnY>=17&&l.x0-t.rowX>=18);
 assert.ok(t.columnY-t.fontSize/2>=3&&t.rowX-t.fontSize>=3);
 assert.ok(l.y0-(t.columnY+t.fontSize/2)>=5);
 assert.ok(l.x0-(t.rowX+t.fontSize*.65)>=3);
});
