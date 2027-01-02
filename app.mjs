import {defaultRivalPace,rivalTiming,rivalMessage,briefRivalEvent} from "./rival-presentation.mjs";
import {quickMoveAllowed} from "./quick-movement.mjs";
import {keyboardEnabled,boardPage,createKeyboardBridge} from "./keyboard-navigation.mjs";
import {createScanAnnouncement} from "./scan-announcement.mjs";
import {browserSaveKeys,readSave,writeSave} from "./profile-storage.mjs";
import {spellSignals,victorySignals,publish} from "./hub-achievements.mjs";
import * as R from "./rules.mjs";import {paintWizard} from "./pixel-art.mjs";import {wizardCanvas} from "./approved-equipment.mjs";import {render as scene,setBoardTap,paintLibraryArt,wizardAtlasReady,approvedArtReady} from "./scene.mjs";import {groupSquares,squareId,coordinates,selectorMode} from "./board-selector.mjs";
import {categories,categorySpells,libraryPages} from "./spell-library.mjs";
import {createGameAudio,soundMode,cueFor} from "./game-audio.mjs";
import {ownershipName} from "./ownership-bases.mjs";
import {inspectionContext} from "./battlefield-context.mjs";
import {spellTrials,trialSpells,createSpellTrial,attemptSpellTrial} from "./spell-trials.mjs";
const $=id=>document.getElementById(id),scan=window.NarbeScanManager,voice=window.NarbeVoiceManager;
const keyboardNavigation=keyboardEnabled(window);
if(keyboardNavigation){document.documentElement.setAttribute("data-scan-exclude","");$("game").dataset.keyboardNavigation="true";$("scan-status").hidden=true;$("choices").setAttribute("role","group");$("choices").setAttribute("aria-labelledby","title");$("choices").setAttribute("aria-describedby","message")}
const {battle:SAVE,options:PREF}=browserSaveKeys(window);let game=null,options={count:4,level:4,large:false,contrast:false,ownershipBadges:false,sound:true,rivalAuto:true,rivalPace:defaultRivalPace,rivalBrief:false,quickMove:false,safeMode:false};
let hubDisplay=null;
function applyHubDisplay(){
 const g=$("game");
 g.classList.toggle("large",options.large||hubDisplay?.largeText===true);
 g.classList.toggle("contrast",options.contrast||hubDisplay?.highContrast===true);
 if(hubDisplay){g.dataset.hubHighlight=hubDisplay.highlight;g.dataset.hubMotion=String(hubDisplay.reducedMotion)}
}
function receiveHubDisplay(e){
 if(e.source!==window.parent||e.origin!==location.origin||e.data?.type!=="switch-hub-display-settings-changed")return;
 const p=e.data.settings;
 if(!p||typeof p.highContrast!=="boolean"||typeof p.largeText!=="boolean"||typeof p.reducedMotion!=="boolean"||!["yellow","cyan","white","pink"].includes(p.highlight))return;
 hubDisplay={highContrast:p.highContrast,largeText:p.largeText,reducedMotion:p.reducedMotion,highlight:p.highlight};
 applyHubDisplay();
 if(!current||!artSettled)return; // The first complete board uses these settings.
 if(current?.title==="The ancient clearing"&&p.reducedMotion){const battle=demo;stopDemo();scene(battle||game,null,[])}
 else scene(demo||game,focus,boardMode?.cells||[]);
}
function load(key){try{return readSave(localStorage,key)}catch{return null}}
function put(key,value){try{writeSave(localStorage,key,value)}catch{}}
const saved=load(SAVE);if(saved?.version===1&&Array.isArray(saved.players)&&Array.isArray(saved.units))game=saved;Object.assign(options,load(PREF)||{});options.solvedTrials=spellTrials.map(t=>t.id).filter(id=>Array.isArray(options.solvedTrials)&&options.solvedTrials.includes(id));
let artSettled=false;
let demo=null,demoTimer=null,demoSeed=20261213,demoSerial=0;
let boardMode=null;let current=null,items=[],menuSerial=0,held=null,holdTimer=null,reverse=false,brake=false,focus=null,rivalPlayback=null,rivalHeld=false;
// Keep the illustrated composition while there is room. When the command
// content no longer fits (e.g. browser text enlargement), give it more space
// without changing its decisions or scan order. Measure intrinsic content,
// not a font-size or viewport guess.
const commandDeck=$("command"),gameRoot=$("game");
function revealCommand(button){
 if(!button||!commandDeck.contains(button)||!button.getClientRects().length)return;
 const deck=commandDeck.getBoundingClientRect(),target=button.getBoundingClientRect();
 const top=deck.top+commandDeck.clientTop,bottom=top+commandDeck.clientHeight;
 if(target.top<top||target.height>commandDeck.clientHeight)commandDeck.scrollTop+=target.top-top;
 else if(target.bottom>bottom)commandDeck.scrollTop+=target.bottom-bottom;
 // The extreme-height reflow is a scrollable game root, not a tiny clipped
 // deck. Follow the actual visible control (board-current for board picks).
 if(getComputedStyle(gameRoot).overflowY==="auto"){
  const a=button.getBoundingClientRect(),g=gameRoot.getBoundingClientRect(),top=g.top+gameRoot.clientTop,bottom=top+gameRoot.clientHeight;
  if(a.top<top||a.height>gameRoot.clientHeight)gameRoot.scrollTop+=a.top-top;
  else if(a.bottom>bottom)gameRoot.scrollTop+=a.bottom-bottom;
 }
}
function fitCommands(reset=false){
 if(reset){gameRoot.classList.remove("expanded-deck");commandDeck.scrollTop=0}
 if(!gameRoot.classList.contains("expanded-deck")&&commandDeck.scrollHeight>commandDeck.clientHeight+1)
  gameRoot.classList.add("expanded-deck");
 const firstButton=$("choices").querySelector("button");
 // A text-only enlargement can require a single column at narrow widths.
 // Use the user's actual computed size, including browser preferences.
 gameRoot.classList.toggle("wide-labels",!!firstButton&&parseFloat(getComputedStyle(firstButton).fontSize)>=27);
 const selected=keyboardNavigation?document.activeElement:boardMode?$("board-current"):$("choices").querySelector("button.scan");
 revealCommand(selected);
}
// Observe growing text as well as window changes: text-only zoom does not
// necessarily resize the viewport. Never alternate between layouts during
// a scan; reconsider the original composition at the next screen or resize.
const deckObserver=new ResizeObserver(()=>fitCommands());
for(const element of [commandDeck,$("message"),$("choices"),$("board-controls"),document.querySelector(".command-heading")])deckObserver.observe(element);
window.addEventListener("resize",()=>fitCommands(true));

const audio=createGameAudio(SafeAudio,options);
// Use device voices temporarily for a pinned download. Keep the saved voice,
// settings and the external reader's scanned-choice fallback unchanged.
const offlineNote=$("offline-speech-note");let offlineHelp=0;
function offlineVoiceNote(){if(!voice.isOffline())return "";return !voice.getSettings().ttsEnabled?"Offline: speech off. Text remains available.":voice.getOfflineVoice()?"Offline: device speech; saved voice unchanged.":"Offline speech unavailable. Text remains available."}
function refreshOfflineVoice(){const note=offlineVoiceNote();offlineNote.hidden=!note;if(note!==offlineNote.textContent)offlineNote.textContent=note;fitCommands()}
voice.onSettingsChange(()=>queueMicrotask(refreshOfflineVoice));window.addEventListener("online",refreshOfflineVoice);window.addEventListener("offline",refreshOfflineVoice);refreshOfflineVoice();
function requestHelp(text,communication=true){
 const fallback=()=>voice.speak(text,{force:true});
 if(!voice.isOffline())return communication?NarbeCommunicationSpeech.help(fallback,text):fallback();
 const revision=++offlineHelp;offlineNote.hidden=false;offlineNote.textContent="Help request: "+text;
 const ticket=NarbeCommunicationSpeech.help(fallback,text);
 ticket?.finished.then(result=>{if(revision!==offlineHelp)return;offlineNote.textContent="Help request: "+text+(result?.reason==="end"?" Device speech completed.":" Speech unavailable or stopped.");fitCommands()});
 return ticket;
}
const scanAnnouncement=keyboardNavigation?null:createScanAnnouncement($("scan-announcement"),voice.getSettings().ttsEnabled);
if(keyboardNavigation)$("scan-announcement").hidden=true;
else voice.onSettingsChange(()=>queueMicrotask(()=>scanAnnouncement.speechEnabled(voice.getSettings().ttsEnabled)));
const bridge=keyboardNavigation?createKeyboardBridge({doc:document,speak:t=>{audio.stop();return voice.speak(t)},highlight(item){revealCommand(item?.element);focus=item?.point||current?.eventPoint||null;if(boardMode)$("caption").textContent=item?.label||"Choose a row or square";if(artSettled&&current&&!demo&&current.title!=="The ancient clearing")scene(game,focus,boardMode?.cells||[])}}):NarbeChoiceScanAdapter.create({statusHost:$("scan-status"),stateHost:$("game"),holdThreshold:500,speak:t=>{audio.stop();return scanAnnouncement.observe(t,voice.speak(t))},onHighlight(item,state,context){scanAnnouncement.highlight(item,state,context,voice.getSettings().ttsEnabled);items.forEach(a=>a.element.classList.toggle("scan",a.id===item?.id));items.forEach(a=>a.element.classList.toggle("braked",a.id===item?.id&&state.braked));focus=item?.point||current?.eventPoint||null;if(boardMode){document.querySelector(".board-hint").textContent=switchInstructions()+" Or tap the board."; $("board-current").textContent=item?.label||"Ready to scan";$("board-current").disabled=!item; $("caption").textContent=item?.label||"Choose a highlighted square or row";}revealCommand(boardMode?$("board-current"):item?.element);if(artSettled&&!demo&&current?.title!=="The ancient clearing")scene(game,focus,boardMode?.cells||[])},onSelect(item){if(item){if(!voice.getSettings().ttsEnabled)audio.play("select");item.run()}}});
const choice=(id,label,run,point=null)=>({id,label,run,point});
const menuIcons={
 new:"M3 3l4 1 13 13-3 3L4 7 3 3z M13 17l4-4 M3 21l4-4 M21 3l-4 1-5 5 M21 3l-1 4-5 5 M3 21l4-1",
 continue:"M12 6c-3-3-7-3-10-2v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-1-10 2v15 M5 8l4 1 M5 12l4 1 M15 9l4-1 M15 13l4-1",
 how:"M6 4h13v3l-2 2v10H6l-2-2V7l2-3z M6 4C2 4 2 8 6 8h11 M6 19c-2 0-2-4 0-4h9 M8 9h6 M8 12h5",
 library:"M3 4h7l2 2 2-2h7v16h-7l-2 1-2-1H3z M12 6v15 M6 8h3 M6 12h3 M15 8h3 M15 12h3",
 settings:"M9 3h6l1 3 3 1 2 4-2 2v3l-4 3-3-1-3 1-4-3v-3l-2-2 2-4 3-1 1-3z M16 11a4 4 0 1 1-8 0 4 4 0 1 1 8 0z",
 exit:"M4 21V10a8 8 0 0 1 16 0v11H4z M8 21V11a4 4 0 0 1 8 0v10 M14 15h.1 M2 21h20"};
function menuIcon(id){const path=menuIcons[id];if(!path)return null;const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),p=document.createElementNS(ns,"path");svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("class","menu-icon");svg.setAttribute("aria-hidden","true");svg.setAttribute("focusable","false");p.setAttribute("d",path);svg.append(p);return svg}

const keyboardTrail=[];
let keyboardScreen=null;
function draw(title,message,choices,{restoreId=null,redraw=false,announce=true,board=null,eventPoint=null,effect="",spellEffect="",effectOrigin=null,attackKind="",mechanic=false}={}){
 const priorFocus=keyboardNavigation&&document.hasFocus()?document.activeElement?.dataset.id:null;
 const stablePause=keyboardNavigation&&mechanic&&items.length===1&&items[0].id==="pause"?items[0].element:null;
 if(keyboardNavigation){
  const nextKey=JSON.stringify([title,choices.map(a=>a.id)]);
  if(nextKey===keyboardScreen)restoreId??=priorFocus;
  else {
   const previous=keyboardTrail.findLastIndex(x=>x.key===nextKey);
   if(previous>=0){restoreId??=keyboardTrail[previous].id;keyboardTrail.splice(previous)}
   else if(keyboardScreen&&priorFocus){keyboardTrail.push({key:keyboardScreen,id:priorFocus});if(keyboardTrail.length>64)keyboardTrail.shift()}
  }
  keyboardScreen=nextKey;
 }
 stopDemo();stopRivalPlayback();audio.stop();
 if(voice.isOffline()){offlineHelp++;refreshOfflineVoice()}
 boardMode=board;$("game").classList.toggle("board-picker",!!board);$("board-controls").hidden=!board||keyboardNavigation;$("caption").hidden=!board;$("caption").textContent=board?"Choose a highlighted row or square":"";const key=redraw?current.key:"screen-"+(++menuSerial);current={key,title,message,choices,eventPoint};$("game").classList.toggle("settings-screen",title.startsWith("Settings "));$("game").classList.toggle("library-menu",title==="The ancient clearing"||title==="Spell Library"||categories.some(c=>title.startsWith(c.name+" ")));$("game").dataset.effect=effect;$("game").dataset.spellEffect=spellEffect;$("game").dataset.effectOrigin=effectOrigin?JSON.stringify(effectOrigin):"";$("game").dataset.attackKind=attackKind;$("game").dataset.eventKey=key;
 // The title keeps its illustrated splash; live battles use the tactical
 // table and grimoire. This class is presentation-only, never a scan stop.
 $("game").classList.toggle("battle-deck",!!game&&title!=="The ancient clearing"&&title!=="Prepare for battle"&&!title.startsWith("How to Play")&&!$("game").classList.contains("settings-screen")&&!$("game").classList.contains("library-menu"));
 const rival=game?.rivalTurn,active=rival?game.players[rival.owner]:game?.players[0],isEvent=!!eventPoint||!!effect;
 const portrait=$("wizard-portrait");portrait.dataset.artSource="";portrait.hidden=!game||(!board&&!isEvent&&title!=="Choose a spell"&&title!=="Move and fight");if(!portrait.hidden&&active){const ctx=portrait.getContext("2d");ctx.clearRect(0,0,32,32);const wizard=R.wizard(game,active.id)||{owner:active.id};const art=wizardCanvas(wizard);if(art){ctx.imageSmoothingEnabled=false;ctx.drawImage(art,0,0,32,32);portrait.dataset.artSource="approved"}else{paintWizard(ctx,wizard);portrait.dataset.artSource="legacy"}}
 $("command-kicker").textContent=title==="The ancient clearing"?"The grimoire":isEvent?(rival?"Rival turn":"Merlin’s action"):board?"Battlefield selection":game?.phase==="cast"?"The grimoire":game?.phase==="move"?"Command your army":"The enchanted realm";
 $("phase-label").textContent=game?(rival?(rival.kind==="cast"?"Rival casting":"Rival movement"):game.phase==="cast"?"Casting phase":game.phase==="move"?"Movement phase":"Battle ended"):"The ancient clearing";
 if(game?.safeMode)$("phase-label").textContent+=" · Safe Mode";
 $("title").textContent=title;$("message").textContent=message;
 $("game").classList.toggle("compact-reading",!board&&message.length>75);
 $("summary").textContent=game? "Round "+game.round+"/"+R.turnLimit(game)+" · "+R.alignment(game)+" · "+game.players.filter(p=>p.alive).length+" wizards"+(R.wizard(game,0)?" · HP "+R.wizardHP(R.wizard(game,0),game)+"/"+R.wizardMaxHP(R.wizard(game,0),game):""):"One player · Merlin";
 if($("game").classList.contains("battle-deck")){
  const summary=$("summary"),stats=summary.textContent.split(" · ");
  summary.replaceChildren(...stats.flatMap((stat,i)=>{
   const label=document.createElement("span");label.className="battle-stat";label.textContent=stat;
   return i?[document.createTextNode(" · "),label]:[label];
  }));
 }
 applyHubDisplay();$("game").classList.toggle("ownership-badges",!!options.ownershipBadges);
 if(!stablePause)$("choices").replaceChildren();items=choices.map(a=>{const b=stablePause||document.createElement("button");b.type="button";if(boardMode&&!keyboardNavigation)b.tabIndex=-1;b.textContent=a.displayLabel??a.label;if(a.displayLabel)b.setAttribute("aria-label",a.label);b.dataset.id=a.id;if(title==="The ancient clearing"){const icon=menuIcon(a.id);if(icon){b.dataset.menuIcon="true";b.prepend(icon)}}b.onclick=()=>{if(!mechanic)bridge.align(a.id);if(!voice.getSettings().ttsEnabled)audio.play("select");a.run()};if(!stablePause)$("choices").append(b);return {...a,element:b}});
 fitCommands(!redraw&&!stablePause);
 if(keyboardNavigation){bridge.sync({key,items},{restoreId:stablePause?"pause":restoreId,mechanic});$("game").dataset.choiceActive="false";$("game").dataset.choiceState="keyboard";$("game").dataset.choiceIndex="-1";$("game").dataset.choiceSelected="";}else if(mechanic){scanAnnouncement.clear();bridge.sync(null);focus=eventPoint;$("game").dataset.choiceActive="false";$("game").dataset.choiceState="suspended";$("game").dataset.choiceIndex="-1";$("game").dataset.choiceSelected="";}else bridge.sync({key,items},{fresh:!redraw,restoreId});if(title!=="The ancient clearing"&&artSettled)scene(game,focus,boardMode?.cells||[]);if(!mechanic){
 const cue=!redraw&&(!rival||rival.page===0)?cueFor({effect,spellEffect,attackKind,message:rival?.current?.lines?.join(" ")||message,title}):null;
 const eventId=rival?JSON.stringify([game.round,rival.owner,rival.kind,rival.current?.title,rival.current?.point,rival.current?.lines]):title==="Victory"||title==="Defeat"||title==="Draw"?JSON.stringify([game?.round,title,game?.log?.at(-1)]):key;
 if(cue){voice.cancel();audio.sequence(cue,eventId).then(()=>{if(current?.key===key&&announce&&bridge.active)bridge.announce(title+". "+message)})}
 else if(announce)bridge.announce(title+". "+message);
 }
}
let observedBattle=game,observedPhase=game?.phase;
function save(){if(!practice){if(game===observedBattle)publish(victorySignals(observedPhase,game));observedBattle=game;observedPhase=game?.phase;put(SAVE,game)}put(PREF,options)}
function last(){return game?.log.at(-1)||""}
function stopDemo(){clearTimeout(demoTimer);demoTimer=null;demo=null;$("game").dataset.demo="false";$("arena").removeAttribute("aria-description")}
function startDemo(){
 demo=R.createDemoBattle(demoSeed++);$("game").dataset.demo="true";$("arena").setAttribute("aria-description","Silent automated battle between eight computer-controlled wizards");
 const battle=demo;
 function schedule(ms){demoTimer=setTimeout(step,ms)}
 function step(){if(demo!==battle)return;if(document.hidden){schedule(500);return}
 if(battle.phase==="over"){startDemo();return}
 if(!battle.rivalTurn)R.startRivals(battle,battle.phase);
 const e=R.advanceRivals(battle);
 if(!e){schedule(100);return}

 const g=$("game");g.dataset.effect=e.effect||"";g.dataset.spellEffect=e.spellEffect||"";g.dataset.effectOrigin=e.origin?JSON.stringify(e.origin):"";g.dataset.attackKind=e.attackKind||"";g.dataset.eventKey="demo-"+(++demoSerial);g.dataset.demoEvent=String(demoSerial);
 $("summary").textContent="Demo · Round "+battle.round+" · "+battle.players.filter(p=>p.alive).length+" wizards";
 $("phase-label").textContent=e.caption||e.lines[0]||"Automated battle";
 scene(battle,e.point,[]);
 const {pace,reading}=rivalTiming([e.title,e.caption,...e.lines].filter(Boolean).join(". "),options.rivalPace);
 schedule(Math.max(battle.phase==="over"?2500:0,reading+pace))
 }
 const g=$("game");g.dataset.effect="";g.dataset.spellEffect="";g.dataset.attackKind="";g.dataset.effectOrigin="";
 $("summary").textContent="Demo · Round 1 · 8 wizards";$("phase-label").textContent="Automated battle";scene(battle,null,[]);schedule(500)
}
function title(){audio.stop();audio.reset();draw("The ancient clearing",keyboardNavigation?"You are Merlin. Defeat every rival wizard. Tab moves; Enter or Space selects.":"You are Merlin. Defeat every rival wizard.",[choice("new","New battle",setup),...(game?[choice("continue","Continue saved battle",()=>withBattleArt(title,play))]:[]),choice("how","How to Play",howToPlay),choice("library","Spell Library",libraryHome),choice("settings","Settings",()=>settings(title)),choice("exit","Exit Game",()=>exit(title)) ]);if(!artSettled){scene(R.createDemoBattle(demoSeed++),null,[]);return}showTitleBattle()}
function howToPlay(){draw("How to Play","Choose guided practice, Spell Trials, full rules or the ownership key.",[choice("practice","Interactive tutorial",()=>withBattleArt(howToPlay,startPractice)),choice("trials","Spell Trials",spellTrialMenu),choice("rules","Read full rules",()=>help(title)),choice("ownership","Ownership key",()=>ownershipKey(title)),choice("back","Back",title)])}
function showTitleBattle(){
 if(keyboardNavigation||hubDisplay?.reducedMotion){scene(game||R.createDemoBattle(demoSeed++),null,[])}else startDemo()
}
// Keep all text menus available while the board artwork loads. A selected
// battle/spell action continues automatically, unless the player cancels.
function withBattleArt(back,action){
 if(artSettled)return action();
 draw("Preparing the battlefield","Loading character artwork. Your choice will continue automatically.",[choice("cancel","Cancel",back)]);
 const key=current.key;
 approvedArtReady.then(()=>{if(current?.key===key)action()});
}
function libraryHome(){draw("Spell Library","Browse all spells. Casting chances are base values; alignment and wizard ability may improve them.",[...categories.map((c,i)=>choice("category-"+i,c.name,()=>libraryCategory(i))),choice("back","Main Menu",title)])}
function libraryCategory(i,page=0){
 const c=categories[i],entries=categorySpells(c);
 const pages=Math.ceil(entries.length/3);draw(c.name+" "+(page+1)+" of "+pages+" pages","Choose a spell to read its details.",[...entries.slice(page*3,page*3+3).map(p=>choice("library-"+p.name,p.name,()=>withBattleArt(()=>libraryCategory(i,page),()=>libraryDetail(i,p.name,0,page)))),...(pages>1?[choice("page","Next page",()=>libraryCategory(i,(page+1)%pages))]:[]),choice("back","Back",libraryHome)])
}
function libraryDetail(i,name,part=0,listPage=0){
 const pages=libraryPages(name);
 draw(name+" · "+(part+1)+" of "+pages.length+" pages",pages[part],[choice("next","Next details",()=>libraryDetail(i,name,(part+1)%pages.length,listPage)),choice("repeat","Repeat information",()=>bridge.announce(name+". "+pages[part])),choice("back","Back to spells",()=>libraryCategory(i,listPage))]);
 paintLibraryArt($("wizard-portrait"),name);
}
function setup(){draw("Prepare for battle","Every rival is computer controlled. "+R.startingWizardHP(options.level)+" health and "+R.STARTING_SPELLS+" spells per wizard. "+(options.level>=7?"Expert rules: no first-round protection.":"All wizards survive round one.")+(options.level<=2?" Merlin gains "+R.beginnerBonus(options.level)+" combat and defence for beginner support.":"")+(options.safeMode?" Safe Mode: Merlin cannot be killed.":""),[choice("rivals","Rivals: "+(options.count-1),()=>{options.count=options.count===8?2:options.count+1;save();setup()}),choice("level","Computer level: "+options.level,()=>{options.level=options.level===8?1:options.level+1;save();setup()}),choice("safe-mode","Safe Mode: "+(options.safeMode?"On":"Off"),()=>{options.safeMode=!options.safeMode;save();setup()}),choice("start","Begin as Merlin",()=>withBattleArt(setup,()=>game&&game.phase!=="over"?confirm("Replace saved battle?","The existing battle will be lost.",setup,newGame):newGame())),choice("back","Back",title)])}
function newGame(){game=R.createGame(options.count,options.level,undefined,options.safeMode===true);save();play()}
function restartGame(){game=R.createGame(game.players.length,game.level,undefined,game.safeMode===true);save();play()}
function confirm(t,m,back,yes){draw(t,m,[choice("cancel","Cancel",back),choice("yes","Confirm",yes)])}
const switchInstructions=()=>scan.getSettings().autoScan?"Wait for the highlight and press your switch to choose.":"Next switch moves the highlight; Select switch chooses. Hold Next to go back.";
const tutorial=["For a few targets, scan the highlighted squares directly. For walls, woods and larger selections, choose a row and then a column. Back returns to the chosen row. Confirm before committing an action.","You are Merlin, the only human wizard. The aim is to be the last wizard alive.","Every round has a casting phase followed by a movement phase. Each wizard may cast one spell or pass. Rivals play automatically, one named and spoken action at a time. Press your switch to pause. When paused, you can repeat the event, step forward or resume. Rival pace and step-by-step mode are in Settings.","Every wizard starts with 16 randomly dealt spells, including creatures, attacks, protection and utility magic. Disbelieve is reusable. Your spellbook is finite. Real summons can fail. Illusions always appear, but Disbelieve destroys them if correctly suspected. Enemy illusions are hidden.","Law and Chaos magic shift the universe and affect casting odds. In movement, select a wizard or creature and a legal destination. Moving onto a foe attacks it.","Equipment and Shadow Form change wizard abilities. Subversion may convert an enemy creature, and Raise Dead makes corpses into undead servants.","Any wizard may enter an empty Magic Wood, even an enemy tree. Remain inside across rounds for a chance to gain a random spell when the tree vanishes. You can leave normally; a full spellbook cannot receive another spell.","Shadow Wood cannot move. In the movement phase, select your tree in Merlin’s army, choose an adjacent enemy and confirm the attack. Each tree can attack once per round.","Castles shelter wizards. Magic Fire kills enemies, while Gooey Blob traps them.","Wizards can ride their own mounts for protection and faster movement. Select Mount a creature when adjacent, then control the mount. Dismount to a free square.","Justice and Dark Power offer three attacks. Vengeance and Decree offer one. Turmoil redistributes the board. A battle that reaches its round limit is a draw. Safe Mode is optional at battle setup: Merlin cannot be killed, even on Expert. Rivals can still be defeated and spells can still fail.","Ranged creatures can shoot once. Wizards start with three health points at levels one and two, two at levels three and four, and one at higher levels. Successful hits remove one point. First-round protection applies at levels one to six only. Expert levels seven and eight allow immediate wizard elimination. Defeating a wizard removes their creatures. No action is timed. {controls}","Each wizard and their creations share a coloured, shaped base. Merlin is the blue circle. Read the battlefield to hear the owner and base identity. The board is not required for any decision. Pause and Settings remain available."];
// Guided practice uses the actual rules engine, but never writes the battle save.
let practice=null;
function endPractice(){if(!practice)return title();game=practice.original;practice=null;title()}
function startPractice(){
 if(practice)return practiceSummon();
 practice={original:game};game=R.createGame(2,1,42);game.players[0].hand=["Giant Rat"];game.players[1].hand=[];const w=R.wizard(game,0),r=R.wizard(game,1);Object.assign(r,{x:w.x+3,y:w.y});
 draw("Tutorial 1/5 — Controls",keyboardNavigation?"You are Merlin. Tab and Shift+Tab move focus. Enter or Space selects. No decision is timed. This practice does not affect your saved battle.":"You are Merlin. "+switchInstructions()+" No decision is timed. This practice does not affect your saved battle.",[choice("next","Practise casting",practiceSummon),choice("repeat","Repeat information",()=>bridge.announce(keyboardNavigation?"Tab moves focus. Enter or Space selects. No decision is timed.":switchInstructions()+" No decision is timed.")),choice("back","Leave tutorial",endPractice)])
}
// Spell Trials borrow the practice guard so no battle state or achievements
// are saved. Only clean, profile-specific completion flags enter preferences.
function spellTrialMenu(page=0){
 if(practice?.trial){page=Math.floor(spellTrials.findIndex(t=>t.id===practice.trial.spec.id)/3);game=practice.original;practice=null;}
 const pages=Math.ceil(spellTrials.length/3);
 draw("Spell Trials",options.solvedTrials.length+" of "+spellTrials.length+" completed. Untimed, fixed exercises; your saved battle is unchanged. Page "+(page+1)+" of "+pages+".",[
 ...spellTrials.slice(page*3,page*3+3).map(t=>choice("trial-"+t.id,t.title+(options.solvedTrials.includes(t.id)?" — solved":""),()=>withBattleArt(()=>spellTrialMenu(page),()=>startSpellTrial(t.id)))),
 ...(pages>1?[choice("trial-page",page+1<pages?"Next trials":"First trials",()=>spellTrialMenu((page+1)%pages))]:[]),choice("back","Main Menu",title)])
}
function startSpellTrial(id){
 const original=practice?.trial?practice.original:game,session=createSpellTrial(id);
 if(!session)return spellTrialMenu();
 practice={original,trial:session};game=session.game;spellTrialBrief()
}
function spellTrialBrief(showHint=false){
 const {spec}=practice.trial,spells=trialSpells(spec);
 draw(spec.title,spec.goal+(showHint?" Hint: "+spec.hint:""),[
 ...spells.map(n=>choice(spells.length===1?"cast":"cast-"+n,spells.length===1?"Choose "+n+" target":n+" · "+R.chance(game,n)+"%",()=>spellTrialTarget(n))),
 choice("hint",showHint?"Hide hint":"Hint",()=>spellTrialBrief(!showHint)),
 choice("back","Back to trials",spellTrialMenu)])
}
function spellTrialTarget(spell){
 const session=practice.trial,{spec}=session;
 boardSelect(spell+" trial",spec.goal,R.castTargets(game,0,spell),(point,back)=>confirm("Cast "+spell+"?",R.describe(game,point),back,()=>{
  if(!attemptSpellTrial(session,point,spell))return spellTrialTarget(spell);
  if(session.won&&!options.solvedTrials.includes(spec.id)){options.solvedTrials.push(spec.id);put(PREF,options)}
  const result=last()+(session.feedback?" "+session.feedback:"")+(session.won?" Objective achieved.":" "+spec.hint);
  draw(session.won?"Trial complete":"Try again",result,[
   choice("retry","Retry trial",()=>startSpellTrial(spec.id)),
   choice("trials","Back to trials",spellTrialMenu),
   choice("repeat","Repeat result",()=>bridge.announce(result))],{eventPoint:point,effect:"magic",spellEffect:spell,effectOrigin:R.wizard(game,0)})
 }),spellTrialBrief,{spell})
}
function practiceSummon(){
 draw("Tutorial 2/5 — Casting","Each round starts with one spell per wizard. Real summons can fail; illusions always appear but Disbelieve can remove them. Practise summoning an illusion of a Giant Rat.",[choice("cast","Choose Giant Rat target",()=>boardSelect("Tutorial — Summon Giant Rat","Choose an empty square next to Merlin.",R.castTargets(game,0,"Giant Rat"),(p,back)=>confirm("Summon here?",R.describe(game,p),back,()=>{if(R.cast(game,0,"Giant Rat",p,true))practiceMove()}),practiceSummon)),choice("back","Leave tutorial",endPractice)])
}
function practiceMove(){
 game.phase="move";const rat=R.alive(game).find(u=>u.name==="Giant Rat"&&u.owner===0);rat.remaining=rat.move;
 draw("Tutorial 3/5 — Movement","Your Giant Rat is on the battlefield. After casting comes movement. Select an empty legal square to move the rat. Moving onto an enemy instead starts combat.",[choice("move","Move Giant Rat",()=>boardSelect("Tutorial — Move Giant Rat","Choose an empty highlighted square.",R.legalMoves(game,rat).filter(p=>!R.at(game,p)),(p,back)=>confirm("Move here?",R.describe(game,p),back,()=>{R.move(game,rat.id,p);practiceCombat()}),practiceMove)),choice("back","Leave tutorial",endPractice)])
}
function practiceCombat(){
 const rat=R.alive(game).find(u=>u.name==="Giant Rat"&&u.owner===0),enemy=R.wizard(game,1);
 const spots=R.grid.filter(p=>!R.at(game,p)&&R.distance(p,rat)<=1.5);if(spots.length)Object.assign(enemy,spots[0]);rat.remaining=rat.move;rat.engaged=undefined;
 draw("Tutorial 4/5 — Combat","A rival has approached your rat. Attack by choosing the occupied square. Combat compares attack and defence with random rolls; an attack can fail. Wizard health depends on difficulty. No wizard can die in the first round. Defeating a wizard removes their creations.",[choice("attack","Attack rival",()=>boardSelect("Tutorial — Attack","Select the rival wizard.",R.legalMoves(game,rat).filter(p=>R.at(game,p)?.owner===1),(p,back)=>confirm("Attack rival?",R.describe(game,p),back,()=>{const origin={x:rat.x,y:rat.y,id:rat.id};R.move(game,rat.id,p);practiceFinish({eventPoint:p,effect:"combat",effectOrigin:origin,attackKind:"melee"})}),practiceCombat)),choice("back","Leave tutorial",endPractice)])
}
function practiceFinish(effectOptions={}){draw("Tutorial 5/5 — Next round",last()+(keyboardNavigation?" In a full battle, rivals cast and move automatically. Activate Pause to stop playback. Read battlefield describes squares; Settings controls speech and rival pace. Last wizard alive wins.":" In a full battle, rivals cast and move automatically. Press "+(scan.getSettings().autoScan?"your switch":"either switch")+" to pause their playback. Read battlefield describes squares; Settings controls speech, scanning and rival pace. Last wizard alive wins."),[choice("done","Finish tutorial",endPractice),choice("help","Read full rules",()=>help(practiceFinish)),choice("repeat","Repeat result",()=>bridge.announce(last()))],effectOptions)}
function ownershipKey(back,page=0){const entries=Array.from({length:game?.players.length||8},(_,i)=>(game?.players[i]?.name||(i===0?"Merlin":"Wizard "+(i+1)))+": "+ownershipName(i));const pages=Math.ceil(entries.length/4);draw("Ownership key "+(page+1)+" of "+pages+" pages",entries.slice(page*4,page*4+4).join(". ")+". Every creation shares its wizard’s base.",[...(pages>1?[choice("next","Next page",()=>ownershipKey(back,(page+1)%pages))]:[]),choice("back","Back",back)])}
function help(back,i=0){draw("How to Play "+(i+1)+" of "+tutorial.length+" pages",(keyboardNavigation?tutorial[i].replace("{controls}","Tab moves focus and Enter or Space selects. Return to the Hub to use switch scanning.").replace("Press your switch to pause.","Focus Pause and press Enter or Space.").replace("For a few targets, scan the highlighted squares directly.","For a few targets, Tab to the square buttons.").replace("Back returns to the chosen row.","Back returns to the chosen row; Next page shows more choices."):tutorial[i].replace("{controls}",switchInstructions())),[...(i+1<tutorial.length?[choice("next","Next",()=>help(back,i+1))]:[]),...(i?[choice("prev","Previous",()=>help(back,i-1))]:[]),choice("back","Back",back)])}
function exit(back){confirm("Exit Game?","Your battle is saved. You will leave this game.",back,()=>{save();if(window.parent!==window){window.parent.postMessage({action:"focusBackButton"},"*")}else location.assign("https://narbehouse.github.io/bennyshub/")})}
function settings(back,page=0,redraw=false){
 const v=voice.getSettings(),s=scan.getSettings(),selectedVoice=voice.getCurrentVoice();
 const refresh=()=>{save();settings(back,page,true)};
 const voiceChoice=choice("voice","Voice: "+(selectedVoice?.name||"Default"),()=>{voice.cycleVoice();refresh()});
 // Keep the full name for speech and accessibility, but show a concise name.
 voiceChoice.displayLabel="Voice: "+voice.getVoiceDisplayName(selectedVoice);
 let pages=[
 [choice("tts","Text to Speech: "+(v.ttsEnabled?"On":"Off"),()=>{voice.toggleTTS();refresh()}),voiceChoice],
 [choice("text","Large text: "+(options.large?"On":"Off"),()=>{options.large=!options.large;refresh()}),choice("contrast","High contrast: "+(options.contrast?"On":"Off"),()=>{options.contrast=!options.contrast;refresh()})],
 [choice("rival-auto","Rival turns: "+(options.rivalAuto?"Automatic":"Step by step"),()=>{options.rivalAuto=!options.rivalAuto;refresh()}),choice("rival-pace","Rival pace: "+(["Relaxed","Normal","Fast"][options.rivalPace]||"Relaxed"),()=>{options.rivalPace=(options.rivalPace+1)%3;refresh()})],
 [choice("auto","Auto Scan: "+(s.autoScan?"On — One Switch":"Off — Two Switches"),()=>{scan.toggleAutoScan();refresh()}),choice("speed","Scan Speed: "+scan.getScanInterval()/1000+" seconds",()=>{scan.cycleScanSpeed();refresh()})],
 [choice("sensitivity","Input Sensitivity: "+scan.getInputSensitivity()+" ms",()=>{scan.cycleInputSensitivity();refresh()}),choice("sound","Sound: "+soundMode(options),()=>{audio.cycle();refresh()})],
 [choice("ownership-badges","ID badges: "+(options.ownershipBadges?"On":"Off"),()=>{options.ownershipBadges=!options.ownershipBadges;refresh()}),choice("reset","Reset Progress",()=>confirm("Reset Progress?","This deletes the saved battle.",()=>settings(back,page),()=>{game=null;save();title()}))],
 [choice("rival-brief","Rival narration: "+(options.rivalBrief?"Brief":"Full"),()=>{options.rivalBrief=!options.rivalBrief;refresh()}),choice("quick-move","Quick creature moves: "+(options.quickMove?"On":"Off"),()=>{options.quickMove=!options.quickMove;refresh()})]];
 if(keyboardNavigation)pages=pages.map(group=>group.filter(a=>!["auto","speed","sensitivity"].includes(a.id))).filter(group=>group.length);
 draw("Settings "+(page+1)+" of "+pages.length+" pages",pages[page].some(a=>a.id==="quick-move")?"Brief skips routine rival moves and introductions. Quick moves skip confirmation only for safe adjacent creature moves. Attacks still confirm.":keyboardNavigation?"Keyboard navigation is active. Switch scan preferences are unchanged.":"Change access preferences.",[...pages[page],choice("page","Next settings page",()=>settings(back,(page+1)%pages.length)),choice("back","Back",back)],{redraw,announce:!redraw});
}
function pause(back=play){audio.stop();if(practice?.trial)return draw("Trial paused","Your saved battle is unchanged.",[choice("continue","Continue",back),choice("menu","Leave trial",spellTrialMenu)]);if(practice)return draw("Tutorial paused","Practice waits. Your saved battle is unchanged.",[choice("continue","Continue",back),choice("help","I Need Help",()=>requestHelp("I need help, please!",false)),choice("menu","Leave tutorial",endPractice)]);draw("Paused","Your battle waits.",[choice("continue","Continue",back),choice("restart","Restart",()=>confirm("Restart battle?","This will replace the saved battle.",()=>pause(back),restartGame)),choice("settings","Settings",()=>settings(()=>pause(back))),choice("help","I Need Help",()=>requestHelp("I need help, please! I need help, please!")),choice("menu","Main Menu",()=>confirm("Main Menu?","Your battle is saved.",()=>pause(back),title)),choice("exit","Exit Game",()=>exit(()=>pause(back)))])}
function list(titleText,message,entries,back,page=0,extras=[]){const size=3,pages=Math.max(1,Math.ceil(entries.length/size));page=Math.min(page,pages-1);draw(titleText+" "+(page+1)+" of "+pages+" pages",message,[...entries.slice(page*size,(page+1)*size),...(pages>1?[choice("page","Next page",()=>list(titleText,message,entries,back,(page+1)%pages,extras))]:[]),...extras,choice("back","Back",back)])}
function boardSelect(heading,message,points,onSelect,back,{row=null,restoreId=null,extras=[],spell=null,forceGrid=false,page=0,inspectionExit=false}={}){
 const groups=groupSquares(points),mode=selectorMode(points,{spell,forceGrid}),config={extras,spell,forceGrid,inspectionExit},selected=groups.find(g=>g.y===row);
 if(mode==="grid"&&row!==null&&!selected)return boardSelect(heading,message,points,onSelect,back,config);
 const direct=mode==="direct",cells=direct?groups.flatMap(g=>g.cells):selected?selected.cells:groups.flatMap(g=>g.cells);
 const rows=()=>boardSelect(heading,message,points,onSelect,back,{...config,restoreId:selected?.id});
 let choices=direct||selected?cells.map(p=>choice(squareId(p),(direct?coordinates(p):"Column "+(p.x+1))+" · "+R.describe(game,p),()=>onSelect(p,()=>boardSelect(heading,message,points,onSelect,back,{...config,row,restoreId:squareId(p)})),p)):[...groups.map(g=>choice(g.id,"Row "+(g.y+1)+" · "+g.cells.length+" available",()=>boardSelect(heading,message,points,onSelect,back,{...config,row:g.y}),{row:g.y}))];
 let pageLabel="";
 if(keyboardNavigation){
  const p=boardPage(choices,page,restoreId);
  choices=p.items;page=p.index;
  if(p.pages>1){
   pageLabel=" · "+(p.index+1)+" of "+p.pages+" pages";
   choices.push(choice("board-page","Next page",()=>boardSelect(heading,message,points,onSelect,back,{...config,row,page:(p.index+1)%p.pages})));
  }
 }
 if(direct||!selected)choices.push(...extras);
 if(inspectionExit){
  // A direct escape is always the first scan stop, in rows and columns.
  choices.unshift(choice(selected?"return":"back","Return to game",back));
  if(selected)choices.push(choice("back","Back to rows",rows));
 }else choices.push(choice("back",!direct&&selected?"Back to rows":"Back",!direct&&selected?rows:back));
 if(direct||!selected)choices.push(choice("pause","Pause",()=>pause(()=>boardSelect(heading,message,points,onSelect,back,keyboardNavigation?{...config,row,page,restoreId:"pause"}:config))));
 const displayedCells=keyboardNavigation?cells.filter(p=>choices.some(a=>a.point?.row===p.y||(a.point?.x===p.x&&a.point?.y===p.y))):cells;
 draw(heading+(!direct&&selected?" — row "+(row+1):"")+pageLabel,direct?(keyboardNavigation?"Choose a square. ":"Choose a highlighted square. ")+message:selected?"Choose a column. "+message:"Choose a row. "+message,choices,{restoreId,board:{cells:displayedCells,row:direct?"direct":row}});
}
function activeChoice(){return items.find(a=>a.element.classList.contains("scan"))}
$("board-current").addEventListener("click",()=>activeChoice()?.run());$("board-next").addEventListener("click",()=>bridge.step(1));$("board-prev").addEventListener("click",()=>bridge.step(-1));
setBoardTap(p=>{if(!boardMode)return;const item=items.find(a=>boardMode.row===null?a.point?.row===p.y:a.point?.x===p.x&&a.point?.y===p.y);if(item){if(keyboardNavigation)item.element.focus();else bridge.align(item.id);item.run()}});
function play(){if(game?.rivalTurn)return rivalScreen();if(game?.attackChain?.owner===0)return chain();if(game?.placement?.owner===0)return placement();if(game?.pendingCast){delete game.pendingCast;if(game.phase==="cast"){R.startRivals(game,"cast");save();return rivalScreen()}}save();if(!game)return title();if(game.phase==="over")return draw(game.draw?(game.safeMode?"Safe Mode complete":"Draw"):game.players[0].alive?"Victory":"Defeat",last(),[choice("again","New battle",setup),choice("board","Read battlefield",()=>inspect(play)),choice("menu","Main Menu",title),choice("pause","Pause",()=>pause(play))]);
 if(game.phase==="cast")draw("Choose a spell",last(),[choice("book","Spellbook",()=>book()),choice("skip","Pass casting",()=>confirm("Pass this casting phase?","Merlin will cast no spell this round.",play,finishCast)),choice("board","Read battlefield",()=>inspect(play)),choice("report","Battle report",()=>report(play)),choice("pause","Pause",()=>pause(play))]);
 else draw("Move and fight",last(),[choice("army","Choose a unit",()=>army()),choice("end","End movement",()=>confirm("End movement?","Computer wizards will now move.",play,()=>{R.startRivals(game,"move");save();rivalScreen()})),choice("board","Read battlefield",()=>inspect(play)),choice("repeat","Repeat information",()=>bridge.announce(last())),choice("pause","Pause",()=>pause(play))]);}
function finishCast(){R.finishPlacement(game);delete game.pendingCast;R.startRivals(game,"cast");save();rivalScreen()}
function book(){const hand=["Disbelieve",...new Set(game.players[0].hand)];list("Spellbook",game.players[0].hand.length+" spells remaining, plus reusable Disbelieve. Select a spell to examine its effects.",hand.map(n=>choice("spell-"+n,n+" · "+R.chance(game,n)+"%"+(n==="Disbelieve"?"": " · "+game.players[0].hand.filter(x=>x===n).length+" left"),()=>spell(n))),play)}
function spell(n){const p=R.spells[n],t=R.castTargets(game,0,n);let info=p.kind==="summon"?"Combat "+p.attack+", defence "+p.defence+", move "+p.move+". Manoeuvre "+p.maneuver+", resistance "+p.resist+". Real: "+R.chance(game,n)+"%. Illusion: certain.":p.kind==="disbelieve"?"Destroy an illusion if your suspicion is correct. Reusable.":p.kind==="self"?"Change the universe's alignment.": "Attack at range "+p.range+". "+R.chance(game,n)+"% casting chance.";
 if(R.magicEffects[n])info=R.magicEffects[n]+" Casting chance: "+R.chance(game,n)+" percent.";
 draw(n,info,[...(t.length?[choice("real",p.kind==="summon"?"Cast real creature":"Choose target",()=>targets(n,false)),...(p.kind==="summon"?[choice("illusion","Cast illusion",()=>targets(n,true))]:[])]:[choice("none","No legal targets; return",book)]),choice("back","Back",book),choice("pause","Pause",()=>pause(()=>spell(n)))])}
function targets(n,illusion){boardSelect(n==="Raise Dead"?"Choose corpse":"Choose target",n==="Raise Dead"?"Select an exposed fallen creature to become your undead servant.":n+(illusion?" — illusion":""),R.castTargets(game,0,n),(t,returnToSquare)=>confirm("Cast "+n+"?","Target "+R.describe(game,t)+(illusion?". Illusion.":". Real spell."),returnToSquare,()=>{const w=R.wizard(game,0),origin=w?{x:w.x,y:w.y}:null;if(R.cast(game,0,n,t,illusion,result=>{if(!practice)publish(spellSignals(result))})){if(game.phase!=="over")game.pendingCast=true;save();if(game.placement)return placement();const result=last();draw("Spell result",result,[choice("continue","Continue to rivals",()=>{if(game.attackChain)chain();else if(game.phase!=="over")finishCast();else play()}),choice("repeat","Repeat information",()=>bridge.announce(result)),choice("pause","Pause",()=>pause(()=>{if(game.phase!=="over")finishCast();else play()}))],{eventPoint:t,effect:"magic",spellEffect:n,effectOrigin:origin})}else play()}),()=>spell(n),{spell:n})}
// Automatic rival playback is a MECHANIC: no scan choices run while it
// advances. Either switch pauses on release; all stationary choices use
// the normal shared scanner. Each event is saved before narration begins.
function stopRivalPlayback(){
 const p=rivalPlayback;if(!p)return;rivalPlayback=null;clearTimeout(p.timer);
 audio.stop();p.ticket?.cancel();voice.cancel();
}
function pauseRivals(notice="",announce=true,speechRecovery=false){
 stopRivalPlayback();rivalScreen({manual:true,notice,announce,speechRecovery});
}
function advanceRival(q,manual){
 if(game?.rivalTurn!==q)return;
 stopRivalPlayback();
 if(q.page+1<q.current.lines.length)q.page++;else R.advanceRivals(game);
 save();rivalScreen({manual});
}
function rivalScreen({manual=!options.rivalAuto,notice="",announce=true,intro=false,speechRecovery=false}={}){
 stopRivalPlayback();
 const q=game?.rivalTurn;if(!q)return play();
 if(!q.current){R.advanceRivals(game);save();if(!game.rivalTurn)return play();intro=true}
 const e=q.current;if(!e)return play();
 const pages=e.lines.length,message=rivalMessage(e,q.page);
 const heading=e.title+(pages>1?" · "+(q.page+1)+" of "+pages+" pages":"");
 const spoken=message;
 if(manual){
  draw(heading,notice?notice+" "+message:message,[
   choice("resume",speechRecovery?"Retry speech and resume":"Play automatically",()=>{options.rivalAuto=true;save();rivalScreen({manual:false,intro:!speechRecovery})}),
   ...(speechRecovery?[choice("resume-silent","Continue automatically without speech",()=>{voice.toggleTTS();if(voice.getSettings().ttsEnabled)voice.toggleTTS();options.rivalAuto=true;save();rivalScreen({manual:false})})]:[]),
   choice("repeat","Repeat information",()=>bridge.announce(spoken)),
   choice("next","Next event",()=>advanceRival(q,speechRecovery?false:true)),
   choice("pause","Pause menu",()=>pause(()=>rivalScreen({manual:true})))
  ],{eventPoint:e.point,effect:e.effect,spellEffect:q.page===0?e.spellEffect:"",effectOrigin:e.origin,attackKind:q.page===0?(e.attackKind||""):"",announce});
  return;
 }
 draw(heading,message,[choice("pause",keyboardNavigation?"Pause rival playback":scan.getSettings().autoScan?"Pause (your switch)":"Pause (either switch)",()=>pauseRivals())],{eventPoint:e.point,effect:e.effect,spellEffect:q.page===0?e.spellEffect:"",effectOrigin:e.origin,attackKind:q.page===0?(e.attackKind||""):"",announce:false,mechanic:true});
 const p={q,event:e,page:q.page,timer:null,ticket:null};rivalPlayback=p;
 const valid=()=>rivalPlayback===p&&game?.rivalTurn===q&&q.current===e&&q.page===p.page;
 const text=spoken;
 const {pace,reading}=rivalTiming(text,options.rivalPace);
 const delay=ms=>{if(!valid())return;p.timer=setTimeout(()=>{if(!valid())return;if(document.hidden){pauseRivals("",false);return}if(held){delay(100);return}advanceRival(q,false)},ms)};
 if(document.hidden){pauseRivals("",false);return}
 if(options.rivalBrief&&briefRivalEvent(e,q.page)){voice.cancel();delay(Math.max(750,pace));return}
 const cue=q.page===0?cueFor({effect:e.effect,spellEffect:e.spellEffect,attackKind:e.attackKind,message:e.lines.join(" "),title:e.title}):null;
 const eventId=JSON.stringify([game.round,q.owner,q.kind,e.title,e.point,e.lines]);
 const speakEvent=(retry=false)=>{
 if(!valid())return;
 p.ticket=voice.speak(text);
 Promise.resolve(p.ticket?.finished).then(result=>{
  if(!valid())return;
  if(result?.reason==="end"){delay(pace);return}
  if(result?.reason==="disabled"||!voice.getSettings().ttsEnabled){delay(reading);return}
  // A failed, cancelled or timed-out owned ticket cannot advance past an
  // unheard event. Leave the text visible with replay and manual controls.
  if(!retry&&!(voice.isOffline()&&result?.reason==="unavailable")){p.timer=setTimeout(()=>speakEvent(true),650);return}
  pauseRivals("Speech unavailable. Choose Next event to continue, retry speech, or continue without speech.",true,true);
 },()=>{if(valid())pauseRivals("Speech unavailable. Choose Next event to continue, retry speech, or continue without speech.",true,true)});
 };
 if(cue){voice.cancel();audio.sequence(cue,eventId).then(()=>speakEvent())}else speakEvent();
}
function report(back){list("Battle report","Recent events, newest first.",game.log.slice(-20).reverse().map((m,i)=>choice("event-"+i,m,()=>draw("Battle event",m,[choice("repeat","Repeat information",()=>bridge.announce(m)),choice("back","Back",()=>report(back))]))),back)}
function chain(){const q=game.attackChain;if(!q)return finishCast();boardSelect(q.name+" — additional attack",last()+" "+q.left+" attacks left.",R.alignmentTargets(game,0),(t,returnToSquare)=>confirm("Attack with "+q.name+"?",R.describe(game,t),returnToSquare,()=>{const w=R.wizard(game,0),origin=w?{x:w.x,y:w.y}:null;R.attackMore(game,t);save();draw("Spell result",last(),[choice("continue",game.attackChain?"Continue attacks":"Continue to rivals",()=>game.attackChain?chain():finishCast()),choice("repeat","Repeat information",()=>bridge.announce(last())),choice("pause","Pause",()=>pause(()=>game.attackChain?chain():finishCast()))],{eventPoint:t,effect:"magic",spellEffect:q.name,effectOrigin:origin})}),()=>pause(chain),{spell:q.name,extras:[choice("done","Finish attacks",()=>confirm("Finish attacks?","Unused attacks will be lost.",chain,finishCast))]})}
function placement(){const q=game.placement;if(!q)return finishCast();boardSelect(q.name+" placement",q.left+" placements left.",R.terrainTargets(game,0,q.name),(t,returnToSquare)=>confirm("Place "+q.name+"?",R.describe(game,t),returnToSquare,()=>{R.placeMore(game,t);save();if(game.placement)placement();else finishCast()}),()=>pause(placement),{spell:q.name,forceGrid:true,extras:[choice("done","Finish placement",()=>confirm("Finish placing?","Unused placements will be lost.",placement,finishCast))]})}
function army(){boardSelect("Merlin's army","Select one of your units, then move or shoot.",R.alive(game).filter(u=>u.owner===0&&!u.hazard),(p,returnToSquare)=>unit(p.id,returnToSquare),play)}
function unit(id,returnToArmy=army){const u=R.getUnit(game,id);if(!u)return play();const b=()=>unit(id,returnToArmy);draw(u.name+(R.riderOf(game,u)?" — "+R.riderOf(game,u).name+" riding":""),R.cell(u)+". "+(u.wizard?R.healthText(u,game)+". ":R.riderOf(game,u)?R.riderOf(game,u).name+": "+R.healthText(R.riderOf(game,u),game)+". ":"")+(u.undead?"Undead servant. Ordinary attacks cannot harm it. ":"")+"Combat "+u.attack+", defence "+u.defence+". "+Math.max(0,u.remaining) +(u.name==="Shadow Wood"?" attacks left.":" moves left.")+(u.name==="Shadow Wood"?" Rooted in place. Choose an adjacent enemy to attack.":"")+(u.wizard&&R.terrainAt(game,u)?.name==="Magic Wood"?" Sheltered in Magic Wood. You may remain here for a chance to gain a spell when the tree vanishes.":"")+(u.engaged?" Engaged: cannot retreat.":"")+(u.equipment?.shadow?" Shadow Form active.":"")+(u.equipment?.wings?" Flying.":""),[...(R.mountTargets(game,u).length?[choice("mount","Mount a creature",()=>ridingTargets(id,false))]:[]),...(R.dismountTargets(game,u).length?[choice("dismount","Dismount wizard",()=>ridingTargets(id,true))]:[]),...(R.legalMoves(game,u).length?[choice("move",u.stationary?"Choose adjacent enemy":"Choose movement",()=>moveTargets(id,false))]:[]),...(u.ranged&&u.remaining>0?[choice("finish","Finish movement to shoot",()=>{R.finishUnit(game,id);save();unit(id)})]:[]),...(R.shots(game,u).length?[choice("shoot","Choose ranged target",()=>moveTargets(id,true))]:[]),choice("back","Back to army",returnToArmy),choice("pause","Pause",()=>pause(b))])}
function ridingTargets(id,down){const u=R.getUnit(game,id);if(!u)return army();const ts=down?R.dismountTargets(game,u):R.mountTargets(game,u);boardSelect(down?"Dismount":"Choose mount",down?"Choose an empty adjacent square.":"Choose a friendly mount.",ts,(t,back)=>confirm(down?"Dismount wizard?":"Ride "+t.name+"?",R.describe(game,t),back,()=>{(down?R.dismount:R.mount)(game,id,t);save();draw("Action result",last(),[choice("continue","Choose another unit",army),choice("repeat","Repeat information",()=>bridge.announce(last())),choice("pause","Pause",()=>pause(army))])}),()=>unit(id))}
function moveTargets(id,shoot,quickNews=""){
 const u=R.getUnit(game,id),ts=shoot?R.shots(game,u):R.legalMoves(game,u);
 const heading=shoot?"Ranged target":u.name==="Shadow Wood"?"Adjacent enemy":"Destination";
 const message=(quickNews?quickNews+" ":"")+u.name+" at "+R.cell(u)+(quickNews?". "+Math.max(0,u.remaining)+" moves left.":"");
 boardSelect(heading,message,ts,(t,returnToSquare)=>{
  const quick=!shoot&&quickMoveAllowed(game,u,t,options.quickMove);
  const execute=()=>{
   const effect=shoot||R.at(game,t)?"combat":"move",origin={x:u.x,y:u.y,id:u.id};
   (shoot?R.shoot:R.move)(game,id,t);save();
   const over=game.phase==="over",after=R.getUnit(game,id),again=!over&&after&&R.legalMoves(game,after).length;
   // Continue safe movement straight to the next choice. The revised board
   // and spoken result are immediate; no automatic movement is performed.
   if(quick&&again)return moveTargets(id,false,last());
   draw("Action result",last(),over?[choice("continue","Continue",play),choice("repeat","Repeat information",()=>bridge.announce(last()))]:[
    ...(again?[choice("again",after.stationary?"Choose another adjacent enemy":"Move again",()=>moveTargets(id,false))]:[]),
    choice("continue",again?"Unit options":"Continue",()=>unit(id)),choice("army","Choose another unit",army),choice("pause","Pause",()=>pause(()=>unit(id)))
   ],{eventPoint:t,effect,effectOrigin:origin,attackKind:effect==="combat"?(shoot?"ranged":"melee"):""});
  };
  if(quick)execute();else confirm(shoot?"Fire?":u.name==="Shadow Wood"?"Attack adjacent enemy?":"Move or attack?",R.describe(game,t),returnToSquare,execute);
 },()=>unit(id));
}
function inspect(back){boardSelect("Inspect battlefield","Inspect any square without changing the battle.",R.grid,(p,returnToSquare)=>{const u=R.at(game,p),z=R.terrainAt(game,p),context=inspectionContext(game,p),description=coordinates(p)+". "+R.describe(game,p)+(u?" Ownership: "+ownershipName(u.owner)+".":"")+(z?" "+(game.players[z.owner]?.name||"Neutral")+" owns the "+z.name+". Base: "+ownershipName(z.owner)+".":"")+(u?". Combat "+u.attack+", defence "+u.defence+", movement "+u.move+", manoeuvre "+u.maneuver+", magic resistance "+u.resist+(u.flying?", flying":"")+(u.undead?", undead":"")+(u.ranged?", ranged combat "+u.ranged+", range "+u.range:""):"")+(z?". "+R.magicEffects[z.name]:"")+(z?context.replace(/^\./,""):context);draw("Square information",description,[choice("repeat","Repeat information",()=>bridge.announce(description)),choice("back","Back to square",returnToSquare),choice("return","Return to game",back)])},back,{forceGrid:true,inspectionExit:true})}
function cancelInput(){clearTimeout(holdTimer);held=null;reverse=false;brake=false;rivalHeld=false;bridge.cancelInput();if(rivalPlayback)pauseRivals("",false)}
function code(e){return e.code==="NumpadEnter"?"Enter":e.code}
window.addEventListener("keydown",e=>{const k=code(e);if(k!=="Space"&&k!=="Enter")return;if(keyboardNavigation){if(e.repeat||held){e.preventDefault();return}held=k;return}e.preventDefault();if(e.repeat||held)return;held=k;if(rivalPlayback){rivalHeld=true;return}reverse=false;brake=k==="Space"&&bridge.brakePress();if(!brake)bridge.setInputHeld(true);if(k==="Space"&&!scan.getSettings().autoScan){const backwards=()=>{reverse=true;bridge.step(-1);holdTimer=setTimeout(backwards,scan.getScanInterval())};holdTimer=setTimeout(backwards,500)}});
window.addEventListener("keyup",e=>{const k=code(e);if(k!=="Space"&&k!=="Enter")return;if(keyboardNavigation){if(held===k)held=null;return}e.preventDefault();if(held!==k)return;clearTimeout(holdTimer);held=null;if(rivalHeld){rivalHeld=false;if(rivalPlayback)pauseRivals();return}if(brake){bridge.brakeRelease();brake=false;return}bridge.setInputHeld(false);if(reverse){reverse=false;return}if(k==="Space"&&!scan.getSettings().autoScan)bridge.step(1);else bridge.select()});
window.addEventListener("blur",cancelInput);window.addEventListener("narbe-input-cancelled",cancelInput);document.addEventListener("visibilitychange",()=>{if(document.hidden)cancelInput()});

if(game?.pendingCast&&!game.placement&&!game.attackChain&&!game.rivalTurn){delete game.pendingCast;if(game.phase==="cast")R.startRivals(game,"cast");save()}
// The title only needs the wizard atlas; bring the remaining artwork in
// behind the usable menu. Actual battle entry waits automatically when needed.
$("title").textContent="Preparing the battlefield";
$("message").textContent="Loading character artwork.";
try{
 if(window.parent!==window&&window.parent.location.origin===location.origin&&/^\/switch\/(?:index\.html)?$/.test(window.parent.location.pathname)){
  window.addEventListener("message",receiveHubDisplay);
  window.parent.postMessage({type:"switch-hub-display-settings-request"},location.origin);
 }
}catch{}
approvedArtReady.then(()=>{
 artSettled=true;
 if(current?.title==="The ancient clearing")showTitleBattle();
 else if(current?.title!=="Preparing the battlefield")scene(game,focus,boardMode?.cells||[]);
});
await wizardAtlasReady;
title();
