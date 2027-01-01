// Merlin's visual scan leaves DOM focus alone. Mirror only its current choice
// for assistive technology when the game's own speech is disabled or cannot
// start. The shared adapter remains the sole owner of selection and timing.
export function createScanAnnouncement(host,enabled){
 let current=null,generation=0,speechGeneration=0;
 const setText=text=>{if(host.textContent!==text)host.textContent=text};
 function highlight(item,state,context,speechEnabled=enabled){
  const next=item&&!state.suspended&&!state.parked
   ?{key:context.key,id:item.id,label:item.label}:null;
  const changed=current?.key!==next?.key||current?.id!==next?.id||current?.label!==next?.label;
  const voiceChanged=speechEnabled!==enabled;
  if(!changed&&!voiceChanged)return;
  if(changed)generation++;
  if(voiceChanged)speechGeneration++;
  current=next;enabled=speechEnabled;
  setText(!enabled&&current?current.label:"");
 }
 function speechEnabled(value){
  if(enabled===value)return;
  enabled=value;speechGeneration++;
  setText(!enabled&&current?current.label:"");
 }
 function observe(text,ticket){
  const attempt=++speechGeneration;
  if(!enabled||!ticket?.finished)return ticket;
  // A fresh adapter context can call speak before publishing its highlight.
  // Capture the matching choice after that synchronous paint has completed.
  queueMicrotask(()=>{
   if(attempt!==speechGeneration||!enabled||current?.label!==text)return;
   const seen=generation;
   Promise.resolve(ticket.finished).then(result=>{
    if(attempt!==speechGeneration||seen!==generation||!enabled)return;
    // Do not repeat a label that started, was intentionally superseded, or
    // completed normally (Hub/native speech may report slightly differently).
    if(!result?.started&&["disabled","unavailable","error","failed-to-start","timeout"].includes(result?.reason))
     setText(current.label);
   },()=>{if(attempt===speechGeneration&&seen===generation&&enabled)setText(current.label)});
  });
  return ticket;
 }
 const clear=()=>highlight(null,{},{});
 return {highlight,speechEnabled,observe,clear};
}
