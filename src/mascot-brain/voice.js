/* MASCOT BRAIN 3/3 (voice engine) — Paradee neural TTS, local. On Sinfinite reuses the host's own ensureParadee/sayWithVoice/playChatUrl (lip-sync analyser routing); elsewhere loads its own engine. */
(function(){var C=window.__mascotBrainCore;if(!C)return;var S=C.S;
var PU="https://user.uploads.dev/file/91f283a1bf1d6e318062d04ca4ef3cc6.js";
var tts=null,loading=null,currentAudio=null,seq=0,state="idle";
function hostParadee(){return typeof window.ensureParadee==="function"||typeof window.sayWithVoice==="function";}
function ensure(){if(hostParadee()&&typeof window.ensureParadee==="function")return window.ensureParadee();
 if(tts)return Promise.resolve(tts);
 if(!loading){state="loading";loading=(async function(){var m=await import(PU);tts=await m.createParadee({voice:"heart"});state="ready";return tts;})().catch(function(e){state="failed";loading=null;throw e;});}
 return loading;}
function stop(){seq++;try{if(currentAudio){currentAudio.pause();currentAudio=null;}}catch(e){}try{window.speechSynthesis.cancel();}catch(e){}}
function profN(pn,key,lo,hi,d){var p=(C.PERSONAS[pn]&&C.PERSONAS[pn].voice)||{};var v=parseFloat(p[key]);return isFinite(v)?Math.min(hi,Math.max(lo,v)):d;}
async function speak(text,opts){opts=opts||{};var my=++seq,voice=opts.voice||"heart",blob=null;
 if(typeof window.sayWithVoice==="function"){blob=await window.sayWithVoice(text,voice);}
 else{var t=await ensure();blob=await t.say(text,{voice:voice});}
 if(my!==seq)return false;
 if(opts.test)return !!(blob&&blob.size>1000);
 var url=URL.createObjectURL(blob);
 if(typeof window.playChatUrl==="function"){var res=await window.playChatUrl(url);try{URL.revokeObjectURL(url);}catch(e){}return !!(res&&res.ok!==false);}
 var a=new Audio(url);a.volume=profN(opts.persona,"volume",.1,1,1);try{a.playbackRate=profN(opts.persona,"rate",.85,1.15,1);}catch(e){}
 if(currentAudio){try{currentAudio.pause();}catch(e){}}
 currentAudio=a;a.onended=function(){try{URL.revokeObjectURL(url);}catch(e){}if(currentAudio===a)currentAudio=null;};
 await a.play();return true;}
function preload(){var sv=S.brain.spokenVoice;if(sv==="__silent"||sv==="__browser")return;ensure().then(function(){state="ready";}).catch(function(){});}
S.voiceEngine={speak:speak,stop:stop,preload:preload,
 preloadState:function(){return hostParadee()?"host paradee (Sinfinite)":state;},
 status:function(){return {state:hostParadee()?"host paradee (Sinfinite)":state,hostParadee:hostParadee(),hostSayWithVoice:typeof window.sayWithVoice==="function",hostPlayChatUrl:typeof window.playChatUrl==="function"};}};
window.__mascotBrainVoice={ensure:ensure,speak:speak,stop:stop,preload:preload};
if(document.readyState!=="loading")setTimeout(preload,1500);else document.addEventListener("DOMContentLoaded",function(){setTimeout(preload,1500);});
})();

function mbRenderOutput(){try{var mb=window.MascotBrain,e=document.getElementById("brainOutputEl");if(!mb||!e)return;var p=mb.getPersona();e.textContent="Active brain tape: "+p+"\n"+mb.offlineReply(p,"")+"\n"+mb.detectHost().mode+" mode \u00b7 "+mb.detectHost().catalog.length+" brain tapes in the library\nPress randomize to play a random brain tape, or pick a cassette below.";}catch(err){}}
window.__mbRenderOutput=mbRenderOutput;mbRenderOutput();
