/* Brain Library: hides the links row when the page is framed inside the AI Tape Deck floating window.
   Moved out of the panel markup because scripts injected as partial HTML do not run. */
try{var a=(window.location.ancestors&&window.location.ancestors.length)||0;if(a>1||/ai-tape-deck/.test(document.referrer||"")){document.getElementById("brainLinksRowEl").hidden=true;document.documentElement.classList.add("mb-embedded");}}catch(e){}
