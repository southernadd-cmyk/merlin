// Presentation only: never alter the stored events or the rules cursor.
export const defaultRivalPace=1;
export function rivalTiming(text,setting=0){
 const profile=([{pace:2000,min:2500,words:2.5},{pace:400,min:1200,words:3.5},{pace:250,min:750,words:5}])[setting]||{pace:2000,min:2500,words:2.5};
 const count=text.trim().split(/\s+/).filter(Boolean).length;
 return {pace:profile.pace,reading:Math.max(profile.min,Math.ceil(count/profile.words*1000))};
}
export function rivalMessage(event,page){
 const result=event.lines[page]||"";
 if(page!==0||!event.caption)return result;
 // Collapse matching successful ordinary-movement captions and results only.
 // Failed attacks, mounts and all other results keep their exact narration.
 const caption=event.caption.match(/^(.+) moves toward ([A-O](?:10|[1-9]))\.$/);
 const moved=result.match(/^(.+) moves to ([A-O](?:10|[1-9]))\.$/);
 if(caption&&moved&&caption[2]===moved[2]&&(caption[1]===moved[1]||caption[1].endsWith("'s "+moved[1]))){
  const actor=caption[1]===moved[1]+"'s "+moved[1]?moved[1]:caption[1];
  return actor+" moves to "+moved[2]+".";
 }
 return event.caption+" "+result;
}

// Brief narration is explicitly optional. Never omit spells, combat, failed
// manoeuvres, mounts, hazard resolution or any additional result line.
export function briefRivalEvent(event,page){
 if(page!==0||event.lines.length!==1)return false;
 const result=event.lines[0];
 if(!event.effect&&!event.caption&&/^.+ (?:prepares a spell|commands their army)\.$/.test(result))return true;
 return event.effect==="move"&&!!event.caption&&
  /^.+ moves toward [A-O](?:10|[1-9])\.$/.test(event.caption)&&
  /^.+ moves to [A-O](?:10|[1-9])\.$/.test(result)&&
  rivalMessage(event,0)!==event.caption+" "+result;
}
