// Hub profile saves v1: resolve once, before the battle or options are read.
export function saveKeys(search,embedded,parentOrigin,parentPath,origin){
 const query=new URLSearchParams(search);
 if(!query.has("hubProfile"))return {battle:"merlin-battle-v1",options:"merlin-options-v1"};
 const id=query.get("hubProfile");
 if(!embedded||parentOrigin!==origin||!/^\/switch\/(?:index\.html)?$/.test(parentPath)||!/^[a-f0-9]{32}$/.test(id)||query.getAll("hubProfile").length!==1)return {battle:null,options:null};
 const prefix="switch-hub-save-v1:"+id+":merlin:";
 return {battle:prefix+"battle",options:prefix+"options"};
}
export function browserSaveKeys(win){
 let parentOrigin="",parentPath="";
 try{parentOrigin=win.parent.location.origin;parentPath=win.parent.location.pathname}catch{}
 return saveKeys(win.location.search,win.parent!==win,parentOrigin,parentPath,win.location.origin);
}
export function readSave(storage,key){
 if(!key)return null;
 try{return JSON.parse(storage.getItem(key)||"null")}catch{return null}
}
export function writeSave(storage,key,value){
 if(!key)return false;
 try{storage.setItem(key,JSON.stringify(value));return true}catch{return false}
}
