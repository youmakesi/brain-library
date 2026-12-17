/* Brain Library boot: host gate, then styles, markup partials and scripts in the original order.
   Used by both the GitHub Pages index.html and the one-line Perchance loader. */
(function () {
  "use strict";
  var VERSION = "20261217a";
  var PAGES_HOST = "youmakesi.github.io";
  var PAGES_PREFIX = "/brain-library/";
  var PAGES_URL = "https://youmakesi.github.io/brain-library/";
  var SLUG = "brain-library";
  var PERCHANCE_HOST = /^([a-z0-9-]+\.)?perchance\.org$/;
  var STYLES = [
    "src/mascot-brain/brain.css",
    "src/css/badge.css"
  ];
  /* markup partials, concatenated in order = the original HTML panel markup without the footer */
  var PARTIALS = [
    "src/partials/app.html"
  ];
  /* classic scripts sharing window globals; load order matters */
  var SCRIPTS = [
    "src/js/embed.js",
    "src/mascot-brain/core.js",
    "src/mascot-brain/ui.js",
    "src/mascot-brain/voice.js",
    "src/mascot-brain/gemini-voice.js",
    "src/js/github-mode.js"
  ];

  function hostOf(x) { try { return new URL(x).hostname; } catch (e) { return ""; } }

  /* Host gate. Allowed: (1) the Pages site, youmakesi.github.io under /brain-library/;
     (2) the official Perchance generator "brain-library" (iframe at https://<publicId>.perchance.org/brain-library).
     Anything else fails closed. */
  function checkHost() {
    var h = location.hostname, p = location.pathname;
    var info = { host: h, path: p, referrerHost: "", generatorName: "" };
    try { info.referrerHost = document.referrer ? hostOf(document.referrer) : ""; } catch (e) {}
    try { if (typeof generatorName !== "undefined") info.generatorName = String(generatorName); } catch (e3) {}
    var ok = false, where = "";
    if (h === PAGES_HOST) {
      ok = (p === PAGES_PREFIX.slice(0, -1) || p.indexOf(PAGES_PREFIX) === 0);
      where = "pages";
    } else if (PERCHANCE_HOST.test(h)) {
      var slug = p.replace(/^\/+/, "").split("/")[0];
      ok = (slug === SLUG);
      if (ok && info.generatorName && info.generatorName !== SLUG) ok = false;
      if (ok && info.referrerHost && !PERCHANCE_HOST.test(info.referrerHost)) ok = false;
      if (ok && location.ancestorOrigins && location.ancestorOrigins.length) {
        var top = location.ancestorOrigins.item ? location.ancestorOrigins.item(location.ancestorOrigins.length - 1) : "";
        if (top && !PERCHANCE_HOST.test(hostOf(top))) ok = false;
      }
      where = "perchance";
    }
    return { ok: ok, where: where, info: info };
  }

  var gate = checkHost();
  if (!gate.ok) {
    try { console.info("Brain Library: host not allowed", gate.info); } catch (e) {}
    try {
      var m = document.createElement("p");
      m.textContent = "This page is not available here.";
      m.style.cssText = "font:13px sans-serif;color:#888;text-align:center;margin:40px 16px";
      (document.body || document.documentElement).appendChild(m);
    } catch (e2) {}
    return;
  }

  var BASE = (gate.where === "pages") ? "" : PAGES_URL;
  window.BRAIN_LIBRARY_BASE = BASE;
  window.BRAIN_LIBRARY_HOST = gate.where;
  window.BRAIN_LIBRARY_VERSION = VERSION;
  function u(p) { return BASE + p + "?v=" + VERSION; }

  if (!document.querySelector('meta[name="viewport"]')) {
    var vm = document.createElement("meta");
    vm.name = "viewport"; vm.content = "width=device-width, initial-scale=1";
    document.head.appendChild(vm);
  }

  function getText(p) {
    return fetch(u(p)).then(function (r) { if (!r.ok) throw new Error(p + " " + r.status); return r.text(); });
  }
  /* rewrite only relative src/ paths; external URLs stay unchanged */
  function rebase(html) {
    return BASE ? html.replace(/(\s(?:src|href)=")src\//g, "$1" + BASE + "src/") : html;
  }
  function loadCss(p) {
    return new Promise(function (res) {
      var l = document.createElement("link");
      l.rel = "stylesheet"; l.href = u(p);
      l.onload = l.onerror = function () { res(); };
      document.head.appendChild(l);
    });
  }
  function loadJs(p) {
    return new Promise(function (res) {
      var s = document.createElement("script");
      s.src = u(p); s.async = false; s.charset = "utf-8";
      s.onload = function () { res(); };
      s.onerror = function () { try { console.error("Brain Library: failed to load " + p); } catch (e) {} res(); };
      document.body.appendChild(s);
    });
  }

  /* keep the page invisible until the last script ran so the unscripted UI never flashes;
     a timeout always reveals it */
  var hide = document.createElement("style");
  hide.id = "bootHide";
  hide.textContent = "body>*:not(script):not(link):not(style){opacity:0!important}";
  document.head.appendChild(hide);
  function reveal() { try { if (hide.parentNode) hide.parentNode.removeChild(hide); } catch (e) {} }
  var revealTimer = setTimeout(reveal, 20000);

  SCRIPTS.forEach(function (p) {
    try {
      var l = document.createElement("link");
      l.rel = "preload"; l.as = "script"; l.href = u(p);
      document.head.appendChild(l);
    } catch (e) {}
  });

  /* On Perchance the footer and the GitHub badge live in the generator's own HTML panel.
     The panel markup is parsed after this script tag, so it sits above the injected app; move it
     below the app in its original order: footer, GitHub badge. */
  var ON_PERCHANCE = (gate.where === "perchance");
  function placePanelFooter() {
    try {
      var body = document.body;
      var foot = document.querySelector("body > footer");
      var gb = document.getElementById("ghBadge");
      var seq = [];
      if (foot) {
        var prev = foot.previousElementSibling;
        if (prev && prev.tagName === "BR") seq.push(prev);
        seq.push(foot);
        var n = foot.nextElementSibling;
        if (n && n.tagName === "BR") seq.push(n);
      }
      if (gb && gb.parentNode === body) seq.push(gb);
      if (!seq.length) return;
      var tail = Array.prototype.slice.call(body.children, body.children.length - seq.length);
      if (seq.every(function (el, i) { return tail[i] === el; })) return;
      seq.forEach(function (el) { body.appendChild(el); });
    } catch (e) {}
  }

  var partsP = Promise.all(PARTIALS.map(getText));
  Promise.all(STYLES.map(loadCss)).then(function () { return partsP; }).then(function (parts) {
    document.body.insertAdjacentHTML("beforeend", rebase(parts.join("")));
    /* async=false scripts download in parallel but execute in list order */
    return Promise.all(SCRIPTS.map(loadJs));
  }).then(function () {
    if (!ON_PERCHANCE) return;
    placePanelFooter();
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", placePanelFooter);
    window.addEventListener("load", placePanelFooter);
  }).catch(function (e) { try { console.error("Brain Library boot failed", e); } catch (e2) {} }).then(function () {
    clearTimeout(revealTimer);
    try { requestAnimationFrame(function () { requestAnimationFrame(reveal); }); } catch (e) { reveal(); }
  });
})();
