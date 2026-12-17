/* GitHub Pages only: the Perchance ai-text and kv plugins don't exist here, so the library runs
   its built-in offline canned dialogue. Show a gentle note that points to the perchance.org page.
   Does nothing on perchance.org (or anywhere else), so Perchance behavior is unchanged. */
(function () {
  "use strict";
  if (location.hostname !== "youmakesi.github.io") return;
  if (location.pathname.indexOf("/brain-library") !== 0) return;
  if (window.BRAIN_LIBRARY_BASE) return; /* loaded from Perchance, base is set */

  var PERCHANCE_URL = "https://perchance.org/brain-library";
  var NOTE = "AI chat isn't active on the GitHub version, so dialogue uses the offline canned replies. For free AI chat, open Brain Library on Perchance.";
  var ctn = document.getElementById("mascotBrainCtn");
  if (!ctn || document.getElementById("ghAiNote")) return;

  var css = document.createElement("style");
  css.id = "ghNoteCss";
  css.textContent =
    "#ghAiNote{margin:0 0 10px;padding:8px 12px;border:2px solid #6f6a5e;border-radius:6px;font-size:13px;line-height:1.5;text-align:center;box-sizing:border-box}" +
    "#ghAiNote a{text-decoration:underline}";
  document.head.appendChild(css);

  var note = document.createElement("p");
  note.id = "ghAiNote";
  note.appendChild(document.createTextNode(NOTE + " "));
  var a = document.createElement("a");
  a.href = PERCHANCE_URL; a.target = "_blank"; a.rel = "noopener noreferrer";
  a.textContent = "perchance.org/brain-library";
  note.appendChild(a);
  ctn.insertBefore(note, ctn.firstChild);
})();
