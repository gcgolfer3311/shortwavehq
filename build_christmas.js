// /christmas/ : Christmas Eve on shortwave (NDR "Gruss an Bord" + SAQ Grimeton).
// One page, one homepage banner, one calendar file. Update EV each December.
module.exports = function (api) {
  var esc = api.esc, SITE = api.SITE, fs = require("fs"), path = require("path");
  var EV = {
    year: 2026,
    early: Date.UTC(2026, 11, 24, 18, 0),   // start time in NDR's Dec 1 press release and EIBI
    start: Date.UTC(2026, 11, 24, 19, 0),   // HFCC B26 (22-dec-2026) + NDR frequency page via Boote/Yacht
    end: Date.UTC(2026, 11, 24, 22, 0),
    saqTune: Date.UTC(2026, 11, 24, 7, 30),
    saqMsg: Date.UTC(2026, 11, 24, 8, 0),
    saqEnd: Date.UTC(2026, 11, 24, 8, 30)
  };
  var STN = "NDR Gru\u00df an Bord";
  var FQ = [
    [15770, "Northwest Atlantic", "The first one to try from eastern North America.", "#ff6b5e"],
    [6040, "Northeast Atlantic", "Worth a try in Britain, Ireland and western Europe.", "#ffd27a"],
    [13830, "South Atlantic", "The one for South America.", "#66d98f"],
    [11650, "Atlantic, Indian Ocean and South Africa", "The one for southern and western Africa.", "#6fb7ff"],
    [9490, "Indian Ocean", "The one for South Asia and East Africa.", "#ff9ed2"],
    [6080, "Europe", "The first one to try across Europe.", "#ffb14a"]
  ];
  var ZONES = [["Los Angeles", "America/Los_Angeles"], ["Phoenix and Denver", "America/Denver"], ["Chicago", "America/Chicago"], ["New York", "America/New_York"],
    ["S\u00e3o Paulo", "America/Sao_Paulo"], ["London", "Europe/London"], ["Berlin", "Europe/Berlin"], ["Johannesburg", "Africa/Johannesburg"],
    ["New Delhi", "Asia/Kolkata"], ["Tokyo", "Asia/Tokyo"], ["Sydney", "Australia/Sydney"]];
  function lt(ms, tz) { return new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short", hour: "numeric", minute: "2-digit" }).format(new Date(ms)); }
  function t1(ms, tz) { return new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(new Date(ms)); }

  var live = Date.now() < EV.end;

  // Homepage / Tonight banner. The markup is hidden until its script confirms the
  // broadcast is still ahead, so a cached copy can never show it late.
  var banner = "<a id=\"xmas-bar\" href=\"/christmas/\" style=\"display:none;align-items:center;justify-content:center;gap:.4rem .8rem;flex-wrap:wrap;background:#0d3324;border-bottom:2px solid #ffd27a;color:#fff;text-decoration:none;padding:11px 16px;font-family:'IBM Plex Mono',monospace;font-size:.8rem;line-height:1.45;text-align:center\">"
    + "<span aria-hidden=\"true\" style=\"display:inline-flex;gap:6px\">" + FQ.map(function (f) { return "<i style=\"width:9px;height:12px;border-radius:50% 50% 50% 50%/40% 40% 60% 60%;background:" + f[3] + ";display:block\"></i>"; }).join("") + "</span>"
    + "<span><b>Christmas Eve on shortwave:</b> Germany's greeting to ships at sea, <span id=\"xmas-when\">Thursday, December 24 from 1900 UTC</span></span><span style=\"color:#ffd27a;text-decoration:underline;font-weight:600\">See the six frequencies</span></a>"
    + "<script>(function(){var b=document.getElementById('xmas-bar'),n=Date.now();if(!b||n>=" + EV.end + ")return;b.style.display='flex';var w=document.getElementById('xmas-when');try{var d=new Date(" + EV.start + ");w.textContent=n>=" + EV.start + "?'and the broadcast window is open now':d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})+' from '+d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+' your time';}catch(e){}})();</script>";

  function build() {
    var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ShortwaveHQ//Christmas Eve//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
      "UID:gruss-an-bord-2026@hqshortwaveradio.com", "DTSTAMP:20261222T000000Z", "SEQUENCE:1", "DTSTART:20261224T190000Z", "DTEND:20261224T220000Z",
      "SUMMARY:Gru\u00df an Bord on shortwave (NDR)", "LOCATION:15770 6040 13830 11650 9490 6080 kHz",
      "DESCRIPTION:Germany's Christmas Eve greeting to ships at sea.", "  Guide: " + SITE + "/christmas/", "URL:" + SITE + "/christmas/",
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Gru\u00df an Bord starts in 15 minutes", "TRIGGER:-PT15M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n") + "\r\n";
    api.write("christmas/gruss-an-bord.ics", ics);
    var gcal = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent("Gru\u00df an Bord on shortwave (NDR)") + "&dates=20261224T190000Z/20261224T220000Z&location=" + encodeURIComponent("15770, 6040, 13830, 11650, 9490, 6080 kHz") + "&details=" + encodeURIComponent("Guide: " + SITE + "/christmas/");

    var css = "<style>"
      + ".xh{position:relative;overflow:hidden;border-radius:14px;background:linear-gradient(#07101f 0,#0c1f3a 52%,#16385a 74%,#08213a 74.2%,#08213a 100%);margin:0 0 1.4rem;color:#fff;isolation:isolate}"
      + ".xh canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1}"
      + ".xh .sea{display:block;width:100%;height:auto;margin-top:-1rem}"
      + ".xt{position:relative;z-index:2;text-align:center;padding:2rem 1.1rem 0}"
      + ".xt h1{font-size:clamp(1.9rem,6.4vw,3.3rem);line-height:1.05;margin:0 0 .7rem;color:#fff;text-wrap:balance}"
      + ".xt .xl{max-width:34rem;margin:0 auto 1.1rem;font-size:1.02rem;color:#dbe6f3}"
      + ".xc{display:flex;justify-content:center;gap:.5rem;margin:.2rem 0 .5rem}"
      + ".xc div{min-width:66px;background:rgba(4,10,20,.62);border:1px solid rgba(255,210,122,.45);border-radius:8px;padding:.5rem .3rem .4rem}"
      + ".xc b{display:block;font:600 1.6rem/1.1 'IBM Plex Mono',monospace;color:#ffd27a;font-variant-numeric:tabular-nums}.xc span{font-size:.74rem;color:#dbe6f3}"
      + ".xs{font-size:.95rem;color:#fff;margin:0 auto .6rem;max-width:34rem}.xs strong{color:#ffd27a}"
      + ".bul{position:relative;z-index:4;display:flex;justify-content:space-between;max-width:720px;margin:0 auto;padding:.6rem .8rem 1.2rem;gap:2px}"
      + ".bul:before{content:'';position:absolute;left:0;right:0;top:.45rem;height:22px;border-bottom:2px solid #2f6b3f;border-radius:0 0 50% 50%/0 0 100% 100%}"
      + ".bul a{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;flex:1;min-width:0;padding-top:16px;color:#fff;text-decoration:none;font:600 .8rem 'IBM Plex Mono',monospace}"
      + ".bul i{display:block;width:20px;height:28px;border-radius:50% 50% 50% 50%/38% 38% 62% 62%;background:var(--c);box-shadow:0 0 16px 3px var(--c);animation:tw 3.6s ease-in-out infinite}"
      + ".bul a:nth-child(even) i{animation-delay:-1.8s}.bul a:hover span,.bul a:focus-visible span{text-decoration:underline}@keyframes tw{50%{opacity:.55;box-shadow:0 0 7px 0 var(--c)}}"
      + ".xr{display:flex;flex-wrap:wrap;gap:8px;margin:.6rem 0 .9rem}.xb{background:#181c22;color:#ece6dc;border:1px solid #3a4252;border-radius:22px;padding:10px 15px;font:600 .8rem 'IBM Plex Mono',monospace;cursor:pointer}"
      + ".xb[aria-pressed=true]{background:#ffd27a;border-color:#ffd27a;color:#0a0b0e}"
      + ".xg{display:grid;grid-template-columns:repeat(auto-fill,minmax(265px,1fr));gap:12px;margin:.8rem 0 1.2rem}"
      + ".xf{background:#181c22;border:1px solid #3a4252;border-radius:10px;padding:1rem;scroll-margin-top:12px;transition:border-color .2s,box-shadow .2s}"
      + ".xf.hit{border-color:var(--c);box-shadow:0 0 0 1px var(--c),0 0 22px -6px var(--c)}"
      + ".xf h3{display:flex;align-items:center;gap:9px;font:600 1.35rem 'IBM Plex Mono',monospace;margin:0 0 .35rem}.xf h3 i{width:13px;height:18px;border-radius:50% 50% 50% 50%/38% 38% 62% 62%;background:var(--c);flex:none}.xf h3 a{color:#fff;text-decoration:none}.xf h3 a:hover{text-decoration:underline}"
      + ".xf p{margin:0 0 .5rem;font-size:.92rem;line-height:1.5}.xf .swlg{margin:0;font-size:.8rem;padding:9px 13px}"
      + ".xo{background:#10261d;border:1px solid #2f6b3f;border-radius:10px;padding:1.1rem 1.1rem .9rem;margin:1rem 0 1.4rem}"
      + ".xm{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:.5rem 0}.xm input{flex:1 1 220px;min-width:0;background:#0a0b0e;color:#fff;border:1px solid #3a4252;border-radius:6px;padding:11px 12px;font:1rem 'IBM Plex Mono',monospace;text-transform:none}"
      + ".xm button,.xshare{background:#c0392b;color:#fff;border:0;border-radius:6px;padding:12px 16px;font:600 .82rem 'IBM Plex Mono',monospace;cursor:pointer}.xm button.o{background:transparent;border:1px solid #5a6a80}"
      + "#mo{font:600 1.05rem/1.7 'IBM Plex Mono',monospace;color:#ffd27a;word-spacing:.35em;overflow-wrap:anywhere;min-height:1.7em;margin:.3rem 0}"
      + ".tree{display:grid;grid-template-columns:minmax(170px,240px) 1fr;gap:1.2rem;align-items:center;margin:.6rem 0 1.4rem}.tree svg{width:100%;height:auto;display:block}"
      + ".tree label{display:flex;gap:11px;align-items:flex-start;padding:8px 0;font-size:.96rem;line-height:1.45;cursor:pointer}.tree input{width:21px;height:21px;margin:2px 0 0;flex:none;accent-color:#2f9e5b}"
      + ".orn{fill:#2b4b3b;transition:fill .3s}.orn.on{fill:var(--c);filter:drop-shadow(0 0 5px var(--c))}#star{fill:#4b5a45;transition:fill .3s}#star.on{fill:#ffd27a;filter:drop-shadow(0 0 9px #ffd27a)}"
      + ".xw{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:.6rem 0 1.2rem}.xw div{background:#181c22;border:1px solid #3a4252;border-radius:8px;padding:.7rem .8rem;font-size:.88rem}.xw b{display:block;font-family:Syne,sans-serif;font-size:1.02rem;color:#ffd27a}"
      + ".xz th{letter-spacing:0;text-transform:none;font-size:.78rem}.xz th,.xz td{white-space:normal!important}.crumbs{margin-bottom:.8rem}"
      + "#lamp{fill:#ffd27a;opacity:.25}#lamp.lit{opacity:1;filter:drop-shadow(0 0 14px #ffd27a)}#beam{opacity:0}#lamp.lit+#beam{opacity:.32}"
      + "button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #ffd27a;outline-offset:2px}"
      + "@media(max-width:560px){.tree{grid-template-columns:1fr}.tree svg{max-width:210px;margin:0 auto}.xc div{min-width:0;flex:1}.xt{padding-top:1.5rem}.bul a{font-size:.72rem}}"
      + "@media(prefers-reduced-motion:reduce){.bul i{animation:none}.xh canvas{display:none}}"
      + "</style>";

    var stars = ""; for (var i = 0, seed = 7; i < 34; i++) { seed = (seed * 73 + 41) % 997; var sx = seed % 900; seed = (seed * 73 + 41) % 997; stars += "<circle cx=\"" + sx + "\" cy=\"" + (seed % 120) + "\" r=\"" + (i % 5 ? 1 : 1.8) + "\"/>"; }
    var ship = "<svg class=\"sea\" viewBox=\"0 0 900 250\" role=\"img\" aria-label=\"A cargo ship at sea on Christmas Eve, lit with Christmas lights, its signal lamp ready to flash\">"
      + "<g fill=\"#fff\" opacity=\".8\">" + stars + "</g><path d=\"M770 28a30 30 0 1 0 26 45 24 24 0 0 1-26-45z\" fill=\"#ffeec4\"/>"
      + "<path d=\"M0 172Q150 162 300 172T600 172T900 172V250H0Z\" fill=\"#0b2740\"/>"
      + "<g><path d=\"M210 160H690L655 206H250Z\" fill=\"#8f2a20\"/><path d=\"M210 160H690L684 168H216Z\" fill=\"#fff\" opacity=\".85\"/>"
      + "<g><path d=\"M300 128h52v32h-52z\" fill=\"#2f6b3f\"/><path d=\"M354 128h52v32h-52z\" fill=\"#b5762a\"/><path d=\"M408 128h52v32h-52z\" fill=\"#315d8c\"/><path d=\"M462 128h52v32h-52z\" fill=\"#2f6b3f\"/><path d=\"M327 96h52v32h-52z\" fill=\"#315d8c\"/><path d=\"M381 96h52v32h-52z\" fill=\"#8f2a20\"/><path d=\"M435 96h52v32h-52z\" fill=\"#b5762a\"/></g>"
      + "<path d=\"M548 92h92v68h-92z\" fill=\"#e9e4d8\"/><path d=\"M536 74h112v18H536z\" fill=\"#f7f3ea\"/><path d=\"M604 44h22v30h-22z\" fill=\"#8f2a20\"/><path d=\"M604 50h22v7h-22z\" fill=\"#fff\"/>"
      + "<g fill=\"#ffd27a\"><path d=\"M544 78h14v10h-14zM564 78h14v10h-14zM584 78h14v10h-14zM628 78h14v10h-14zM560 104h13v13h-13zM586 104h13v13h-13zM612 104h13v13h-13zM560 130h13v13h-13zM586 130h13v13h-13zM612 130h13v13h-13z\"/></g>"
      + "<path d=\"M250 160V60M570 74V22\" stroke=\"#cfd8e3\" stroke-width=\"4\"/><path d=\"M222 158Q236 96 250 60Q400 116 570 22Q640 70 684 158\" fill=\"none\" stroke=\"#2f6b3f\" stroke-width=\"2\"/>"
      + [[236, 98], [262, 65], [310, 77], [360, 83], [410, 80], [460, 70], [510, 53], [552, 32], [606, 50], [646, 84], [670, 124]].map(function (p, n) { return "<circle cx=\"" + p[0] + "\" cy=\"" + p[1] + "\" r=\"5\" fill=\"" + FQ[n % 6][3] + "\"/>"; }).join("")
      + "<circle id=\"lamp\" cx=\"536\" cy=\"83\" r=\"9\"/><path id=\"beam\" d=\"M536 83L40 20V130Z\" fill=\"#ffd27a\"/></g>"
      + "<path d=\"M0 196Q75 184 150 196T300 196T450 196T600 196T750 196T900 196V250H0Z\" fill=\"#0e3350\"/><path d=\"M0 220Q75 210 150 220T300 220T450 220T600 220T750 220T900 220V250H0Z\" fill=\"#08213a\"/></svg>";

    var when = "Thursday, December 24, 2026", over = !live;
    // After the broadcast the page stays up as a record, worded in the past, until next year's times are out.
    var h = css + "<section class=\"xh\"><canvas id=\"snow\" aria-hidden=\"true\"></canvas><div class=\"xt\"><h1>Christmas Eve on shortwave</h1>"
      + "<p class=\"xl\">Once a year, a German radio station rents shortwave time to wish a merry Christmas to crews far out at sea. Anyone with a radio can listen in.</p>"
      + "<div class=\"xc\" id=\"xc\" hidden><div><b id=\"cd\">0</b><span id=\"cdl\">days</span></div><div><b id=\"ch\">0</b><span>hours</span></div><div><b id=\"cm\">0</b><span>minutes</span></div><div><b id=\"cs\">0</b><span>seconds</span></div></div>"
      + "<p class=\"xs\" id=\"xs\"><strong>Gru\u00df an Bord</strong> " + (over ? "was" : "is") + " on " + when + ", from 1900 UTC.</p></div>"
      + ship + "<nav class=\"bul\" aria-label=\"The six frequencies\">" + FQ.map(function (f) { return "<a href=\"#f" + f[0] + "\" style=\"--c:" + f[3] + "\"><i></i><span>" + f[0] + "</span></a>"; }).join("") + "</nav></section>";

    h += "<p class=\"lede\"><strong>NDR Gru\u00df an Bord</strong> (\u201cGreetings on Board\u201d) " + (over ? "aired" : "airs") + " on " + when + ", from 1900 to 2200 UTC, on six shortwave frequencies: 15770, 13830, 11650, 9490, 6080 and 6040 kHz. It is in German, it is sent in ordinary AM, and it has been a Christmas tradition since 1953.</p>"
      + (over ? "<p style=\"border-left:4px solid #ffd27a;background:#181c22;padding:.8rem 1rem\"><strong>The " + EV.year + " broadcast is over.</strong> Everything below is what was scheduled for " + EV.year + ". The next one is expected on Christmas Eve " + (EV.year + 1) + ", and times and frequencies can change, so check back in December.</p>" : "<p><a class=\"cta\" href=\"/christmas/gruss-an-bord.ics\" rel=\"nofollow\">Add to my calendar</a><a class=\"cta o\" href=\"" + esc(gcal) + "\" target=\"_blank\" rel=\"nofollow noopener\">Google Calendar</a></p>")
      + "<h2>" + (over ? "Which frequency went where?" : "Which frequency should I try?") + "</h2><p>Each one is aimed at a different sea. Pick where you are and the best ones to start with light up. Signals wander, so if one is quiet, try the rest.</p>"
      + "<div class=\"xr\" id=\"xr\" role=\"group\" aria-label=\"Where are you listening?\">" + [["na", "North America"], ["sa", "South America"], ["eu", "UK and Europe"], ["af", "Africa"], ["as", "Asia"], ["oc", "Australia and Pacific"]].map(function (r) { return "<button type=\"button\" class=\"xb\" data-r=\"" + r[0] + "\" aria-pressed=\"false\">" + r[1] + "</button>"; }).join("") + "</div><p id=\"xrt\" role=\"status\"></p>"
      + "<div class=\"xg\">" + FQ.map(function (f) { return "<div class=\"xf\" id=\"f" + f[0] + "\" style=\"--c:" + f[3] + "\"><h3><i></i><a href=\"/frequency/" + f[0] + "-khz/\">" + f[0] + " kHz</a></h3><p><strong>Aimed at:</strong> " + esc(f[1]) + "</p><p>" + esc(f[2]) + "</p>" + api.swLogBtn(f[0], STN, "German").trim() + "</div>"; }).join("") + "</div>"
      + "<p>Heard it? Tap <strong>+ Log</strong> and it is saved in <a href=\"/?page=log\">your shack log</a> with the time. No radio handy? <a href=\"/listen-online/\">Borrow a receiver online</a>; one in Europe on 6080 kHz is a good start.</p>";

    h += "<h2>What time is that for me?</h2><p id=\"yt\"></p><div style=\"overflow-x:auto\"><table class=\"xz\"><thead><tr><th>Where</th><th>Gru\u00df an Bord (1900\u20132200 UTC)</th><th>SAQ in Morse (0800 UTC)</th></tr></thead><tbody>"
      + ZONES.map(function (z) { return "<tr><td>" + esc(z[0]) + "</td><td>" + esc(lt(EV.start, z[1]) + " to " + t1(EV.end, z[1])) + "</td><td>" + esc(lt(EV.saqMsg, z[1])) + "</td></tr>"; }).join("") + "</tbody></table></div>"
      + "<p><strong>The time changed.</strong> NDR's December 1 press release and the EIBI schedule said 1800 to 2100 UTC, and so did this page until December 23. The newest data says 1900 to 2200 UTC: the HFCC, where broadcasters register their frequencies, lists all six for those hours in its December 22 file, and the German magazines Boote and Yacht print the same times from NDR's frequency page. If you're free at 1800, it costs nothing to check then too.</p>";

    h += "<h2>Before breakfast: a 1924 transmitter wakes up</h2><p>The same day starts with another radio tradition. <strong>SAQ</strong> in Grimeton, Sweden plans to send a Christmas message in Morse code on <strong>17.2 kHz</strong> at 0800 UTC, with tuning up from about 0730. The station went into service in December 1924, and SAQ says its spinning Alexanderson alternator is the only electro-mechanical transmitter left from that era that still runs.</p>"
      + "<p>That is very low frequency, far below shortwave, so most portables can't tune it. You need a VLF-capable SDR or an online receiver that goes that low. SAQ also plans a live video stream on YouTube. <a href=\"https://daily.hamweekly.com/2026/12/saq-grimeton-deliver-christmas-telegram-december-24th/\" target=\"_blank\" rel=\"noopener\">Read SAQ's announcement</a>.</p>";

    h += "<div class=\"xo\" id=\"morse\"><h2 style=\"margin-top:0\">Send your own Christmas message in Morse</h2><p>Type a greeting and the ship at the top flashes it from its signal lamp, with sound.</p>"
      + "<div class=\"xm\"><label for=\"mi\" style=\"position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)\">Your greeting</label><input id=\"mi\" maxlength=\"40\" value=\"Merry Christmas\" autocomplete=\"off\"><button type=\"button\" id=\"mp\">Send it</button><button type=\"button\" class=\"o\" id=\"mcp\">Copy the Morse</button></div><div id=\"mo\" aria-live=\"off\"></div><p id=\"ms\" role=\"status\" style=\"font-size:.88rem;margin:0\"></p></div>";

    var CK = [["Put the radio by a window before the broadcast", "#ff6b5e"], ["Tuned in at the start", "#ffd27a"], ["Tried at least three of the six frequencies", "#66d98f"], ["Heard someone say \u201cFrohe Weihnachten\u201d", "#6fb7ff"], ["Logged the best signal", "#ff9ed2"], ["Heard or watched SAQ's Morse message", "#ffb14a"], ["Let someone else have a turn at the dial", "#c9a2ff"]];
    var OP = [[120, 78], [92, 118], [146, 126], [76, 172], [124, 172], [168, 180], [106, 222]];
    h += "<h2>Light up the tree</h2><p>Every box you tick lights an ornament. Get all seven and the star comes on. It is saved on this device only.</p><div class=\"tree\"><svg viewBox=\"0 0 240 290\" role=\"img\" aria-label=\"Christmas tree that lights up as you tick the list\"><path d=\"M106 246h28v34h-28z\" fill=\"#6b4526\"/><path d=\"M120 34L170 112H70Z\" fill=\"#1f6b43\"/><path d=\"M120 78L188 178H52Z\" fill=\"#1b5f3b\"/><path d=\"M120 128L210 248H30Z\" fill=\"#175233\"/><path id=\"star\" d=\"M120 8l7 15 16 2-12 11 3 17-14-8-14 8 3-17-12-11 16-2z\"/>"
      + OP.map(function (p, n) { return "<circle class=\"orn\" cx=\"" + p[0] + "\" cy=\"" + p[1] + "\" r=\"10\" style=\"--c:" + CK[n][1] + "\"/>"; }).join("") + "</svg><div id=\"ck\">"
      + CK.map(function (c, n) { return "<label><input type=\"checkbox\" data-n=\"" + n + "\"><span>" + esc(c[0]) + "</span></label>"; }).join("") + "<p id=\"ckm\" role=\"status\" style=\"margin:.5rem 0 0;color:#ffd27a\"></p></div></div>";

    h += "<h2>Don't speak German? Listen for these</h2><div class=\"xw\">" + [["Frohe Weihnachten", "Merry Christmas"], ["Heiligabend", "Christmas Eve"], ["Gr\u00fc\u00dfe", "greetings"], ["an Bord", "on board"], ["Seeleute", "seafarers"], ["Schiff", "ship"], ["Heimat", "home"], ["Hafen", "harbor"]].map(function (w) { return "<div><b lang=\"de\">" + w[0] + "</b>" + w[1] + "</div>"; }).join("") + "</div>";

    h += "<h2>The story behind it</h2><p>The first Gru\u00df an Bord went out on Christmas Eve 1953 through Norddeich Radio, a coast station on Germany's North Sea shore. Families sent greetings to people at sea, and crews sent theirs home. Ships have the internet now, but NDR still rents shortwave frequencies for this one night so the program can reach the oceans.</p>"
      + "<p>This year's show was set to be recorded on December 6 at Duckdalben, the seamen's mission in the port of Hamburg. Susanne Stichler hosts, with Frank Grischek and Ralf L\u00fcbke on accordion, guitar and vocals.</p>";
    var faq = [
      ["When " + (over ? "was" : "is") + " Gru\u00df an Bord on shortwave in 2026?", "Thursday, December 24, 2026, from 1900 to 2200 UTC, according to the latest HFCC frequency data. That is 2 pm to 5 pm in New York, 7 pm to 10 pm in London and 8 pm to 11 pm in Berlin. NDR's first announcement said 1800 to 2100 UTC, so checking an hour early can't hurt."],
      ["What frequencies is Gru\u00df an Bord on?", "15770 kHz (Northwest Atlantic), 6040 kHz (Northeast Atlantic), 13830 kHz (South Atlantic), 11650 kHz (Atlantic, Indian Ocean and South Africa), 9490 kHz (Indian Ocean) and 6080 kHz (Europe)."],
      ["Can I hear Gru\u00df an Bord in North America?", "It is worth trying. 15770 kHz is aimed at the Northwest Atlantic, and the broadcast falls in the daytime there, when 15 MHz is often usable. Reception is never guaranteed, so also try an online receiver."],
      ["Do I need a special radio?", "No. All six frequencies are ordinary AM shortwave, so any shortwave radio that covers them will do. SAQ on 17.2 kHz is different: it needs a receiver that tunes very low frequency."]
    ];
    h += api.seoFaqHtml(faq) + api.seoFaqLd(faq);
    h += "<h2>Got a new radio for Christmas?</h2><p><a href=\"/new-shortwave-radio/\">Your first night with a new shortwave radio</a> gets you set up in about ten minutes, and <a href=\"/tonight/\">tonight's guide</a> shows what else is on. Then come and tell us what you heard in the <a href=\"https://www.facebook.com/groups/836185586242956\" target=\"_blank\" rel=\"noopener\">HQ Shortwave Radio Listeners group</a>.</p>"
      + "<p><button type=\"button\" class=\"xshare\" id=\"xshare\">Share this page</button> <span id=\"xsh\" role=\"status\"></span></p>"
      + "<p style=\"font-size:.84rem;color:#b4c0d0\">Sources: <a href=\"https://www.presseportal.de/pm/6561/6401304\" target=\"_blank\" rel=\"noopener\">NDR press release, December 1, 2026</a>; <a href=\"https://www.boote-magazin.de/boote/motoryachten/gruss-an-bord-2026-sendezeiten-frequenzen/\" target=\"_blank\" rel=\"noopener\">Boote, December 14, 2026</a>; <a href=\"https://www.yacht.de/yachten/fahrtenyachten/gruss-an-bord-2026-sendezeiten-frequenzen/\" target=\"_blank\" rel=\"noopener\">Yacht</a>; SAQ's announcement via <a href=\"https://daily.hamweekly.com/2026/12/saq-grimeton-deliver-christmas-telegram-december-24th/\" target=\"_blank\" rel=\"noopener\">Amateur Radio Daily</a>; <a href=\"https://www.hfcc.org/\" target=\"_blank\" rel=\"noopener\">HFCC</a> B26 file, December 22, 2026; EIBI. Plans can change on the day.</p>";

    var js = function (E) {
      var $ = function (i) { return document.getElementById(i); }, two = function (n) { return (n < 10 ? "0" : "") + n; };
      var tm = function (ms) { return new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); };
      var dy = function (ms) { return new Date(ms).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }); };
      var last = "";
      function tick() {
        var n = Date.now(), s = "", c = $("xc");
        if (n < E.start) {
          var d = Math.floor((E.start - n) / 1000);
          $("cd").textContent = Math.floor(d / 86400); $("cdl").textContent = Math.floor(d / 86400) === 1 ? "day" : "days"; $("ch").textContent = two(Math.floor(d / 3600) % 24); $("cm").textContent = two(Math.floor(d / 60) % 60); $("cs").textContent = two(d % 60);
          c.hidden = false;
          s = (n >= E.saqTune && n < E.saqEnd) ? "<strong>SAQ is due on 17.2 kHz right now.</strong> Gru\u00df an Bord follows at " + tm(E.start) + " your time." : n >= E.early ? "until <strong>Gru\u00df an Bord</strong> at " + tm(E.start) + ". Some earlier listings start now, so have a quick check." : "until <strong>Gru\u00df an Bord</strong>, " + dy(E.start) + " at " + tm(E.start) + " your time";
        } else {
          c.hidden = true;
          if (n < E.end) s = "<strong>On the air now.</strong> Try all six frequencies.";
          else s = "<strong>That's a wrap for " + E.year + ".</strong> The next one should come around on Christmas Eve. Merry Christmas!";
        }
        if (s !== last) { $("xs").innerHTML = s; last = s; }
        if (n < E.end) setTimeout(tick, 1000 - (n % 1000));
      }
      tick();
      if (Date.now() < E.end) $("yt").innerHTML = "On your clock: SAQ's message is due <strong>" + dy(E.saqMsg) + " at " + tm(E.saqMsg) + "</strong>, and Gru\u00df an Bord runs <strong>" + dy(E.start) + " from " + tm(E.start) + " to " + tm(E.end) + "</strong>.";

      var P = { na: [[15770], "Start with 15770 kHz. It's daytime across most of North America then, so the higher frequency is your best bet."], sa: [[13830], "Start with 13830 kHz, aimed at the South Atlantic."], eu: [[6080, 6040], "Start with 6080 kHz, then 6040. It's dark by then, and the 49 meter band carries well at night."], af: [[11650, 9490], "Start with 11650 kHz. In East Africa, try 9490 too."], as: [[9490], "Start with 9490 kHz, aimed at the Indian Ocean. The farther east you are, the harder it gets."], oc: [[9490, 11650], "None is aimed at you, so this is a real DX challenge. Try 9490 and 11650 kHz, or an online receiver."] };
      function pick(r) {
        var b = document.querySelectorAll("#xr button"), i; for (i = 0; i < b.length; i++) b[i].setAttribute("aria-pressed", b[i].getAttribute("data-r") === r ? "true" : "false");
        var f = document.querySelectorAll(".xf"); for (i = 0; i < f.length; i++) f[i].classList.toggle("hit", P[r][0].indexOf(+f[i].id.slice(1)) >= 0);
        $("xrt").textContent = P[r][1];
      }
      $("xr").addEventListener("click", function (e) { var r = e.target.getAttribute && e.target.getAttribute("data-r"); if (r) pick(r); });
      var z = ""; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
      pick(/^(Australia|Pacific)\//.test(z) ? "oc" : /^Africa\//.test(z) ? "af" : /^Asia\//.test(z) ? "as" : /^Europe\//.test(z) ? "eu" : /^America\/(Argentina|Sao_Paulo|Bogota|Lima|Santiago|Caracas|La_Paz|Montevideo|Asuncion|Guayaquil|Bahia|Fortaleza|Recife|Manaus|Belem|Cayenne|Paramaribo|Guyana|Buenos_Aires)/.test(z) ? "sa" : "na");

      var K = "swXmas" + E.year, st = []; try { st = JSON.parse(localStorage.getItem(K) || "[]"); if (!Array.isArray(st)) st = []; } catch (e) { st = []; }
      var cb = document.querySelectorAll("#ck input"), or = document.querySelectorAll(".orn");
      function paint() { var n = 0; for (var i = 0; i < cb.length; i++) { cb[i].checked = !!st[i]; or[i].classList.toggle("on", !!st[i]); if (st[i]) n++; } $("star").classList.toggle("on", n === cb.length); $("ckm").textContent = n === cb.length ? "The star is lit. Frohe Weihnachten!" : n ? n + " of " + cb.length + " lit" : ""; }
      $("ck").addEventListener("change", function (e) { st[+e.target.getAttribute("data-n")] = e.target.checked ? 1 : 0; try { localStorage.setItem(K, JSON.stringify(st)); } catch (x) {} paint(); });
      paint();

      var M = { A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..", "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-", "5": ".....", "6": "-....", "7": "--...", "8": "---..", "9": "----.", "?": "..--..", ",": "--..--", ".": ".-.-.-", "/": "-..-.", "\u00c4": ".-.-", "\u00d6": "---.", "\u00dc": "..--" };
      function enc() { return $("mi").value.replace(/\u00df/g, "ss").toUpperCase().split(/\s+/).map(function (w) { return w.split("").map(function (c) { return M[c] || ""; }).filter(Boolean).join(" "); }).filter(Boolean).join(" / "); }
      function show() { $("mo").textContent = enc(); }
      $("mi").addEventListener("input", show); show();
      var AC = null, run = 0, timers = [], osc = null;
      function stop() { run = 0; timers.forEach(clearTimeout); timers = []; $("lamp").classList.remove("lit"); $("mp").textContent = "Send it"; if (osc) { try { osc.stop(); } catch (e) {} osc = null; } }
      $("mp").addEventListener("click", function () {
        if (run) { stop(); $("ms").textContent = ""; return; }
        var code = enc(); if (!code) { $("ms").textContent = "Type a few letters first."; return; }
        run = 1; $("mp").textContent = "Stop"; $("ms").textContent = "Sending\u2026";
        var u = 0.09, t = 0.15, g = null, t0 = 0, C = window.AudioContext || window.webkitAudioContext;
        try { if (C) { AC = AC || new C(); AC.resume(); osc = AC.createOscillator(); g = AC.createGain(); osc.frequency.value = 620; g.gain.value = 0; osc.connect(g); g.connect(AC.destination); osc.start(); t0 = AC.currentTime; } } catch (e) { g = null; }
        var L = $("lamp");
        code.split("").forEach(function (c) {
          if (c === " ") { t += 2 * u; return; }
          if (c === "/") { t += 2 * u; return; }
          var d = c === "-" ? 3 * u : u;
          if (g) { g.gain.setValueAtTime(0, t0 + t); g.gain.linearRampToValueAtTime(0.16, t0 + t + 0.006); g.gain.setValueAtTime(0.16, t0 + t + d - 0.006); g.gain.linearRampToValueAtTime(0, t0 + t + d); }
          timers.push(setTimeout(function () { L.classList.add("lit"); }, t * 1000), setTimeout(function () { L.classList.remove("lit"); }, (t + d) * 1000));
          t += d + u;
        });
        timers.push(setTimeout(function () { stop(); $("ms").textContent = "Sent. The crew says thank you."; }, t * 1000 + 150));
        var r = document.querySelector(".sea").getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) document.querySelector(".xh").scrollIntoView({ block: "end", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
      });
      function copy(t, el, msg) { var ok = function () { el.textContent = msg; }, no = function () { el.textContent = "Couldn't copy. Select the text and copy it by hand."; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, no); else no(); }
      $("mcp").addEventListener("click", function () { var c = enc(); if (c) copy(c + "\nDecode my Christmas message: " + E.url, $("ms"), "Copied. Paste it to a friend and see if they can decode it."); });
      $("xshare").addEventListener("click", function () { var d = { title: document.title, text: "Germany's Christmas Eve greeting to ships at sea, live on shortwave", url: E.url }; if (navigator.share) navigator.share(d).catch(function () {}); else copy(E.url, $("xsh"), "Link copied."); });

      var cv = $("snow"), x = cv.getContext && cv.getContext("2d"); if (!x || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
      var W, H, F = [], vis = true, q = Math.min(2, window.devicePixelRatio || 1);
      function size() { W = cv.offsetWidth; H = cv.offsetHeight; cv.width = W * q; cv.height = H * q; F = []; for (var i = 0, n = Math.min(90, Math.round(W / 9)); i < n; i++) F.push({ x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 1.9, v: 0.2 + Math.random() * 0.55, p: Math.random() * 6 }); }
      size(); addEventListener("resize", size);
      function fr() { if (!vis || document.hidden) return; x.setTransform(q, 0, 0, q, 0, 0); x.clearRect(0, 0, W, H); x.fillStyle = "rgba(255,255,255,.8)"; for (var i = 0; i < F.length; i++) { var f = F[i]; f.y += f.v; f.p += 0.012; f.x += Math.sin(f.p) * 0.3; if (f.y > H) { f.y = -4; f.x = Math.random() * W; } x.beginPath(); x.arc(f.x, f.y, f.r, 0, 7); x.fill(); } requestAnimationFrame(fr); }
      if (window.IntersectionObserver) new IntersectionObserver(function (e) { var was = vis; vis = e[0].isIntersecting; if (vis && !was) fr(); }).observe(cv);
      document.addEventListener("visibilitychange", function () { if (!document.hidden) fr(); });
      fr();
    };
    var E = JSON.parse(JSON.stringify(EV)); E.url = SITE + "/christmas/";
    h += "<script>(" + js.toString() + ")(" + JSON.stringify(E) + ");</script>";

    var out = api.shell({
      title: "Christmas Eve on Shortwave 2026: Gru\u00df an Bord Frequencies",
      desc: "Hear Germany's Christmas Eve greeting to ships at sea: Gru\u00df an Bord, December 24, 2026, on six shortwave frequencies. Times where you live, plus SAQ.",
      canonical: "/christmas/", kicker: "", h1: "", bodyHtml: h, breadcrumbs: [["Home", "/"], ["Christmas Eve", "/christmas/"]]
    }).replace("<div class=\"kick\"></div>\n<h1></h1>\n", "");
    if (fs.existsSync(path.join(api.ROOT, "media", "christmas-2026.png"))) out = out.replace(SITE + "/og-image.png", SITE + "/media/christmas-2026.png");
    api.write("christmas/index.html", out);
    api.urls.push("/christmas/");
    console.log("Generated /christmas/ (banner " + (live ? "on" : "off") + ")");
  }
  return { build: build, banner: live ? banner : "" };
};
