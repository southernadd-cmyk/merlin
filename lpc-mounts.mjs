// Five locally bundled, cropped LPC frames. See LPC-CREDITS.txt.
export const mountAtlas="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAAAgCAMAAACioYPHAAAAYFBMVEUlHiFlLiDEtZ9rO0NuUDWLNyGNO0KPQx57Ukfd3d0AAAAuJiqLRCs5MTlmQjRLNi8cFB0tGhYHBQVuNypKKCaGOylLRExLJhoxJBlHHRNpKBhwRUSXWldxMRrfvQBZQjPH2DR+AAAAIHRSTlP/////////////AP///////////////////////////wkPVqoAAAMuSURBVHja7ZgNc5swDIZJ148NgYSRjU1Cmv//LyebLzsx9Laud9yuakoCNubxK8lWUpQHt+Ib8KsA62MD1p2iQwOC6l9ZHRmwR2MrOiwggHs2VYVu+8b6oyD9syBumiZ/WuT5wD4rfbE7gFB/oC/cclepFcvwQZ0C1tBsAwofEH40ZW0ue+0yP8jQDUSkqH3kE5tVaxp/NhEWeT6H+/pIFza8M4naMScT8MopVEiIeI/o+bouIHqrx7ORcATUxEx2fnatLGYBl7iQPoCnE+I2v0Ou0M50iryhhwuH1M9BwC4gCtf8cQUUMSQjJuObU6qvUD8+9orMrCGYUujntT7Dsc8qaVdOCZ7z6yhNThYoGjCyVv4ojucRsKvf63fouokVZkCFVWwBl/VDTM29WLT4ya+JtIW7rfe7Gpg48i5haiSKItEjYBDuERASwFHMez4oPCCbpQcnjY2q3tab02ZPI1A0Y9IQrrSqXTwcCOsJq559HXwcAMkPeb2a4OnwbyCOEJBXqbkyZ54hTBpxkxeuyzQxTg/CYcAlBImCpBIk7dM0PsAk4ujiEQ8C4R2gMaNIJ0iz2r8L3PnsKUOHBFAONrCfOQxiXipeRmhLEWwQIJ8nCnEQQE/YPT39KlPCKUkivhHQytBslWV+4SBS1aerQHjrmY3tvYpvZlAPya39jWcZg0cd8RYFIaE4VNYZ8s4Ni3WcxrK0TIxewZmumbO4KUQc9qWB6rW2IiHq3BbitPQrlaxBdxNY8khUXDR1qFYviHgzkEjY0sZmF1myF0PJaBdJrKm0zS5uruQQ+30lamc66LI3i+u1KiGSsF2W5pX1fu/0K/XkabgrFiI+ibV47unyy2HuyB4m0yyH09Rw0fOViUpFgLk6btrt4L2O9rkF8BK77EYlbOwQCCIMaVdApsd4yalLpq1dZWtpq1yIFUwBtY4FIZ3TZ3Kivm3u0jOXywGuBXpL+RDcA4Q+AbQbgCAjq50yGz5VmYZUbuIEjhS0cdruKLhv6nOEayI/VNTWuiio/hrw60p+CZAI8Ad/Xot//Z2EfAG1AEqhqYtjAaapqqEEODDg928z/xfgb6Pz4ckzJS7vAAAAAElFTkSuQmCC";
export function horseFrame(elapsed){return Number.isFinite(elapsed)&&elapsed>=0&&elapsed<240?1+Math.floor(elapsed/120):0}
export function boarSlot(layout){
 const {x0,y0,scale,width}=layout,right=x0+15*scale,size=Math.min(48,Math.floor(width-right-12),Math.floor(scale));
 return size>=24?{x:right+4,y:y0+5*scale-size/2,size}:null;
}
export function makeMountArt(onReady){
 const image=new Image();image.onload=()=>onReady?.();image.src=mountAtlas;
 function draw(ctx,slot,x,y,w,h,flip=false){
  if(!image.complete||image.naturalWidth!==160||image.naturalHeight!==32)return false;
  ctx.save();ctx.imageSmoothingEnabled=false;
  if(flip){ctx.translate(x+w,y);ctx.scale(-1,1);x=0;y=0}
  ctx.drawImage(image,slot*32,0,32,32,x,y,w,h);ctx.restore();return true
 }
 function cape(ctx,u){if(![3,4].includes(u.owner)||u.equipment?.armour||u.equipment?.shadow||u.equipment?.wings)return false;return draw(ctx,4,3,7,26,26)}
 return {draw,cape}
}
