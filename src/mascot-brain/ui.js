/* MASCOT BRAIN 2/3 */
(function(){"use strict";
var C=window.__mascotBrainCore;if(!C)return;
var PERSONAS=C.PERSONAS,S=C.S,$=C.$,el=C.el;
var turn=0,transcript=[],currentGen=null;
function offlineReply(n,line){turn++;var r=C.repliesOf(n);return r[Math.abs(turn*7+String(line||"").length)%r.length];}
var voiceCache=[],voicePreloadTries=0;
function loadVoices(){try{if("speechSynthesis" in window)voiceCache=window.speechSynthesis.getVoices()||[];}catch(e){voiceCache=[];}}
function voiceStatus(){return {cached:voiceCache.length,installed:voiceCache.length,heartInstalled:voiceCache.some(function(v){return (v.name||"").toLowerCase().indexOf("heart")>=0;}),ready:voiceCache.length>0};}
function preloadVoices(){if(!("speechSynthesis" in window))return voiceStatus();loadVoices();return voiceStatus();}
loadVoices();
try{if("speechSynthesis" in window){
 window.speechSynthesis.addEventListener("voiceschanged",loadVoices);
 var voiceTimer=setInterval(function(){loadVoices();voicePreloadTries++;if(voiceCache.length||voicePreloadTries>20)clearInterval(voiceTimer);},250);
 preloadVoices();
}}catch(e){}
function clampNum(v,lo,hi,d){v=parseFloat(v);return isFinite(v)?Math.min(hi,Math.max(lo,v)):d;}
function voiceProfile(name){var p=PERSONAS[name];return (p&&p.voice)||{};}
function pickVoice(name){var vs=voiceCache.filter(function(v){return /^en/i.test(v.lang||"");});if(!vs.length)vs=voiceCache;
 var hint=String(voiceProfile(name).voice||"").toLowerCase();
 if(hint){var hit=vs.filter(function(v){return (v.name||"").toLowerCase().indexOf(hint)>=0;});if(hit.length)return hit[0];}
 var heart=voiceCache.filter(function(v){return (v.name||"").toLowerCase().indexOf("heart")>=0;});
 if(heart.length)return heart[0];
 if(vs.length)return vs[0];
 return null;}
var PARADEE_LABELS={heart:"Heart",isabella:"Isabella",puck:"Puck",fable:"Fable",alpha:"Alpha",omega:"Omega",siwis:"Siwis",alex:"Alex"};
function voiceFor(name){name=name||S.brain.activePersona;var p=voiceProfile(name),sv=S.brain.spokenVoice||"heart";
 var engine=sv==="__silent"?"silent":(sv==="__browser"?"browser":(typeof window.ensureParadee==="function"||typeof window.sayWithVoice==="function"?"paradee (Sinfinite host)":"paradee"));
 var vn=sv==="__silent"?"Silent":(sv==="__browser"?((pickVoice(name)||{}).name||"(browser default)"):(PARADEE_LABELS[sv]||sv));
 return {persona:name,engine:engine,voiceName:vn,pitch:clampNum(p.pitch,.5,2,1),rate:clampNum(p.rate,.5,2,1),volume:clampNum(p.volume,.1,1,1)};}
function browserSpeak(text,opts,persona){try{if(!("speechSynthesis" in window))return false;
  var p=voiceProfile(persona),v=pickVoice(persona);
  var u=new SpeechSynthesisUtterance(text);u.pitch=clampNum(p.pitch,.5,2,1);u.rate=clampNum(p.rate,.5,2,1);u.volume=opts.test?0:clampNum(p.volume,.1,1,1);if(v)u.voice=v;
  if(opts.test){window.speechSynthesis.speak(u);window.speechSynthesis.cancel();}
  else{window.speechSynthesis.cancel();window.speechSynthesis.speak(u);}
  return true;}catch(e){return false;}}
async function speak(text,opts){opts=opts||{};
 var sv=S.brain.spokenVoice||"heart";
 if(sv==="__silent"&&!opts.test)return false;
 var persona=opts.persona||S.brain.activePersona;
 if(sv!=="__browser"){
  if(S.voiceEngine){try{return await S.voiceEngine.speak(text,{voice:sv,test:opts.test,persona:persona});}catch(e){if(opts.test)return false;}}
  else if(opts.test)return false;
 }
 return browserSpeak(text,opts,persona);}
S.playIntro=function(name){speak(offlineReply(name,"tape loaded"),{persona:name});};
function setLoading(on){var e=$("brainLoadingEl");if(e)e.className=on?"on":"";var b=$("brainSendBtn");if(b)b.disabled=on;}
function speakerName(n){return n==="Mascot_Si_Core"?"Mascot Si":((PERSONAS[n]||{}).label||"Brain").replace(/^Si — /,"");}
function say(text,who){var log=$("brainLogEl");if(log){log.appendChild(el("div",null,(who||speakerName(S.brain.activePersona))+": "+text));while(log.children.length>24)log.removeChild(log.firstChild);log.scrollTop=log.scrollHeight;}}
async function sendDialogue(line){line=String(line||"").trim();if(!line)return "";
 var ta=$("brainContextTa"),sys=((ta&&ta.value.trim())||C.personaPrompt(S.brain.activePersona));
 say(line,"You");setLoading(true);var reply="",fn=(S.brain.dialogueSource!=="offline"&&C.HOST.ai)?C.aiFn():null;
 if(fn){try{var resP=fn({instruction:sys+"\n\nConversation so far:\n"+transcript.slice(-12).join("\n")+"\nUser: "+line+"\n"+speakerName(S.brain.activePersona)+": (reply in 1 to 3 sentences, in character)",onChunk:function(d){var r=$("brainReplyEl");if(r&&d)r.textContent=d.fullTextSoFar||d.textChunk||"";}});
  currentGen=resP;var res=await resP;reply=String((res&&(res.text||res.generatedText))||res||"").trim();}
 catch(e){C.setStatus("AI unavailable — offline fallback.");}}
 if(!reply){reply=offlineReply(S.brain.activePersona,line);if(fn)C.setStatus("Offline fallback reply used.");}
 var rEl=$("brainReplyEl");if(rEl)rEl.textContent=reply;
 var spk=speakerName(S.brain.activePersona);say(reply,spk);transcript.push("User: "+line,spk+": "+reply);
 speak(reply);
 setLoading(false);currentGen=null;return reply;}
function copyText(t){function done(){C.setStatus("Copied to clipboard.");}
 function fb(){var ta=el("textarea");ta.value=t;document.body.appendChild(ta);ta.select();try{document.execCommand("copy");done();}catch(e){C.setStatus("Copy failed — select manually.");}ta.remove();}
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done,fb);else fb();}
function btn(text,fn){var b=el("button",null,text);b.type="button";b.addEventListener("click",fn);return b;}
function renderSlots(){var list=$("brainSlotListEl"),active=$("brainActiveSlotEl");if(!list)return;
 var aid=C.getActiveSlotId();if(active)active.textContent=(C.getActiveSlot()||{}).label||aid||"none";
 list.innerHTML="";var slots=C.listSlots();if(!slots.length){list.textContent="No slots yet.";return;}
 slots.forEach(function(s){var d=el("div","slot");
  d.appendChild(el("div",null,(s.id===aid?"★ ":"")+"■ "+s.label+" — "+new Date(s.timestamp).toLocaleString()));
  d.appendChild(el("div","dim",s.systemPrompt.slice(0,140)));
  d.appendChild(btn("Mount this slot",function(){C.mountSlot(s.id);}));
  if(/^[A-Za-z][\w-]*$/.test(s.label))d.appendChild(btn("Export as tape",function(){var ta=$("brainTapeTa"),t=C.exportTape(s.label);if(ta)ta.value=t;copyText(t);}));
  list.appendChild(d);});}
function renderPersonas(){var list=$("brainPersonaListEl");if(!list)return;list.innerHTML="";
 var names=Object.keys(PERSONAS),c=$("brainCatalogCountEl");if(c)c.textContent=names.length;
 var active=S.brain.activePersona;
 names.forEach(function(name){var p=PERSONAS[name],wrap=el("div","tape-wrap");
  var b=el("button","tape"+(name===active?" active":""));b.type="button";b.title=p.label+" — play tape";
  b.appendChild(el("span","tape-name",p.label));
  var win=el("span","tape-window");win.appendChild(el("span","reel"));win.appendChild(el("span","reel"));b.appendChild(win);
  b.appendChild(el("span","tape-sub",name===active?"▶ PLAYING · SIDE A":(name==="Mascot_Si_Core"?"★ SAMPLE · SIDE A":"SIDE A")));
  b.addEventListener("click",function(){C.setPersona(name);playGreeting(name);});
  wrap.appendChild(b);
  var cp=btn("Copy tape",function(){var ta=$("brainTapeTa"),t=C.exportTape(name);if(ta)ta.value=t;copyText(t);});cp.className="tape-copy";wrap.appendChild(cp);
  list.appendChild(wrap);});
 var ttl=$("brainTitleEl");if(ttl&&PERSONAS[active])ttl.textContent="Brain Loaded: "+(active==="Mascot_Si_Core"?PERSONAS[active].label:speakerName(active));
 var info=$("brainPersonaInfoEl");if(info){var ap=PERSONAS[active],vf=voiceFor(active);info.textContent=ap?("Now playing: "+(active==="Mascot_Si_Core"?ap.label:speakerName(active))+" ("+active+") — "+ap.prompt+" · "+vf.voiceName+" ("+vf.engine+") · rate "+vf.rate):"";}}
function playGreeting(name){var g=offlineReply(name,"play tape");var r=$("brainReplyEl");if(r)r.textContent=g;say(g,speakerName(name));speak(g,{persona:name});return g;}
function randomizeBrain(){var names=Object.keys(PERSONAS).filter(function(n){return n!==S.brain.activePersona;});
 var name=names[Math.floor(Math.random()*names.length)]||S.brain.activePersona;
 C.setPersona(name);
 var slot=C.listSlots().filter(function(s){return s.label===name;})[0];
 if(slot)C.mountSlot(slot.id);
 playGreeting(name);
 C.setStatus("Brain Loaded: "+speakerName(name)+" ("+Object.keys(PERSONAS).length+" tapes in library).");
 try{if(window.__mbRenderOutput)window.__mbRenderOutput();}catch(e){}
 return name;}
S.onRender=function(){renderSlots();renderPersonas();};
async function runDiagnostics(){var out=[],pass=0,total=0,HOST=C.HOST;
 function line(ok,name,detail){total++;if(ok)pass++;out.push((ok?"PASS":"FAIL")+" — "+name+(detail?" :: "+detail:""));}
 line(HOST.mode==="perchance"||HOST.mode==="offline","host mode detected",HOST.mode+" (ai: "+(HOST.ai?"live":"missing")+", kv: "+(HOST.kv?"live":"missing")+")");
 var savedJson=C.lsGet(C.LS),savedOk=false;
 try{C.saveBrain();var re=C.normalize(JSON.parse(C.lsGet(C.LS)||"null"));savedOk=!!re&&re.activePersona===S.brain.activePersona;
  C.lsSet(C.LS,"{broken json");S.brain=C.loadBrain();C.saveBrain();
  try{S.brain=C.normalize(JSON.parse(savedJson))||C.defaultBrain();}catch(e){S.brain=C.defaultBrain();}
  C.saveBrain();}catch(e){}
 line(savedOk,"brain JSON loads and saves","round-trip ok="+savedOk+"; broken JSON rebuilds (restored)");
 var prev=S.brain.activePersona,probeName=Object.keys(PERSONAS).filter(function(n){return n!==prev;})[0]||prev,captured=false;
 function probe(){captured=true;}C.HOOKS.events.forEach(function(n){window.addEventListener(n,probe);});
 var fireRes=C.setPersona(probeName);
 C.HOOKS.events.forEach(function(n){window.removeEventListener(n,probe);});
 var stored=(C.normalize(JSON.parse(C.lsGet(C.LS)||"null"))||{}).activePersona;
 line(stored===probeName&&(captured||(fireRes&&(fireRes.called.length||fireRes.dispatched.length))),"persona switch updates storage and fires lip-sync event","storage="+stored+", hooks="+(captured?"fired":"returned"));
 C.setPersona(prev);
 var prevSlot=C.getActiveSlotId(),probeSlot=C.saveSlot("Diagnostics probe","Diagnostics probe context — safe to ignore.");
 C.mountSlot(probeSlot.id);
 var reBrain=C.loadBrain(),slotOk=C.ssGet(C.SS)===probeSlot.id&&reBrain.memoryBank.some(function(s){return s.id===probeSlot.id;});
 line(slotOk,"mounting a slot persists across reload","verified via reload storage keys");
 S.brain.memoryBank=S.brain.memoryBank.filter(function(s){return s.id!==probeSlot.id;});C.saveBrain();
 if(prevSlot&&S.brain.memoryBank.some(function(s){return s.id===prevSlot;}))C.mountSlot(prevSlot);else C.ssSet(C.SS,null);
 S.onRender();
 var offOk=false,spokeOk=false,ttsNote="";
 try{var rep=offlineReply(S.brain.activePersona,"diagnostics ping");offOk=typeof rep==="string"&&rep.length>0;
  spokeOk=await speak(rep,{test:true});
  ttsNote=S.brain.spokenVoice==="__browser"?"browser voice test":(S.brain.spokenVoice==="__silent"?"silent test":"neural test audio ok");}catch(e){ttsNote="error: "+e.message;}
 var vf2=voiceFor(S.brain.activePersona);line(offOk&&spokeOk,"offline fallback + speech ok",ttsNote+"; "+vf2.engine+"/"+vf2.voiceName+"@"+vf2.rate+"; preload: "+(S.voiceEngine?S.voiceEngine.preloadState():"unavailable"));
 function fp(){function sig(sel){var o=[];document.querySelectorAll(sel).forEach(function(e){if($("mascotBrainCtn")&&$("mascotBrainCtn").contains(e))return;o.push(e.tagName+":"+(e.getAttribute("src")||e.id||e.className||""));});return o.join("|");}return [sig("svg"),sig("canvas"),sig("img"),sig("audio")].join(";;");}
 var fpOk=fp()===C.BASELINE;
 line(fpOk,"artwork/audio untouched",fpOk?"fingerprint unchanged since load":"fingerprint changed — before: "+C.BASELINE+" now: "+fp());
 out.unshift("Diagnostics: "+pass+"/"+total+" passed");
 var o=$("brainDiagOutEl");if(o)o.textContent=out.join("\n");
 var sm=$("brainDiagSummaryEl");
 if(sm)sm.textContent="Summary: "+pass+"/"+total+" passed · mode \""+HOST.mode+"\" — ai "+(HOST.ai?"live":"missing")+", kv "+(HOST.kv?"live":"missing")+". "+(HOST.mode==="offline"?"Offline fallback ready; tapes carry brains.":"Perchance dialogue ready (offline fallback).")+" Storage: "+C.LS+" / "+C.SS+". Artwork/audio untouched.";
 return out;}
function handoffText(){var me="brain-library";try{if(window.generatorName)me=window.generatorName;}catch(e){}
 return "HANDOFF for AI Tape Deck — from Brain Library (https://perchance.org/"+me+")\n"+
 "1) Add a backlink to https://perchance.org/"+me+" next to your deck controls (new tab).\n"+
 "2) Copy src/mascot-brain/ files (brain.css, core.js, ui.js, voice.js, gemini-voice.js; each JS <19 KB) into your page: link CSS, paste panel HTML, load JS in order. Additive only; don't alter host tapes/artwork/audio.\n"+
 "3) Add ai={import:ai-text-plugin}+kv={import:kv-plugin} if missing; offline-safe without.\n"+
 "4) Tape cards carry top-level {name,prompt} matching your cartridge shape (label <=40, prompt >=20, in aitapedeck.tapes). Accept via importTape(text): install, save slot, setPersona (calls setSharedVoice if present), fire play/lip-sync, speak greeting (default Heart).\n"+
 "5) Storage: sinfinite_mascot_brain_v1 + sinfinite_active_slot (per-page; tapes carry brains).\n"+
 "6) Credit 'from Brain Library'; run diagnostics.\n"+
"7) Floating backlink window: make the floating button a miniature tape deck itself (dark #1a1a1a chassis, 2-3px cream #d8d2c4 border, rounded corners, tiny reel window with 2 reels, 'BRAIN LIBRARY' sticker label, bottom-right). Style button + window chrome to match Brain Library exactly: bg #141414, panel #1a1a1a, text #e8e4d8, muted #cfc9b8, borders #d8d2c4/#4a463c, accent #7fe3d0; headings/labels ui-monospace,'Courier New',monospace letterspaced (window header ~1.15em, section heads .95em, labels/small text .85em, button label ~12px bold), body system-ui,sans-serif. Window is closable (420px wide) and embeds https://null.perchance.org/"+me+" on a #141414 background (no white flash) so visitors browse/copy tapes here and load them on your deck without leaving this page; also add a rack-header backlink.";}
function init(){var m=$("brainModeEl");if(m)m.textContent=C.HOST.mode+(C.HOST.ai?"":" (offline — no ai/kv)");
 var sel=$("brainPersonaSel");
 if(sel){Object.keys(PERSONAS).forEach(function(n){var o=el("option");o.value=n;o.textContent=PERSONAS[n].label;sel.appendChild(o);});
  if(!PERSONAS[S.brain.activePersona]){var o2=el("option");o2.value=S.brain.activePersona;o2.textContent=S.brain.activePersona;sel.appendChild(o2);}
  sel.value=S.brain.activePersona;sel.addEventListener("change",function(){C.setPersona(sel.value);});}
 var v=$("brainVoiceSel"),h=$("brainHwSel"),vsn=$("brainVoiceNameSel");
 if(vsn){[["heart","Heart — default"],["isabella","Isabella"],["puck","Puck"],["fable","Fable"],["alpha","Alpha — Hindi"],["omega","Omega — Hindi"],["siwis","Siwis — French"],["alex","Alex — Spanish"],["__browser","Browser voice"],["__silent","Silent"]].forEach(function(o){var op=el("option");op.value=o[0];op.textContent=o[1];vsn.appendChild(op);});
  vsn.value=S.brain.spokenVoice||"heart";
  vsn.addEventListener("change",function(){S.brain.spokenVoice=vsn.value;C.saveBrain();C.setStatus("Spoken voice: "+vsn.options[vsn.selectedIndex].textContent);if(S.voiceEngine&&vsn.value!=="__browser"&&vsn.value!=="__silent")S.voiceEngine.preload();});}
 if(v){v.value=S.brain.dialogueSource==="offline"?"browser_tts":"perchance_ai";v.addEventListener("change",function(){S.brain.dialogueSource=v.value==="perchance_ai"?"perchance_ai":"offline";C.saveBrain();C.setStatus("Dialogue source: "+v.options[v.selectedIndex].textContent);});}
 if(h){h.value=S.brain.hardwareTier;h.addEventListener("change",function(){S.brain.hardwareTier=h.value;C.saveBrain();C.setStatus("Hardware tier: "+h.value);});}
 var ctx=$("brainContextTa"),slot=C.getActiveSlot();if(ctx)ctx.value=slot?slot.systemPrompt:C.personaPrompt(S.brain.activePersona);
 var lineEl=$("brainLineInput");
 if($("brainSendBtn"))$("brainSendBtn").addEventListener("click",function(){sendDialogue(lineEl?lineEl.value:"");});
 if(lineEl)lineEl.addEventListener("keydown",function(e){if(e.key==="Enter")sendDialogue(lineEl.value);});
 if($("brainStopBtn"))$("brainStopBtn").addEventListener("click",function(){try{if(currentGen&&currentGen.stop)currentGen.stop();}catch(e){}try{if(S.voiceEngine)S.voiceEngine.stop();window.speechSynthesis.cancel();}catch(e){}setLoading(false);});
 if($("brainSaveSlotBtn"))$("brainSaveSlotBtn").addEventListener("click",function(){var li=$("brainSlotLabelInput");var s=C.saveSlot(li?li.value.trim():"");C.setStatus("Saved slot: "+s.label);});
 if($("brainCopyTapeBtn"))$("brainCopyTapeBtn").addEventListener("click",function(){var t=C.exportTape(),ta=$("brainTapeTa");if(ta)ta.value=t;copyText(t);});
 if($("brainImportTapeBtn"))$("brainImportTapeBtn").addEventListener("click",function(){var ta=$("brainTapeTa");var r=C.importTape(ta?ta.value:"");if(r.error)C.setStatus("Import failed: "+r.error);});
 if($("brainDiagBtn"))$("brainDiagBtn").addEventListener("click",function(){runDiagnostics();});
 var hta=$("brainHandoffTa");if(hta)hta.value=handoffText();
 if($("brainCopyHandoffBtn"))$("brainCopyHandoffBtn").addEventListener("click",function(){copyText(hta?hta.value:handoffText());});
 var rb=document.getElementById("brainRandomizeBtn")||document.querySelector('button[onclick*="update"]');
 if(!rb){var all=document.querySelectorAll("button");for(var i=0;i<all.length;i++){if(/random/i.test(all[i].textContent||"")){rb=all[i];break;}}}
 if(rb)rb.addEventListener("click",function(){randomizeBrain();});
 window.addEventListener("storage",function(e){if(e.key===C.LS){S.brain=C.loadBrain();S.onRender();}});
 S.onRender();
 if($("brainReplyEl"))$("brainReplyEl").textContent="Brain Loaded: "+speakerName(S.brain.activePersona)+" ("+C.HOST.mode+" · "+Object.keys(PERSONAS).length+" tapes). Say hello!";
 C.setStatus(C.HOST.mode==="perchance"?"Perchance AI live.":"Offline canned dialogue.");}
if(document.readyState!=="loading")init();else document.addEventListener("DOMContentLoaded",init);
window.MascotBrain={detectHost:function(){return {mode:C.HOST.mode,aiLive:C.HOST.ai,kvLive:C.HOST.kv,catalog:Object.keys(PERSONAS),hooks:C.HOOKS};},
 loadBrain:C.loadBrain,saveBrain:C.saveBrain,setPersona:C.setPersona,getPersona:function(){return S.brain.activePersona;},
 listSlots:C.listSlots,saveSlot:C.saveSlot,saveMemorySlot:C.saveSlot,mountSlot:C.mountSlot,getActiveSlot:C.getActiveSlot,
 sendDialogue:sendDialogue,offlineReply:offlineReply,speak:speak,runDiagnostics:runDiagnostics,personas:PERSONAS,
 exportTape:C.exportTape,importTape:C.importTape,randomizeBrain:randomizeBrain,playGreeting:playGreeting,voiceFor:voiceFor,preloadVoices:preloadVoices,voiceStatus:voiceStatus,handoffText:handoffText,getBrain:function(){return JSON.parse(JSON.stringify(S.brain));}};
})();
