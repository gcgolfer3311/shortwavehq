// Optional online backup for My Shack Log and the AM DX log.
// The log is encrypted here with the listener's private code before it is sent.
// The server gets a hash of the code and scrambled text, never the code itself.
(function () {
  if (window.LogSync) return;
  var API = "/.netlify/functions/shacklog", CFG = "swsync", BASE = "swsyncbase";
  var KEYS = { sw: "swlog", am: "swhq_amlog_v1" }, ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  var msg = "", bad = false, busy = null, timer = 0, askDel = 0;

  function rd(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function wr(k, v) { try { var s = JSON.stringify(v); localStorage.setItem(k, s); return localStorage.getItem(k) === s; } catch (e) { return false; } }
  function rm(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  function cfg() { var c = rd(CFG, null); return c && c.code ? c : null; }
  function fmt(c) { return c.replace(/(.{4})(?=.)/g, "$1-"); }
  function norm(s) { s = String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); return s.length === 16 && s.split("").every(function (c) { return ABC.indexOf(c) >= 0; }) ? s : ""; }
  function newCode() { var o = "", a = new Uint8Array(1); while (o.length < 16) { crypto.getRandomValues(a); if (a[0] < 248) o += ABC[a[0] % 31]; } return o; }
  function local() { var o = {}; for (var k in KEYS) { var v = rd(KEYS[k], []); o[k] = (Array.isArray(v) ? v : []).filter(Boolean).map(function (x) { return JSON.stringify(x); }); } return o; }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function count(o) { return o.sw.length + o.am.length; }

  // Three-way merge. Something in the last synced copy but missing from one side was
  // deleted (or edited) there, so it goes. Everything else from both sides stays.
  function merge(base, loc, rem) {
    var out = {};
    for (var k in KEYS) {
      var B = {}, L = {}, R = {}, seen = {}, all = [];
      base[k].forEach(function (x) { B[x] = 1; }); loc[k].forEach(function (x) { L[x] = 1; }); rem[k].forEach(function (x) { R[x] = 1; });
      loc[k].concat(rem[k]).forEach(function (x) { if (seen[x]) return; seen[x] = 1; if (B[x] && !(L[x] && R[x])) return; all.push(x); });
      var when = function (s) { var e = JSON.parse(s); return String(e.date || e.utc || "").replace("T", " "); };
      out[k] = all.map(function (x, i) { return [when(x), i, x]; }).sort(function (a, b) { return a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : a[1] - b[1]; }).map(function (x) { return x[2]; });
    }
    return out;
  }

  function sha(t) { return crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); }
  function b64(u) { var s = ""; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }
  function un64(t) { var s = atob(t), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  async function keys(code) {
    var h = new Uint8Array(await sha("swhq-log-id:" + code)), id = "";
    h.forEach(function (b) { id += (b < 16 ? "0" : "") + b.toString(16); });
    return { id: id, key: await crypto.subtle.importKey("raw", await sha("swhq-log-key:" + code), "AES-GCM", false, ["encrypt", "decrypt"]) };
  }
  async function seal(K, o) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, K.key, new TextEncoder().encode(JSON.stringify(o))));
    var u = new Uint8Array(12 + c.length); u.set(iv); u.set(c, 12); return b64(u);
  }
  async function open(K, t) {
    var u = un64(t), o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u.subarray(0, 12) }, K.key, u.subarray(12))));
    return { sw: Array.isArray(o.sw) ? o.sw : [], am: Array.isArray(o.am) ? o.am : [] };
  }
  async function call(b) {
    var r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b), cache: "no-store" });
    var j = null; try { j = await r.json(); } catch (e) {}
    if (r.status === 409) return { conflict: true };
    if (r.status === 413 || (j && j.error === "too-big")) throw new Error("big");
    if (!r.ok || !j || !j.ok) throw new Error("net");
    return j;
  }

  // mode: "new" creates a copy, "join" needs an existing one, "" is a normal sync.
  async function run(code, mode) {
    var K = await keys(code), base = mode ? { sw: [], am: [] } : rd(BASE, { sw: [], am: [] });
    for (var t = 0; t < 4; t++) {
      var g = await call({ op: "get", id: K.id });
      if (!g.found && mode === "join") throw new Error("none");
      if (!g.found && !mode) throw new Error("gone");
      var rem = g.found ? await open(K, g.data) : { sw: [], am: [] };
      var loc = local(), m = merge(base, loc, rem);
      if (!same(m, loc)) for (var k in KEYS) if (!wr(KEYS[k], m[k].map(function (x) { return JSON.parse(x); }))) throw new Error("local");
      if (!g.found || !same(m, rem)) {
        var data = await seal(K, m);
        if (data.length > 700000) throw new Error("big");
        var p = await call({ op: "put", id: K.id, data: data, etag: g.etag || "" });
        if (p.conflict) continue;
      }
      if (!wr(BASE, m) || !wr(CFG, { code: code, at: Date.now() })) throw new Error("local");
      if (!same(m, loc)) window.dispatchEvent(new Event("swlogsync"));
      return m;
    }
    throw new Error("net");
  }
  var WHY = {
    none: "No saved log found for that code. Check each letter and try again.",
    gone: "The online copy was removed, probably from another device. Your log is still on this one.",
    local: "Your browser is blocking storage for this site. Try a normal (not private) window.",
    big: "Your log is too big to save online. Export it to keep a copy.",
    net: "Couldn't reach the server. Your log is still safe in this browser. We'll try again."
  };
  function go(code, mode, done) {
    if (busy) return busy;
    msg = "Saving\u2026"; bad = false; draw();
    busy = run(code, mode).then(function (m) { msg = done ? done(m) : ""; }, function (e) {
      bad = true; msg = WHY[e.message] || (e.name === "OperationError" ? "That code doesn't open this log." : WHY.net);
      if (e.message === "gone") { rm(CFG); rm(BASE); }
      else if (mode && !cfg()) { msg = msg.replace(" We'll try again.", " Please try again."); }
    }).then(function () { busy = null; draw(); if (!bad) check(1500); });
    return busy;
  }
  function dirty() { return !same(local(), rd(BASE, null)); }
  function check(ms) { clearTimeout(timer); timer = setTimeout(function () { var c = cfg(); if (c && !busy && dirty()) go(c.code, ""); }, ms); }

  function draw() {
    var el = document.getElementById("logsync"); if (!el) return;
    var c = cfg(), n = count(local()), typed = (document.getElementById("ls-in") || {}).value || el.getAttribute("data-code") || "";
    var B = "border-radius:6px;padding:11px 15px;font:600 .82rem 'IBM Plex Mono',monospace;cursor:pointer;", G = B + "background:#1f7a47;color:#fff;border:1px solid #1f7a47", O = B + "background:transparent;color:#ece6dc;border:1px solid #5a6a80";
    var h = "<div style=\"background:#10261d;border:1px solid #2f6b3f;border-radius:8px;padding:1rem 1.1rem;margin:0 0 1.2rem;color:#ece6dc;font-size:.95rem;line-height:1.6\">";
    if (!window.crypto || !crypto.subtle || !window.TextEncoder) h += "<strong>This browser can't save your log online.</strong> Use Export CSV to keep a copy.";
    else if (c) {
      h += "<strong style=\"font-size:1.08rem\">Your log is saved online</strong><br>" + n + (n === 1 ? " entry" : " entries") + (c.at ? ", last saved " + new Date(c.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "") + ". New entries save by themselves."
        + "<div style=\"margin:.7rem 0 .3rem\">Your private code:</div><div id=\"ls-code\" style=\"font:600 1.15rem 'IBM Plex Mono',monospace;color:#ffd27a;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all\">" + fmt(c.code) + "</div>"
        + "<p style=\"margin:.5rem 0 .8rem\"><strong>Keep this code.</strong> It's the only way to open your log on another device, and we can't look it up for you. Anyone who has it can see and change your log.</p>"
        + "<div style=\"display:flex;flex-wrap:wrap;gap:8px\"><a id=\"ls-mail\" style=\"" + G + ";text-decoration:none\" href=\"mailto:?subject=" + encodeURIComponent("My ShortwaveHQ log code") + "&body=" + encodeURIComponent("My log code: " + fmt(c.code) + "\n\nOpen my log on any device:\n" + location.origin + "/?page=log#log=" + c.code) + "\">Email it to myself</a>"
        + "<button type=\"button\" data-ls=\"copy\" style=\"" + O + "\">Copy code</button><button type=\"button\" data-ls=\"now\" style=\"" + O + "\">Save now</button><button type=\"button\" data-ls=\"off\" style=\"" + O + "\">Disconnect this device</button><button type=\"button\" data-ls=\"del\" style=\"" + O + "\">" + (askDel ? "Tap again to delete the online copy" : "Delete online copy") + "</button></div>";
    } else {
      h += "<strong style=\"font-size:1.08rem\">Keep your log for good</strong><br>Right now your log lives only in this browser. Save it online for free and you can open it on any phone or computer. No account and no email needed. It's locked with a private code before it leaves your device, so not even we can read it."
        + "<div style=\"display:flex;flex-wrap:wrap;gap:8px;margin:.8rem 0\"><button type=\"button\" data-ls=\"new\" style=\"" + G + "\">Save my log online</button></div>"
        + "<label for=\"ls-in\">Already have a code?</label><div style=\"display:flex;flex-wrap:wrap;gap:8px;margin:.35rem 0 0\"><input id=\"ls-in\" value=\"" + esc(typed) + "\" placeholder=\"XXXX-XXXX-XXXX-XXXX\" autocomplete=\"off\" autocapitalize=\"characters\" spellcheck=\"false\" style=\"flex:1 1 210px;min-width:0;background:#0a0b0e;color:#fff;border:1px solid #5a6a80;border-radius:6px;padding:11px 12px;font:1rem 'IBM Plex Mono',monospace\"><button type=\"button\" data-ls=\"join\" style=\"" + O + "\">Open my log</button></div>";
    }
    el.innerHTML = h + "<div role=\"status\" style=\"margin-top:.6rem;min-height:1.3em;color:" + (bad ? "#ff9d90" : "#66d98f") + "\">" + esc(msg) + "</div></div>";
  }

  document.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest("[data-ls]");
    if (!b) { if (cfg()) check(1500); return; }
    var a = b.getAttribute("data-ls"), c = cfg();
    if (a !== "del") askDel = 0;
    if (busy) return;
    if (a === "new") go(newCode(), "new", function () { return "Saved. Now copy your code or email it to yourself."; });
    else if (a === "join") {
      var code = norm(document.getElementById("ls-in").value);
      if (!code) { bad = true; msg = "That doesn't look like a log code. It has 16 letters and numbers."; draw(); return; }
      go(code, "join", function (m) { return "Your log is open on this device: " + count(m) + (count(m) === 1 ? " entry." : " entries."); });
    }
    else if (!c) draw();
    else if (a === "now") go(c.code, "", function () { return "Saved."; });
    else if (a === "copy") {
      var ok = function () { bad = false; msg = "Code copied. Paste it somewhere safe."; draw(); }, no = function () { bad = true; msg = "Couldn't copy. Press and hold the code to copy it."; draw(); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(fmt(c.code)).then(ok, no); else no();
    }
    else if (a === "off") { rm(CFG); rm(BASE); bad = false; msg = "Disconnected. Your entries are still in this browser, and the online copy still opens with " + fmt(c.code) + "."; draw(); }
    else if (a === "del") {
      if (!askDel) { askDel = 1; draw(); setTimeout(function () { if (askDel) { askDel = 0; draw(); } }, 5000); return; }
      askDel = 0; busy = keys(c.code).then(function (K) { return call({ op: "del", id: K.id }); }).then(function () { rm(CFG); rm(BASE); bad = false; msg = "Online copy deleted. Your entries are still in this browser."; }, function () { bad = true; msg = "Couldn't reach the server, so nothing was deleted. Please try again."; }).then(function () { busy = null; draw(); });
    }
  });
  document.addEventListener("visibilitychange", function () { var c = cfg(); if (!c || busy) return; if (dirty()) go(c.code, ""); else if (!document.hidden) fresh(); });
  window.addEventListener("online", function () { check(500); });
  function fresh() { var c = cfg(); if (c && !busy && (dirty() || Date.now() - (c.at || 0) > (document.getElementById("logsync") ? 60000 : 900000))) go(c.code, ""); }

  window.LogSync = { draw: draw, merge: merge };
  var m = /[#&]log=([A-Za-z0-9-]+)/.exec(location.hash), el0 = document.getElementById("logsync");
  if (m && el0) {
    var hc = norm(m[1]), cur = cfg();
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    if (hc && !(cur && cur.code === hc)) {
      if (cur) { bad = true; msg = "This device already has a different log connected. Disconnect it first if you want to open the one from your link."; }
      else { el0.setAttribute("data-code", fmt(hc)); msg = "Your code is filled in. Tap Open my log."; }
    }
  }
  draw(); fresh();
})();
