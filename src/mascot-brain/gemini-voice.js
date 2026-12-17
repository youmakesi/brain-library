/* MASCOT BRAIN gemini-voice — Gemini TTS (REST) voice module. Loaded after voice.js.
   Modelled on Sinfinite bot-core geminiRestSynth(): REST only, no Live WebSocket.
   Verify-on-save: the key is stored only after a GET /v1beta/models ping with
   x-goog-api-key answers ok. Fallback chain: Gemini -> Paradee (voice.js) -> browser TTS. */
(function(){"use strict";
var LS_KEY="brainlibrary.gemini_key",LS_VOICE="brainlibrary.gemini_voice";
var ENDPOINT="https://generativelanguage.googleapis.com/v1beta";
var MODEL="gemini-2.5-flash-preview-tts";
var VOICES=["Aoede","Leda","Zephyr","Kore","Puck","Charon","Fenrir"];
var AUTO={heart:"Aoede",isabella:"Leda",puck:"Puck",fable:"Charon",alpha:"Zephyr",omega:"Kore",siwis:"Leda",alex:"Fenrir"};
function $(id){return document.getElementById(id);}
function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function lsSet(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v);return true;}catch(e){return false;}}
function setStatus(t){var e=$("brainStatusEl");if(e)e.textContent=t;}
function storedKey(){return lsGet(LS_KEY)||"";}
function selectedVoice(){return lsGet(LS_VOICE)||"__off";}
function pickGeminiVoice(persona){var sel=selectedVoice();if(sel==="__off")return null;
 if(sel!=="auto")return VOICES.indexOf(sel)>=0?sel:null;
 var C=window.__mascotBrainCore,prof={};
 if(C&&C.PERSONAS&&C.PERSONAS[persona])prof=C.PERSONAS[persona].voice||{};
 return AUTO[prof.voice||"heart"]||"Aoede";}
function b64ToBytes(b64){try{var s=String(b64||"").replace(/\s+/g,"");if(!s)return null;var bin=atob(s),u=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i)&255;return u;}catch(e){return null;}}
function wavFromPcm(bytes,rate){var n=bytes.length,b=new ArrayBuffer(44+n),v=new DataView(b);
 function ws(o,s){for(var i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));}
 ws(0,"RIFF");v.setUint32(4,36+n,true);ws(8,"WAVEfmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
 v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);ws(36,"data");v.setUint32(40,n,true);
 new Uint8Array(b,44).set(bytes);return new Blob([b],{type:"audio/wav"});}
async function synth(text,voiceName){var key=storedKey();if(!key)throw new Error("no Gemini key saved");
 var v=VOICES.indexOf(voiceName)>=0?voiceName:"Aoede";
 var opts={method:"POST",headers:{"x-goog-api-key":key,"Content-Type":"application/json"},
  body:JSON.stringify({contents:[{role:"user",parts:[{text:"Read the following transcript aloud exactly, adding no other words: "+String(text||"").slice(0,4000)}]}],
   generationConfig:{responseModalities:["AUDIO"],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:v}}}}})};
 var ctrl=null;try{ctrl=new AbortController();}catch(e){}
 var to=setTimeout(function(){try{if(ctrl)ctrl.abort();}catch(e){}},60000);
 if(ctrl)opts.signal=ctrl.signal;
 var res;try{res=await fetch(ENDPOINT+"/models/"+MODEL+":generateContent",opts);}catch(e){clearTimeout(to);throw e;}
 clearTimeout(to);
 if(!res.ok){try{setStatus(res.status===401||res.status===403?"Gemini key rejected — Paradee voice taking over.":res.status===429?"Gemini busy (429) — Paradee voice taking over.":"Gemini TTS declined — Paradee voice taking over.");}catch(e){}throw new Error("Gemini TTS HTTP "+res.status);}
 var j=await res.json(),parts=(((j.candidates||[])[0]||{}).content||{}).parts||[];
 for(var i=0;i<parts.length;i++){var d=parts[i].inlineData||parts[i].inline_data;if(!d||!d.data)continue;
  var bytes=b64ToBytes(d.data);if(!bytes||!bytes.length)continue;
  var rate=24000,m=String(d.mimeType||d.mime_type||"").match(/rate=(\d+)/);if(m)rate=parseInt(m[1],10)||24000;
  if(bytes.length>44&&bytes[0]===82&&bytes[1]===73&&bytes[2]===70&&bytes[3]===70){try{var dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);var wsr=dv.getUint32(24,true);if(wsr>0)rate=wsr;}catch(e){}bytes=bytes.subarray(44);}
  return wavFromPcm(bytes,rate);}
 throw new Error("Gemini TTS returned no audio");}
async function verifyKey(key){var ctrl=null;try{ctrl=new AbortController();}catch(e){}
 var to=setTimeout(function(){try{if(ctrl)ctrl.abort();}catch(e){}},20000);
 try{var o={method:"GET",headers:{"x-goog-api-key":key}};if(ctrl)o.signal=ctrl.signal;var res=await fetch(ENDPOINT+"/models",o);clearTimeout(to);return !!(res&&res.ok);}
 catch(e){clearTimeout(to);return false;}}
function playBlob(blob,persona){return new Promise(function(resolve){try{
 var prof={},C=window.__mascotBrainCore;
 if(C&&C.PERSONAS&&C.PERSONAS[persona])prof=C.PERSONAS[persona].voice||{};
 var a=new Audio(URL.createObjectURL(blob));
 if(prof.volume!=null)a.volume=Math.max(0,Math.min(1,prof.volume));
 if(prof.rate)a.playbackRate=Math.max(.5,Math.min(2,prof.rate));
 var done=false;function fin(ok){if(done)return;done=true;try{URL.revokeObjectURL(a.src);}catch(e){}resolve(ok);}
 a.onended=function(){fin(true);};a.onerror=function(){fin(false);};
 var pr=a.play();if(pr&&pr.catch)pr.catch(function(){fin(false);});
 setTimeout(function(){fin(true);},30000);}catch(e){resolve(false);}});}
function install(){var C=window.__mascotBrainCore;
 if(!C||!C.S||!C.S.voiceEngine||typeof C.S.voiceEngine.speak!=="function")return false;
 if(C.S.voiceEngine.__geminiWrapped)return true;
 var orig=C.S.voiceEngine.speak.bind(C.S.voiceEngine);
 C.S.voiceEngine.speak=async function(text,opts){opts=opts||{};
  var gv=pickGeminiVoice(opts.persona);
  if(!gv||!storedKey())return orig(text,opts);
  try{var blob=await synth(text,gv);
   if(opts.test)return blob.size>44;
   return await playBlob(blob,opts.persona);}catch(e){return orig(text,opts);}};
 C.S.voiceEngine.__geminiWrapped=true;return true;}
function initGeminiUI(){install();
 var sel=$("brainGeminiVoiceSel");
 if(sel){var cur=selectedVoice();if(cur!=="__off"&&cur!=="auto"&&VOICES.indexOf(cur)<0)cur="__off";sel.value=cur;
  sel.addEventListener("change",function(){lsSet(LS_VOICE,sel.value);
   if(sel.value==="__off")setStatus("Gemini voice off — Paradee/browser tiers.");
   else if(storedKey())setStatus("Gemini voice: "+sel.value+" (key saved on this device).");
   else setStatus("Gemini voice selected, but no key saved yet — paste a key and press Save Gemini key.");});}
 var save=$("brainGeminiSaveBtn");
 if(save)save.addEventListener("click",async function(){var inp=$("brainGeminiKeyEl"),key=inp?inp.value.trim():"";
  if(!key){setStatus("Paste a Gemini API key first (? links to Google AI Studio).");return;}if(/\s/.test(key)){setStatus("Paste a valid API key (no spaces).");return;}
  save.disabled=true;setStatus("Verifying Gemini key with Google…");
  try{var ok=await verifyKey(key);
   if(ok){lsSet(LS_KEY,key);if(inp)inp.value="";setStatus("Gemini key verified and saved on this device only.");}
   else setStatus("Gemini key not verified (Google did not accept it) — nothing stored.");}
  catch(e){setStatus("Gemini verification failed — nothing stored.");}
  save.disabled=false;});}
if(document.readyState!=="loading")initGeminiUI();else document.addEventListener("DOMContentLoaded",initGeminiUI);
window.__mascotBrainGemini={voices:VOICES,endpoint:ENDPOINT,model:MODEL,verifyKey:verifyKey,synth:synth,
 wavFromPcm:wavFromPcm,pickGeminiVoice:pickGeminiVoice,storedKey:storedKey,selectedVoice:selectedVoice,install:install};
})();
