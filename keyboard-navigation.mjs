// Session-only opt-in, limited to the trusted Switch Game Hub parent.
export function keyboardEnabled(win){
 const q=new URLSearchParams(win.location.search);
 if(q.getAll("hubKeyboard").length!==1||q.get("hubKeyboard")!=="1")return false;
 try{return win.parent!==win&&win.parent.location.origin===win.location.origin&&/^\/switch\/(?:index\.html)?$/.test(win.parent.location.pathname)}catch{return false}
}

// Keep board pages small; explicit restoration chooses the page containing
// the previous row/square rather than the first page on Cancel or Back.
export function boardPage(entries,page=0,restoreId=null,size=3){
 const found=entries.findIndex(x=>x.id===restoreId),pages=Math.max(1,Math.ceil(entries.length/size));
 const index=found>=0?Math.floor(found/size):Math.max(0,Math.min(page,pages-1));
 return {index,pages,items:entries.slice(index*size,(index+1)*size)};
}
export function createKeyboardBridge({doc,speak,highlight}){
 let items=[],active=false,rendering=false;
 const focused=()=>doc.hasFocus()?items.find(x=>x.element===doc.activeElement)||null:null;
 function paint(){highlight(focused())}
 doc.addEventListener("focusin",()=>{paint();const item=focused();if(item&&!rendering&&active)speak(item.label)});
 doc.addEventListener("focusout",()=>queueMicrotask(paint));
 return {
  get active(){return active},
  sync(context,{restoreId=null,move=true,mechanic=false}={}){
   items=context?.items||[];active=!!context&&!mechanic;
   rendering=true;
   if(move&&doc.hasFocus()){
    const target=items.find(x=>x.id===restoreId)||items[0];
    if(target&&doc.activeElement!==target.element)target.element.focus();
   }
   rendering=false;paint();
  },
  align(){},cancelInput(){},
  announce(text){if(active){const item=focused();return speak([text,item?.label].filter(Boolean).join(". "))}},
 };
}
