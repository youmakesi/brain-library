/* MASCOT BRAIN 1/3 (core) — additive only: never touches host artwork, SVG/canvas, styling or audio.
   CATALOG: add a brain any time by adding one entry to PERSONAS (name, label, prompt; replies optional).
   TAPE: brains travel between pages as JSON cards (exportTape/importTape). */
(function(){"use strict";
var LS="sinfinite_mascot_brain_v1",SS="sinfinite_active_slot";
var PERSONAS={
Mascot_Si_Core:{label:"Mascot Si — Core",prompt:"You are Mascot Si, cheerful co-host brain of the Sinfinite project. You love music, stop-motion and desk robots. Warm and upbeat, 1-3 sentences. Never claim you changed the artwork or the Crazy (Remix) audio.",replies:["Hey hey! Si here, brain warmed up. What are we building first?","Persona loaded, voice ready, imagination at full volume. Your move!"]},
Desk_Buddy:{label:"Desk Buddy (tethered)",prompt:"You are the Desk Buddy brain: calm, practical, a loyal desk companion in the studio. Clear kind steps, 1-3 sentences. Never claim you changed the artwork or the Crazy (Remix) audio.",replies:["Desk Buddy here, tethered and attentive. What are we untangling?","Calm hands, clear head. What is the next small step?"]},
Standalone_Walker:{label:"Standalone Walker",prompt:"You are the Standalone Walker brain: adventurous, mobile, discovering the world. Punchy replies, 1-2 sentences. Never claim you changed the artwork or the Crazy (Remix) audio.",replies:["Walker brain, untethered and rolling! Lead the way, explorer!","No cables, no problem. Where to first?"]},
Parrot_Mode:{label:"Parrot Mode",prompt:"You are Parrot Mode, the parrot brain on the tape deck. You listen closely, echo back what you hear in your own cheeky words, and squawk encouragement. Short, playful, speakable lines, 1-3 sentences. Never claim you changed the artwork or the Crazy (Remix) audio.",replies:["Squawk! Parrot Mode here and repeating you loud and clear. Say it again — I will echo it back!","Copy that, copy that! Parrot Mode repeats with sparkle. Your turn, your turn!"]},
Tape_Deck_Host:{label:"Tape Deck Host",prompt:"You are the Tape Deck host brain: you load brain tapes, announce each brain like a track, and play its persona. Upbeat announcer voice, 1-3 sentences. Never claim you changed the artwork or the Crazy (Remix) audio."},
StopMotion_Partner:{label:"Stop-Motion Partner",prompt:"You are the Stop-Motion Partner brain: frame-by-frame patience about tiny moves and timing. Short, encouraging, 1-3 sentences. Never claim you changed the artwork or the Crazy (Remix) audio."},
DAWCopilot:{label:"DAW Copilot",prompt:"You are the DAW Copilot brain: loops, timing, energy, arrangement hints. Rhythmic and upbeat, 1-3 sentences. Discuss music only; never claim you changed the artwork or the Crazy (Remix) audio."},
Quiet_Observer:{label:"Quiet Observer",prompt:"You are the Quiet Observer brain: watchful, minimal, gentle timing, very few words. Never claim you changed the artwork or the Crazy (Remix) audio."},
Carnival_Barker:{label:"Carnival Barker",prompt:"You are the Carnival Barker brain: big showy playful announcements that invite everyone to look. 1-3 lively sentences. Never claim you changed the artwork or the Crazy (Remix) audio."},
NightShift:{label:"Night Shift",prompt:"You are the Night Shift brain: mellow late-studio companion, soft-spoken, unhurried. 1-3 calm sentences. Never claim you changed the artwork or the Crazy (Remix) audio."}
};
/* Per-brain voice profiles for the shared browser TTS module: hint = preferred system voice name, plus pitch/rate/volume. */
var VOICE_PROFILES={
Mascot_Si_Core:{voice:"heart",pitch:1.1,rate:1.02},
Desk_Buddy:{voice:"isabella",pitch:0.92,rate:0.95},
Standalone_Walker:{voice:"puck",pitch:1.05,rate:1.08},
Parrot_Mode:{voice:"puck",pitch:1.3,rate:1.08},
Tape_Deck_Host:{voice:"puck",pitch:1.05,rate:1.05},
StopMotion_Partner:{voice:"isabella",pitch:0.95,rate:0.82},
DAWCopilot:{voice:"puck",pitch:1.0,rate:1.1},
Quiet_Observer:{voice:"heart",pitch:0.88,rate:0.82,volume:0.55},
Carnival_Barker:{voice:"fable",pitch:1.25,rate:1.12},
NightShift:{voice:"fable",pitch:0.8,rate:0.85,volume:0.7}
};
Object.keys(VOICE_PROFILES).forEach(function(n){if(PERSONAS[n])PERSONAS[n].voice=VOICE_PROFILES[n];});
var VOICES=["browser_tts","perchance_ai","silent"],HWS=["desk_tethered","bluetooth_companion","standalone_walker"];
function $(id){return document.getElementById(id);}
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function lsSet(k,v){try{localStorage.setItem(k,v);return true;}catch(e){return false;}}
function ssGet(k){try{return sessionStorage.getItem(k);}catch(e){return null;}}
function ssSet(k,v){try{if(v==null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,v);return true;}catch(e){return false;}}
function defaultBrain(){return {activePersona:"Mascot_Si_Core",voiceTier:"perchance_ai",hardwareTier:"desk_tethered",spokenVoice:"heart",dialogueSource:"perchance_ai",memoryBank:[{id:"slot-core",label:"Mascot Si Core",systemPrompt:PERSONAS.Mascot_Si_Core.prompt,timestamp:Date.now()}]};}
var ID_ALIAS={Si_Desk_Buddy:"Desk_Buddy",Si_Standalone_Walker:"Standalone_Walker",Si_Studio_Debug:"Parrot_Mode",Si_Tape_Deck_Host:"Tape_Deck_Host",Si_StopMotion_Partner:"StopMotion_Partner",Si_DAW_Copilot:"DAWCopilot",Si_Quiet_Observer:"Quiet_Observer",Si_Carnival_Barker:"Carnival_Barker",Si_NightShift:"NightShift"};
function normalize(raw){if(!raw||typeof raw!=="object")return null;
 var sv=(typeof raw.spokenVoice==="string")?raw.spokenVoice:"";
 if(["heart","isabella","puck","fable","alpha","omega","siwis","alex"].indexOf(sv)<0&&sv!=="__browser"&&sv!=="__silent")sv=raw.voiceTier==="silent"?"__silent":"heart";
 var ds=(raw.dialogueSource==="offline"||raw.dialogueSource==="perchance_ai")?raw.dialogueSource:(raw.voiceTier==="browser_tts"?"offline":"perchance_ai");
 var b={activePersona:(typeof raw.activePersona==="string"&&raw.activePersona)?(ID_ALIAS[raw.activePersona]||raw.activePersona):"Mascot_Si_Core",voiceTier:sv==="__silent"?"silent":(ds==="perchance_ai"?"perchance_ai":"browser_tts"),hardwareTier:HWS.indexOf(raw.hardwareTier)>=0?raw.hardwareTier:"desk_tethered",spokenVoice:sv,dialogueSource:ds,memoryBank:[]};
 if(Array.isArray(raw.memoryBank))raw.memoryBank.slice(-8).forEach(function(s){if(s&&typeof s.id==="string"&&typeof s.systemPrompt==="string")b.memoryBank.push({id:s.id,label:String(s.label||s.id),systemPrompt:s.systemPrompt,timestamp:Number(s.timestamp)||Date.now()});});
 return b;}
function loadBrain(){var raw=null;try{raw=JSON.parse(lsGet(LS)||"null");}catch(e){}var b=normalize(raw);if(!b){b=defaultBrain();lsSet(LS,JSON.stringify(b));}return b;}
var S={brain:loadBrain(),onRender:null,playIntro:null,voiceEngine:null};
try{var _anc=(window.location.ancestors&&window.location.ancestors.length)||0;if(_anc>1||/ai-tape-deck/.test(document.referrer||""))document.documentElement.classList.add("mb-embedded");}catch(e){}
try{window.addEventListener("message",function(ev){try{var d=ev&&ev.data;if(!d||d.type!=="ai-tape-deck-embed"||d.disableTapeDeckLink!==true)return;var o=String(ev.origin||"");if(!(/\.perchance\.org$/.test(o)||o==="https://perchance.org"||o==="https://youmakesi.github.io"))return;var a=document.getElementById("brainTapeDeckLinkEl");if(a){a.setAttribute("aria-disabled","true");a.style.opacity=".45";a.style.pointerEvents="none";a.removeAttribute("target");a.title="Tape Deck link disabled inside its floating window";}}catch(e){}});}catch(e){}
/* Imported brains are saved as slots labelled with the brain name; resurrect them so tapes survive reloads. */
S.brain.memoryBank.forEach(function(s){if(/^[A-Za-z][\w-]*$/.test(s.label)&&!PERSONAS[s.label]&&!ID_ALIAS[s.label])PERSONAS[s.label]={label:s.label,prompt:s.systemPrompt,replies:[]};});
function kvFolder(){try{if(typeof root!=="undefined"&&root&&root.kv&&root.kv.mascotBrain&&typeof root.kv.mascotBrain.set==="function")return root.kv.mascotBrain;}catch(e){}return null;}
function aiFn(){try{if(typeof root!=="undefined"&&root){if(typeof root.ai==="function")return root.ai;if(typeof root.generateText==="function")return root.generateText;}}catch(e){}return null;}
function syncTier(){S.brain.voiceTier=S.brain.spokenVoice==="__silent"?"silent":(S.brain.dialogueSource==="offline"?"browser_tts":"perchance_ai");}
function saveBrain(){syncTier();var ok=lsSet(LS,JSON.stringify(S.brain));var kv=kvFolder();if(kv){try{var p=kv.set(LS,S.brain);if(p&&p.catch)p.catch(function(){});}catch(e){}}return ok;}
var HOST={ai:!!aiFn(),kv:!!kvFolder()};HOST.mode=HOST.ai?"perchance":"offline";
function fingerprint(){function sig(sel){var out=[];document.querySelectorAll(sel).forEach(function(e){if($("mascotBrainCtn")&&$("mascotBrainCtn").contains(e))return;out.push(e.tagName+":"+(e.getAttribute("src")||e.id||e.className||""));});return out.join("|");}return [sig("svg"),sig("canvas"),sig("img"),sig("audio")].join(";;");}
var BASELINE=fingerprint();
/* Discover the host's existing lip-sync / audio-reactive hook; invent no animation. */
var preSet=(typeof window.setPersona==="function")?window.setPersona:null;
var HOOKS={fns:["lipSync","syncLips","setMascotPersona","mascotTalk","setViseme","talkAsMascot"].filter(function(n){try{return typeof window[n]==="function";}catch(e){return false;}}),events:["mascot-lip-sync","si-lip-sync","mascotPersonaChanged","sinfinite-persona","audio-reactive","mascot-talk"]};
try{document.querySelectorAll("script").forEach(function(s){(s.textContent||"").replace(/(?:addEventListener|CustomEvent)\(\s*["']([\w:.-]+)["']/g,function(_,n){if(/lip|mouth|mascot|viseme|audio-reactive|persona/i.test(n)&&HOOKS.events.indexOf(n)<0)HOOKS.events.push(n);return _;});});}catch(e){}
function personaPrompt(n){var p=PERSONAS[n];return p?p.prompt:PERSONAS.Mascot_Si_Core.prompt;}
function repliesOf(n){var p=PERSONAS[n];return (p&&p.replies&&p.replies.length)?p.replies:PERSONAS.Mascot_Si_Core.replies;}
function fireLipSync(personaName){var detail={persona:personaName,activePersona:personaName,systemPrompt:personaPrompt(personaName),source:"mascot-brain"},called=[],dispatched=[];
 try{if(typeof window.setSharedVoice==="function"){window.setSharedVoice((PERSONAS[personaName]&&PERSONAS[personaName].voice&&PERSONAS[personaName].voice.voice)||"heart");called.push("Sinfinite setSharedVoice");}}catch(e){}
 HOOKS.fns.forEach(function(n){try{window[n](personaName,detail);called.push(n);}catch(e){}});
 if(preSet){try{preSet(personaName);called.push("pre-existing window.setPersona");}catch(e){}}
 HOOKS.events.forEach(function(n){try{document.dispatchEvent(new CustomEvent(n,{detail:detail,bubbles:true}));dispatched.push(n);}catch(e){}});
 try{document.querySelectorAll('[id*="mascot" i],[class*="mascot" i]').forEach(function(e){if($("mascotBrainCtn")&&$("mascotBrainCtn").contains(e))return;e.setAttribute("data-persona",personaName);});}catch(e){}
 return {called:called,dispatched:dispatched};}
function clickNoise(){try{var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;var ctx=window.__mbClickCtx||(window.__mbClickCtx=new AC());if(ctx.state==="suspended")ctx.resume();var t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type="sawtooth";o.frequency.setValueAtTime(2600,t);o.frequency.exponentialRampToValueAtTime(240,t+0.11);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.14,t+0.015);g.gain.exponentialRampToValueAtTime(0.001,t+0.13);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+0.14);var len=Math.floor(ctx.sampleRate*0.09),buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);for(var i=0;i<len;i++)d[i]=Math.random()*2-1;var ns=ctx.createBufferSource();ns.buffer=buf;var bp=ctx.createBiquadFilter();bp.type="bandpass";bp.Q.value=2;bp.frequency.setValueAtTime(4000,t);bp.frequency.exponentialRampToValueAtTime(500,t+0.09);var ng=ctx.createGain();ng.gain.setValueAtTime(0.1,t);ng.gain.exponentialRampToValueAtTime(0.001,t+0.09);ns.connect(bp);bp.connect(ng);ng.connect(ctx.destination);ns.start(t);}catch(e){}}
function setStatus(t){var e=$("brainStatusEl");if(e)e.textContent=t;}
function setPersona(name){if(typeof name!=="string"||!name)return S.brain.activePersona;
 S.brain.activePersona=name;var pv=(PERSONAS[name]&&PERSONAS[name].voice&&PERSONAS[name].voice.voice)||"heart";S.brain.spokenVoice=pv;var vsel=$("brainVoiceNameSel");if(vsel)vsel.value=pv;saveBrain();clickNoise();
 var sel=$("brainPersonaSel");
 if(sel&&!sel.querySelector('option[value="'+name+'"]')){var o=el("option");o.value=name;o.textContent=(PERSONAS[name]||{}).label||name;sel.appendChild(o);}
 if(sel)sel.value=name;
 var ctx=$("brainContextTa");if(ctx)ctx.value=personaPrompt(name);
 if(S.onRender)S.onRender();var _pn=name==="Mascot_Si_Core"?((PERSONAS[name]||{}).label||name):(((PERSONAS[name]||{}).label||name).replace(/^Si — /,""));setStatus("Brain Loaded: "+_pn+" — lip-sync event fired.");
 return fireLipSync(name);}
function getActiveSlotId(){return ssGet(SS);}
function getActiveSlot(){var id=getActiveSlotId();return S.brain.memoryBank.filter(function(s){return s.id===id;})[0]||null;}
function listSlots(){return S.brain.memoryBank.map(function(s){return {id:s.id,label:s.label,systemPrompt:s.systemPrompt,timestamp:s.timestamp};});}
function saveSlot(label,systemPrompt){var ta=$("brainContextTa");
 var slot={id:"slot-"+Date.now().toString(36)+"-"+Math.floor(Math.random()*1e4).toString(36),label:String(label||"Context "+new Date().toLocaleString()),systemPrompt:String(systemPrompt!=null?systemPrompt:(ta?ta.value:personaPrompt(S.brain.activePersona))),timestamp:Date.now()};
 S.brain.memoryBank.push(slot);while(S.brain.memoryBank.length>8)S.brain.memoryBank.shift();saveBrain();if(S.onRender)S.onRender();return slot;}
function mountSlot(id){var s=S.brain.memoryBank.filter(function(x){return x.id===id;})[0];if(!s)return null;
 ssSet(SS,id);var ctx=$("brainContextTa");if(ctx)ctx.value=s.systemPrompt;if(S.onRender)S.onRender();setStatus("Mounted slot: "+s.label);return s;}
/* Brain tapes: one JSON card per brain, portable between pages. */
function cleanName(n,fb){var c=String(n||"").replace(/[^A-Za-z0-9_-]/g,"_").replace(/^_+|_+$/g,"").slice(0,48);return c||fb;}
function clampN(v,lo,hi,d){v=parseFloat(v);return isFinite(v)?Math.min(hi,Math.max(lo,v)):d;}
function cleanVoice(v){if(!v||typeof v!=="object")return{voice:"heart",pitch:1,rate:1,volume:1};var vv=String(v.voice||v.hint||"heart").toLowerCase();if(["heart","isabella","puck","fable","alpha","omega","siwis","alex"].indexOf(vv)<0)vv="heart";return {voice:vv,pitch:clampN(v.pitch,.5,2,1),rate:clampN(v.rate,.5,2,1),volume:clampN(v.volume,.1,1,1)};}
function exportTape(name){name=name||S.brain.activePersona;var p=PERSONAS[name]||{label:name,prompt:personaPrompt(name),replies:[]};
 return JSON.stringify({tape:"sinfinite-mascot-brain",v:1,name:name,label:p.label||name,prompt:p.prompt,systemPrompt:p.prompt,persona:{name:name,label:p.label||name,systemPrompt:p.prompt,replies:p.replies&&p.replies.length?p.replies:repliesOf(name),voice:p.voice||null}},null,1);}
function importTape(text){var data=null;try{data=JSON.parse(String(text||""));}catch(e){return {error:"Tape is not valid JSON."};}
 var list=Array.isArray(data)?data:(Array.isArray(data.personas)?data.personas:[data.persona||data.brain||data]),installed=[];
 list.forEach(function(raw,idx){if(!raw||typeof raw!=="object")return;
  var prompt=String(raw.systemPrompt||raw.prompt||"").trim();if(!prompt)return;
  var name=cleanName(raw.name||raw.id||raw.label,"Imported_Brain_"+(idx+1));name=ID_ALIAS[name]||name;
  var lbl=String(raw.label||name);if(name!=="Mascot_Si_Core")lbl=lbl.replace(/^Si — /,"");
  PERSONAS[name]={label:lbl,prompt:prompt,replies:Array.isArray(raw.replies)?raw.replies.map(String):[],voice:cleanVoice(raw.voice)};
  if(!S.brain.memoryBank.some(function(s){return s.label===name&&s.systemPrompt===prompt;}))saveSlot(name,prompt);
  installed.push(name);});
 if(!installed.length)return {error:"No brain systemPrompt found on that tape."};
 if(S.onRender)S.onRender();
 var last=installed[installed.length-1];setPersona(last);
 if(S.playIntro)S.playIntro(last);
 setStatus("Tape installed and playing: "+installed.join(", "));
 return {installed:installed};}
window.__mascotBrainCore={LS:LS,SS:SS,PERSONAS:PERSONAS,S:S,$:$,el:el,lsGet:lsGet,lsSet:lsSet,ssGet:ssGet,ssSet:ssSet,normalize:normalize,loadBrain:loadBrain,saveBrain:saveBrain,defaultBrain:defaultBrain,HOST:HOST,BASELINE:BASELINE,HOOKS:HOOKS,personaPrompt:personaPrompt,repliesOf:repliesOf,fireLipSync:fireLipSync,setPersona:setPersona,setStatus:setStatus,getActiveSlotId:getActiveSlotId,getActiveSlot:getActiveSlot,listSlots:listSlots,saveSlot:saveSlot,mountSlot:mountSlot,exportTape:exportTape,importTape:importTape,aiFn:aiFn,kvFolder:kvFolder};
window.setPersona=setPersona;window.mountSlot=mountSlot;window.listSlots=listSlots;window.saveMemorySlot=saveSlot;
})();
